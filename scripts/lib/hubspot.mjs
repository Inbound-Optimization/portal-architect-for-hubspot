// Read-only HubSpot reader. Builds the portal snapshot the checks run on.
//
// Safety:
// - Only GET requests, plus POST to HubSpot's search and batch-read endpoints, which read data.
//   Any other request is refused before it leaves the machine (see assertReadOnly).
// - The token is held in memory for this run only and never written anywhere.
// - Error messages never include the token.

import { pickDomain, cleanDomain, checkEmailDomain, checkTracking } from './web.mjs';

const BASE = 'https://api.hubapi.com';

const READ_POSTS = [
  /^\/crm\/v3\/objects\/[a-z0-9_-]+\/search$/i,
  /^\/crm\/v3\/objects\/[a-z0-9_-]+\/batch\/read$/i,
  /^\/crm\/v3\/lists\/search$/i,
];

export function assertReadOnly(method, path) {
  const m = String(method).toUpperCase();
  const p = String(path).split('?')[0];
  if (m === 'GET') return;
  if (m === 'POST' && READ_POSTS.some((re) => re.test(p))) return;
  throw new Error(`Blocked ${m} ${p}: the checker only reads.`);
}

export function createClient(token, { fetchImpl = globalThis.fetch, log = () => {}, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  if (!token || typeof token !== 'string') throw new Error('A HubSpot service key is required.');
  let calls = 0;

  async function request(method, path, body) {
    assertReadOnly(method, path);
    for (let attempt = 1; attempt <= 6; attempt++) {
      calls++;
      let res;
      try {
        res = await fetchImpl(BASE + path, {
          method,
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(30000),
        });
      } catch (err) {
        if (attempt === 6) throw new Error(`Network error on ${path}: ${err.message}`);
        await sleep(1000 * attempt);
        continue;
      }
      if (res.status === 429 || res.status >= 500) {
        if (attempt === 6) throw new Error(`HubSpot returned ${res.status} on ${path} after several tries.`);
        const wait = Number(res.headers.get('retry-after')) * 1000 || 1000 * attempt * 2;
        log(`HubSpot asked to slow down, waiting ${Math.round(wait / 1000)}s`);
        await sleep(wait);
        continue;
      }
      if (!res.ok) {
        let message = '';
        try {
          const j = await res.json();
          message = j.message ?? '';
        } catch {
          // ignore unreadable error bodies
        }
        if (res.status === 401) {
          const err = new Error('HubSpot did not accept the key. Copy the whole key again (it starts with "pat-") and paste it once.');
          err.code = 'AUTH';
          throw err;
        }
        const hint = res.status === 403 ? ' The key is missing a scope for this.' : '';
        throw new Error(`HubSpot returned ${res.status} on ${path.split('?')[0]}.${hint} ${message}`.replace(token, '[token]').trim());
      }
      return res.json();
    }
    throw new Error(`Gave up on ${path}`);
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    get calls() {
      return calls;
    },
  };
}

const CORE = {
  contacts: ['email', 'firstname', 'lastname', 'phone', 'lifecyclestage', 'hubspot_owner_id', 'createdate', 'notes_last_updated'],
  companies: ['domain', 'name', 'lifecyclestage', 'hubspot_owner_id', 'createdate'],
  deals: ['amount', 'closedate', 'dealstage', 'pipeline', 'hubspot_owner_id', 'createdate', 'notes_last_updated', 'hs_is_closed_won'],
};
const ASSOC = { contacts: 'companies', companies: 'deals', deals: null };

function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

async function section(snapshot, name, log, fn) {
  try {
    log(`Reading ${name}...`);
    await fn();
  } catch (err) {
    if (err.code === 'AUTH') throw err; // a rejected key means nothing can be read: stop the run
    snapshot.unavailable[name] = err.message;
    log(`  could not read ${name}: ${err.message}`);
  }
}

export async function collectSnapshot(client, { sampleSize = 1000, log = () => {}, now = Date.now(), domain = null, web = {} } = {}) {
  const snapshot = {
    meta: { source: 'live', collectedAt: new Date(now).toISOString(), sampleSize },
    now: new Date(now).toISOString(),
    properties: {},
    samples: {},
    sampleTotals: {},
    dealsById: {},
    unavailable: {},
  };

  await section(snapshot, 'account', log, async () => {
    const info = await client.get('/account-info/v3/details');
    snapshot.meta.portalId = info.portalId;
  });

  for (const obj of ['contacts', 'companies', 'deals']) {
    await section(snapshot, 'properties', log, async () => {
      const res = await client.get(`/crm/v3/properties/${obj}?archived=false`);
      snapshot.properties[obj] = res.results.map((p) => ({
        name: p.name,
        label: p.label,
        type: p.type,
        fieldType: p.fieldType,
        description: p.description ?? '',
        groupName: p.groupName,
        hubspotDefined: p.hubspotDefined === true,
        createdAt: p.createdAt,
        options: (p.options ?? []).map((o) => ({ label: o.label, value: o.value })),
      }));
    });
  }

  await section(snapshot, 'pipelines', log, async () => {
    const res = await client.get('/crm/v3/pipelines/deals');
    snapshot.dealPipelines = res.results.map((pl) => ({
      id: pl.id,
      label: pl.label,
      stages: pl.stages.map((s) => ({ id: s.id, label: s.label, displayOrder: s.displayOrder, metadata: s.metadata })),
    }));
  });

  if (snapshot.dealPipelines) {
    await section(snapshot, 'pipeline activity', log, async () => {
      const since = now - 180 * 24 * 60 * 60 * 1000;
      const counts = {};
      for (const pl of snapshot.dealPipelines) {
        const res = await client.post('/crm/v3/objects/deals/search', {
          filterGroups: [{ filters: [
            { propertyName: 'pipeline', operator: 'EQ', value: pl.id },
            { propertyName: 'createdate', operator: 'GTE', value: String(since) },
          ] }],
          properties: ['dealname'],
          limit: 1,
        });
        counts[pl.id] = res.total ?? 0;
      }
      snapshot.pipelineRecentDealCounts = counts;
    });
  }

  await section(snapshot, 'segments', log, async () => {
    const lists = [];
    let offset = 0;
    for (let page = 0; page < 10; page++) {
      const res = await client.post('/crm/v3/lists/search', { count: 100, offset, additionalProperties: ['hs_list_size'] });
      lists.push(...(res.lists ?? []));
      if (!res.hasMore) break;
      offset = res.offset;
    }
    snapshot.lists = [];
    for (const l of lists.slice(0, 300)) {
      const sizeRaw = l.size ?? l.additionalProperties?.hs_list_size;
      const entry = {
        listId: String(l.listId),
        name: l.name,
        processingType: l.processingType,
        objectTypeId: l.objectTypeId,
        size: sizeRaw === undefined || sizeRaw === null || sizeRaw === '' ? undefined : Number(sizeRaw),
      };
      if (l.processingType === 'DYNAMIC') {
        try {
          const detail = await client.get(`/crm/v3/lists/${l.listId}?includeFilters=true`);
          entry.filterBranch = detail.list?.filterBranch;
        } catch (err) {
          log(`  could not read filters for one segment: ${err.message}`);
        }
      }
      snapshot.lists.push(entry);
    }
  });

  await section(snapshot, 'workflows', log, async () => {
    const flows = [];
    let after;
    for (let page = 0; page < 10; page++) {
      const res = await client.get(`/automation/v4/flows?limit=100${after ? `&after=${encodeURIComponent(after)}` : ''}`);
      flows.push(...(res.results ?? []));
      after = res.paging?.next?.after;
      if (!after) break;
    }
    snapshot.workflows = [];
    for (const f of flows.slice(0, 300)) {
      let detail = {};
      try {
        detail = await client.get(`/automation/v4/flows/${f.id}`);
      } catch (err) {
        log(`  could not read details for one workflow: ${err.message}`);
      }
      snapshot.workflows.push({
        id: String(f.id),
        name: detail.name ?? f.name,
        isEnabled: (detail.isEnabled ?? f.isEnabled) === true,
        description: detail.description ?? f.description,
        updatedAt: detail.updatedAt ?? f.updatedAt,
        shouldReEnroll: detail.enrollmentCriteria?.shouldReEnroll,
      });
    }
  });

  await section(snapshot, 'users', log, async () => {
    const users = [];
    let after;
    for (let page = 0; page < 20; page++) {
      const res = await client.get(`/settings/v3/users?limit=100${after ? `&after=${encodeURIComponent(after)}` : ''}`);
      users.push(...(res.results ?? []));
      after = res.paging?.next?.after;
      if (!after) break;
    }
    // Keep ids and settings only. No names or emails are kept.
    snapshot.users = users.map((u) => ({ id: String(u.id), superAdmin: u.superAdmin === true, primaryTeamId: u.primaryTeamId ?? null }));
  });

  // Active owners are read only to find the company email domain. Emails are not kept.
  let ownerDomain = null;
  await section(snapshot, 'owner domains', log, async () => {
    const emails = [];
    let after;
    for (let page = 0; page < 20; page++) {
      const res = await client.get(`/crm/v3/owners?limit=100${after ? `&after=${encodeURIComponent(after)}` : ''}`);
      emails.push(...(res.results ?? []).map((o) => o.email));
      after = res.paging?.next?.after;
      if (!after) break;
    }
    ownerDomain = pickDomain(emails);
  });

  await section(snapshot, 'forms', log, async () => {
    const forms = [];
    let after;
    for (let page = 0; page < 10; page++) {
      const res = await client.get(`/marketing/v3/forms?limit=100${after ? `&after=${encodeURIComponent(after)}` : ''}`);
      forms.push(...(res.results ?? []));
      after = res.paging?.next?.after;
      if (!after) break;
    }
    snapshot.forms = forms.map((f) => ({
      id: String(f.id),
      name: f.name,
      archived: f.archived === true,
      recaptchaEnabled: f.configuration?.recaptchaEnabled,
      consentType: f.legalConsentOptions?.type,
      hasHoneypot: (f.fieldGroups ?? []).some((g) => (g.fields ?? []).some((x) => x.hidden && /honeypot|hp_|trap/i.test(`${x.name} ${x.label ?? ''}`))),
    }));
  });

  const sendingDomain = domain ? cleanDomain(domain) : ownerDomain;
  if (sendingDomain) {
    await section(snapshot, 'email domain', log, async () => {
      snapshot.emailDomain = { ...(await checkEmailDomain(sendingDomain, snapshot.meta.portalId, web)), source: domain ? 'set by you' : 'most common user email domain' };
    });
    await section(snapshot, 'website', log, async () => {
      snapshot.tracking = await checkTracking(sendingDomain, snapshot.meta.portalId, web);
    });
  } else {
    snapshot.unavailable['email domain'] = 'No company email domain found among the portal users. Run again with --domain yourcompany.com.';
    snapshot.unavailable.website = snapshot.unavailable['email domain'];
  }

  await section(snapshot, 'owners', log, async () => {
    const archived = [];
    let after;
    for (let page = 0; page < 20; page++) {
      const res = await client.get(`/crm/v3/owners?archived=true&limit=100${after ? `&after=${encodeURIComponent(after)}` : ''}`);
      archived.push(...(res.results ?? []).map((o) => ({ id: String(o.id) })));
      after = res.paging?.next?.after;
      if (!after) break;
    }
    snapshot.owners = { archived };
  });

  for (const obj of ['contacts', 'companies', 'deals']) {
    await section(snapshot, obj, log, async () => {
      const records = [];
      let after;
      while (records.length < sampleSize) {
        const assoc = ASSOC[obj] ? `&associations=${ASSOC[obj]}` : '';
        const res = await client.get(`/crm/v3/objects/${obj}?limit=100&properties=${CORE[obj].join(',')}${assoc}${after ? `&after=${encodeURIComponent(after)}` : ''}`);
        for (const r of res.results ?? []) {
          const rec = { id: String(r.id), properties: { ...r.properties } };
          if (ASSOC[obj]) {
            const ids = (r.associations?.[ASSOC[obj]]?.results ?? []).map((a) => String(a.id));
            if (obj === 'contacts') rec.companyIds = [...new Set(ids)];
            if (obj === 'companies') rec.dealIds = [...new Set(ids)];
          }
          records.push(rec);
        }
        after = res.paging?.next?.after;
        if (!after) break;
      }
      const sampled = records.slice(0, sampleSize);

      // Custom property values, read in batches so long property lists fit.
      const customNames = (snapshot.properties[obj] ?? []).filter((p) => !p.hubspotDefined).map((p) => p.name);
      const byId = new Map(sampled.map((r) => [r.id, r]));
      for (const ids of chunk(sampled.map((r) => r.id), 100)) {
        for (const names of chunk(customNames, 100)) {
          const res = await client.post(`/crm/v3/objects/${obj}/batch/read`, { properties: names, inputs: ids.map((id) => ({ id })) });
          for (const r of res.results ?? []) Object.assign(byId.get(String(r.id))?.properties ?? {}, r.properties);
        }
      }

      const total = await client.post(`/crm/v3/objects/${obj}/search`, { filterGroups: [], properties: ['createdate'], limit: 1 });
      snapshot.sampleTotals[obj] = total.total ?? null;
      snapshot.samples[obj] = sampled;
    });
  }

  // Exact counts across every record, not just the sample (gates P4 and L5).
  await section(snapshot, 'property usage', log, async () => {
    const usage = {};
    let budget = 300;
    for (const obj of ['contacts', 'companies', 'deals']) {
      usage[obj] = {};
      for (const p of (snapshot.properties[obj] ?? []).filter((x) => !x.hubspotDefined)) {
        if (budget-- <= 0) break;
        const res = await client.post(`/crm/v3/objects/${obj}/search`, {
          filterGroups: [{ filters: [{ propertyName: p.name, operator: 'HAS_PROPERTY' }] }],
          properties: ['hs_object_id'],
          limit: 1,
        });
        usage[obj][p.name] = res.total ?? 0;
      }
    }
    snapshot.propertyUsage = usage;
  });

  await section(snapshot, 'lifecycle coverage', log, async () => {
    const withStage = await client.post('/crm/v3/objects/contacts/search', {
      filterGroups: [{ filters: [{ propertyName: 'lifecyclestage', operator: 'HAS_PROPERTY' }] }],
      properties: ['hs_object_id'],
      limit: 1,
    });
    if (typeof snapshot.sampleTotals.contacts === 'number') {
      snapshot.lifecycleCoverage = { withStage: withStage.total ?? 0, total: snapshot.sampleTotals.contacts };
    }
  });

  // Closed won status for deals linked to sampled customer companies (gate L2).
  await section(snapshot, 'deal status', log, async () => {
    for (const d of snapshot.samples.deals ?? []) snapshot.dealsById[d.id] = { hs_is_closed_won: d.properties.hs_is_closed_won };
    const needed = new Set();
    for (const c of snapshot.samples.companies ?? []) {
      if (c.properties?.lifecyclestage !== 'customer') continue;
      for (const id of c.dealIds ?? []) if (!snapshot.dealsById[id]) needed.add(id);
    }
    for (const ids of chunk([...needed], 100)) {
      const res = await client.post('/crm/v3/objects/deals/batch/read', { properties: ['hs_is_closed_won'], inputs: ids.map((id) => ({ id })) });
      for (const r of res.results ?? []) snapshot.dealsById[String(r.id)] = { hs_is_closed_won: r.properties?.hs_is_closed_won };
    }
  });

  snapshot.meta.apiCalls = client.calls;
  return snapshot;
}
