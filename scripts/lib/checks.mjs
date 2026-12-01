// The checks behind every Auto and Sample gate in references/gates.md.
// Each check is a pure function of a portal snapshot: no network, no writes.
// A check returns one of:
//   { status: 'pass' | 'fail', affected, checked, detail, examples }
//   { status: 'na', detail }         the gate does not apply to this portal
//   { status: 'unchecked', detail }  the data needed was not available

export const DEFAULT_THRESHOLDS = {
  floorSampleMinRecords: 10,
  floorSamplePercent: 1,
  reflexSamplePercent: 5,
  unusedPropertyDays: 90,
  maxDropdownOptions: 30,
  stuckLifecycleDays: 180,
  minLifecyclePercent: 20,
  pastCloseDatePercent: 10,
  maxOpenStages: 8,
  staleDealDays: 60,
  unusedPipelineDays: 180,
  offWorkflowDays: 90,
  maxSuperAdmins: 3,
};

const OBJECTS = ['contacts', 'companies', 'deals'];
const DEFAULT_GROUPS = ['contactinformation', 'companyinformation', 'dealinformation'];
const REFERENCE_LIST_WORDS = /country|state|province|region|product|sku|industry|time ?zone|language|currency/i;
const FREE_EMAIL = new Set(['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com', 'icloud.com', 'live.com', 'msn.com', 'me.com', 'protonmail.com', 'proton.me']);
const EARLY_STAGES = ['lead', 'marketingqualifiedlead', 'salesqualifiedlead'];
const SQL_AND_LATER = ['salesqualifiedlead', 'opportunity', 'customer', 'evangelist'];
const OBJECT_TYPE_IDS = { '0-1': 'contacts', '0-2': 'companies', '0-3': 'deals' };

// ---------- helpers ----------

const DAY = 24 * 60 * 60 * 1000;

function daysSince(value, now) {
  if (value === undefined || value === null || value === '') return Infinity;
  const t = /^\d+$/.test(String(value)) ? Number(value) : Date.parse(value);
  if (Number.isNaN(t)) return Infinity;
  return (now - t) / DAY;
}

function isBlank(v) {
  return v === undefined || v === null || String(v).trim() === '';
}

function custom(props) {
  return (props ?? []).filter((p) => p.hubspotDefined !== true);
}

function allCustom(snapshot) {
  const out = [];
  for (const obj of OBJECTS) {
    for (const p of custom(snapshot.properties?.[obj])) out.push({ obj, p });
  }
  return out;
}

function hasProperties(snapshot) {
  return OBJECTS.some((o) => Array.isArray(snapshot.properties?.[o]));
}

function propName(obj, p) {
  return `${obj}.${p.name}`;
}

function pct(part, whole) {
  return whole === 0 ? 0 : (part / whole) * 100;
}

function countResult(affected, checked, detail, examples = []) {
  return { status: affected > 0 ? 'fail' : 'pass', affected, checked, detail: /[.]$/.test(detail) ? detail : `${detail}.`, examples: examples.slice(0, 10) };
}

// Sample gates use audit-scoring.md section 3 unless the gate has its own threshold.
function sampleResult(gate, affected, checked, detail, examples, t) {
  if (checked === 0) return { status: 'na', detail: 'No records in the sample to check.' };
  let failed;
  if (gate.tier === 'Floor') {
    const limit = Math.max((t.floorSamplePercent / 100) * checked, t.floorSampleMinRecords);
    failed = affected >= limit;
  } else {
    failed = pct(affected, checked) >= t.reflexSamplePercent;
  }
  const share = `${affected} of ${checked} sampled records (${pct(affected, checked).toFixed(1)}%)`;
  return { status: failed ? 'fail' : 'pass', affected, checked, detail: `${detail}: ${share}.`, examples: examples.slice(0, 10) };
}

function sample(snapshot, obj) {
  return snapshot.samples?.[obj];
}

function stageMap(snapshot) {
  const map = new Map();
  for (const pl of snapshot.dealPipelines ?? []) {
    for (const s of pl.stages ?? []) {
      map.set(s.id, {
        pipeline: pl.id,
        isClosed: String(s.metadata?.isClosed) === 'true',
        probability: s.metadata?.probability === undefined ? null : Number(s.metadata.probability),
      });
    }
  }
  return map;
}

function openDeals(snapshot) {
  const deals = sample(snapshot, 'deals');
  if (!deals || !snapshot.dealPipelines) return null;
  const stages = stageMap(snapshot);
  return deals.filter((d) => {
    const s = stages.get(d.properties?.dealstage);
    return s ? !s.isClosed : String(d.properties?.hs_is_closed) !== 'true';
  });
}

function normalizeLabel(label) {
  return String(label ?? '')
    .toLowerCase()
    .replace(/\b(new|old|copy|v)\b/g, '')
    .replace(/[^a-z]/g, '');
}

function emailDomain(email) {
  const m = String(email ?? '').toLowerCase().match(/@([^@\s]+)$/);
  return m ? m[1] : null;
}

function cleanDomain(domain) {
  return String(domain ?? '').toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
}

function unavailable(snapshot, section) {
  const reason = snapshot.unavailable?.[section];
  return { status: 'unchecked', detail: reason ? `Could not read ${section}: ${reason}` : `No ${section} data was collected.` };
}

// ---------- checks, keyed by gate id ----------

export const CHECKS = {
  // Properties
  P1(s) {
    if (!hasProperties(s)) return unavailable(s, 'properties');
    const all = allCustom(s);
    const bad = all.filter(({ p }) => isBlank(p.description));
    return countResult(bad.length, all.length, `Custom properties with no description: ${bad.length} of ${all.length}`, bad.map(({ obj, p }) => propName(obj, p)));
  },

  P2(s) {
    if (!hasProperties(s)) return unavailable(s, 'properties');
    const dupes = [];
    let checked = 0;
    for (const obj of OBJECTS) {
      const groups = new Map();
      for (const p of custom(s.properties?.[obj])) {
        checked++;
        const key = normalizeLabel(p.label);
        if (!key) continue;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(p);
      }
      for (const g of groups.values()) {
        if (g.length > 1) dupes.push(g.map((p) => propName(obj, p)).join(' = '));
      }
    }
    return countResult(dupes.length, checked, `Sets of custom properties that look like duplicates: ${dupes.length}`, dupes);
  },

  P3(s) {
    if (!hasProperties(s)) return unavailable(s, 'properties');
    const all = allCustom(s);
    const bad = all.filter(({ p }) => !/^[a-z][a-z0-9_]*$/.test(p.name));
    return countResult(bad.length, all.length, `Custom properties whose internal name is not lowercase with underscores: ${bad.length}`, bad.map(({ obj, p }) => propName(obj, p)));
  },

  P4(s, t, now) {
    if (!hasProperties(s)) return unavailable(s, 'properties');
    const unused = [];
    let checked = 0;
    // Exact counts across every record when the reader collected them.
    if (s.propertyUsage) {
      for (const obj of OBJECTS) {
        const counts = s.propertyUsage[obj] ?? {};
        for (const p of custom(s.properties?.[obj])) {
          if (daysSince(p.createdAt, now) < t.unusedPropertyDays || !(p.name in counts)) continue;
          checked++;
          if (counts[p.name] === 0) unused.push(propName(obj, p));
        }
      }
      if (checked > 0) {
        return countResult(unused.length, checked, `Custom properties older than ${t.unusedPropertyDays} days with no value on any record: ${unused.length} of ${checked}`, unused);
      }
    }
    for (const obj of OBJECTS) {
      const records = sample(s, obj);
      if (!records || records.length === 0) continue;
      for (const p of custom(s.properties?.[obj])) {
        if (daysSince(p.createdAt, now) < t.unusedPropertyDays) continue;
        checked++;
        if (records.every((r) => isBlank(r.properties?.[p.name]))) unused.push(propName(obj, p));
      }
    }
    if (checked === 0) return { status: 'na', detail: 'No sampled records, or no custom properties older than the threshold.' };
    return countResult(unused.length, checked, `Custom properties older than ${t.unusedPropertyDays} days with no value on any sampled record: ${unused.length}`, unused);
  },

  P5(s) {
    if (!hasProperties(s)) return unavailable(s, 'properties');
    const looksTyped = /(^|[\s_])(date|deadline|amount|count|number of|revenue|value|quantity|qty|seats|volume|score)($|[\s_])|^(is|has)[\s_]/i;
    const all = allCustom(s);
    // Long labels are usually form questions ("How do you measure revenue?"), not typed values.
    const shortLabel = (p) => String(p.label ?? '').trim().split(/\s+/).length <= 5;
    const bad = all.filter(({ p }) => p.type === 'string' && shortLabel(p) && (looksTyped.test(p.label ?? '') || looksTyped.test(p.name ?? '')));
    return countResult(bad.length, all.length, `Text properties that look like they hold dates, numbers or yes/no answers: ${bad.length}`, bad.map(({ obj, p }) => propName(obj, p)));
  },

  P6(s) {
    if (!hasProperties(s)) return unavailable(s, 'properties');
    const bad = [];
    let checked = 0;
    for (const obj of OBJECTS) {
      const records = sample(s, obj);
      if (!records || records.length === 0) continue;
      for (const p of custom(s.properties?.[obj])) {
        if (p.type !== 'enumeration' || !['select', 'radio'].includes(p.fieldType)) continue;
        const other = (p.options ?? []).find((o) => /^other$/i.test(String(o.label).trim()) || /^other$/i.test(String(o.value).trim()));
        if (!other) continue;
        const counts = new Map();
        for (const r of records) {
          const v = r.properties?.[p.name];
          if (!isBlank(v)) counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        const total = [...counts.values()].reduce((a, b) => a + b, 0);
        if (total < 5) continue;
        checked++;
        const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
        if (top && top[0] === other.value) bad.push(propName(obj, p));
      }
    }
    if (checked === 0) return { status: 'na', detail: 'No dropdowns with an "Other" option and enough values to compare.' };
    return countResult(bad.length, checked, `Dropdowns where "Other" is the most used value: ${bad.length}`, bad);
  },

  P7(s, t) {
    if (!hasProperties(s)) return unavailable(s, 'properties');
    const enums = allCustom(s).filter(({ p }) => p.type === 'enumeration' && p.fieldType !== 'booleancheckbox');
    const bad = enums.filter(({ p }) => (p.options ?? []).length > t.maxDropdownOptions && !REFERENCE_LIST_WORDS.test(`${p.label} ${p.name}`));
    return countResult(bad.length, enums.length, `Dropdowns with more than ${t.maxDropdownOptions} options: ${bad.length}`, bad.map(({ obj, p }) => `${propName(obj, p)} (${p.options.length})`));
  },

  P8(s) {
    if (!hasProperties(s)) return unavailable(s, 'properties');
    const all = allCustom(s);
    const bad = all.filter(({ p }) => DEFAULT_GROUPS.includes(p.groupName));
    return countResult(bad.length, all.length, `Custom properties in the default information group: ${bad.length}`, bad.map(({ obj, p }) => propName(obj, p)));
  },

  P9(s) {
    if (!hasProperties(s)) return unavailable(s, 'properties');
    const enums = allCustom(s).filter(({ p }) => p.type === 'enumeration' && p.fieldType !== 'booleancheckbox');
    const bad = enums.filter(({ p }) => (p.options ?? []).some((o) => /\s/.test(String(o.value)) || String(o.value).length > 40));
    return countResult(bad.length, enums.length, `Dropdowns using sentences instead of short codes as option values: ${bad.length}`, bad.map(({ obj, p }) => propName(obj, p)));
  },

  // Lifecycle
  L2(s, t, now, gate) {
    const companies = sample(s, 'companies');
    if (!companies) return unavailable(s, 'companies');
    const deals = sample(s, 'deals');
    if (!deals || deals.length === 0) return { status: 'na', detail: 'The portal does not appear to use deals.' };
    const won = (id) => String(s.dealsById?.[id]?.hs_is_closed_won) === 'true';
    const customers = companies.filter((c) => c.properties?.lifecyclestage === 'customer');
    const bad = customers.filter((c) => !(c.dealIds ?? []).some(won));
    return sampleResult(gate, bad.length, customers.length, 'Customer companies with no closed won deal', bad.map((c) => `company ${c.id}`), t);
  },

  L4(s, t, now, gate) {
    const contacts = sample(s, 'contacts');
    if (!contacts) return unavailable(s, 'contacts');
    const early = contacts.filter((c) => EARLY_STAGES.includes(c.properties?.lifecyclestage));
    const stale = early.filter((c) => daysSince(c.properties?.notes_last_updated ?? c.properties?.createdate, now) > t.stuckLifecycleDays);
    return sampleResult(gate, stale.length, early.length, `Leads, MQLs and SQLs with no activity in ${t.stuckLifecycleDays} days`, stale.map((c) => `contact ${c.id}`), t);
  },

  L5(s, t) {
    const cov = s.lifecycleCoverage;
    if (cov && cov.total > 0) {
      const share = pct(cov.withStage, cov.total);
      return {
        status: share > t.minLifecyclePercent ? 'pass' : 'fail',
        affected: cov.total - cov.withStage,
        checked: cov.total,
        detail: `${cov.withStage} of ${cov.total} contacts (${share.toFixed(1)}%) have a lifecycle stage (needs more than ${t.minLifecyclePercent}%).`,
        examples: [],
      };
    }
    const contacts = sample(s, 'contacts');
    if (!contacts) return unavailable(s, 'contacts');
    if (contacts.length === 0) return { status: 'na', detail: 'No contacts in the sample.' };
    const withStage = contacts.filter((c) => !isBlank(c.properties?.lifecyclestage)).length;
    const share = pct(withStage, contacts.length);
    return {
      status: share > t.minLifecyclePercent ? 'pass' : 'fail',
      affected: contacts.length - withStage,
      checked: contacts.length,
      detail: `${share.toFixed(1)}% of sampled contacts have a lifecycle stage (needs more than ${t.minLifecyclePercent}%).`,
      examples: [],
    };
  },

  // Deals and pipelines
  D1(s) {
    if (!s.dealPipelines) return unavailable(s, 'pipelines');
    const bad = [];
    for (const pl of s.dealPipelines) {
      const stages = [...(pl.stages ?? [])].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      let last = -1;
      for (const st of stages) {
        const isClosed = String(st.metadata?.isClosed) === 'true';
        const prob = Number(st.metadata?.probability);
        if (isClosed) {
          if (prob !== 0 && prob !== 1) bad.push(`${pl.label}: closed stage "${st.label}" is ${Math.round(prob * 100)}%`);
          continue;
        }
        if (prob < last) bad.push(`${pl.label}: "${st.label}" (${Math.round(prob * 100)}%) is lower than the stage before it`);
        last = prob;
      }
    }
    return countResult(bad.length, s.dealPipelines.length, `Stage probability problems: ${bad.length}`, bad);
  },

  D2(s, t, now, gate) {
    const open = openDeals(s);
    if (!open) return unavailable(s, 'deals');
    const bad = open.filter((d) => isBlank(d.properties?.amount) || isBlank(d.properties?.closedate));
    return sampleResult(gate, bad.length, open.length, 'Open deals missing an amount or close date', bad.map((d) => `deal ${d.id}`), t);
  },

  D3(s, t, now) {
    const open = openDeals(s);
    if (!open) return unavailable(s, 'deals');
    if (open.length === 0) return { status: 'na', detail: 'No open deals in the sample.' };
    const past = open.filter((d) => !isBlank(d.properties?.closedate) && daysSince(d.properties.closedate, now) > 0);
    const share = pct(past.length, open.length);
    return {
      status: share > t.pastCloseDatePercent ? 'fail' : 'pass',
      affected: past.length,
      checked: open.length,
      detail: `${past.length} of ${open.length} open deals (${share.toFixed(1)}%) have a close date in the past (limit ${t.pastCloseDatePercent}%).`,
      examples: past.slice(0, 10).map((d) => `deal ${d.id}`),
    };
  },

  D4(s, t) {
    if (!s.dealPipelines) return unavailable(s, 'pipelines');
    const bad = s.dealPipelines
      .map((pl) => ({ pl, open: (pl.stages ?? []).filter((st) => String(st.metadata?.isClosed) !== 'true').length }))
      .filter((x) => x.open > t.maxOpenStages);
    return countResult(bad.length, s.dealPipelines.length, `Pipelines with more than ${t.maxOpenStages} open stages: ${bad.length}`, bad.map((x) => `${x.pl.label} (${x.open})`));
  },

  D6(s, t, now, gate) {
    const open = openDeals(s);
    if (!open) return unavailable(s, 'deals');
    const stale = open.filter((d) => daysSince(d.properties?.notes_last_updated ?? d.properties?.createdate, now) > t.staleDealDays);
    return sampleResult(gate, stale.length, open.length, `Open deals with no activity in ${t.staleDealDays} days`, stale.map((d) => `deal ${d.id}`), t);
  },

  D7(s) {
    if (!s.dealPipelines) return unavailable(s, 'pipelines');
    const bad = [];
    for (const pl of s.dealPipelines) {
      const closed = (pl.stages ?? []).filter((st) => String(st.metadata?.isClosed) === 'true');
      const hasWon = closed.some((st) => Number(st.metadata?.probability) === 1);
      const hasLost = closed.some((st) => Number(st.metadata?.probability) === 0);
      if (!hasWon) bad.push(`${pl.label}: no closed won stage`);
      if (!hasLost) bad.push(`${pl.label}: no closed lost stage`);
    }
    const r = countResult(bad.length, s.dealPipelines.length, `Missing closed stages: ${bad.length}. Whether a lost reason is required must be confirmed in HubSpot`, bad);
    return r;
  },

  D8(s, t) {
    if (!s.dealPipelines) return unavailable(s, 'pipelines');
    if (!s.pipelineRecentDealCounts) return unavailable(s, 'pipeline activity');
    const bad = s.dealPipelines.filter((pl) => (s.pipelineRecentDealCounts[pl.id] ?? 0) === 0);
    return countResult(bad.length, s.dealPipelines.length, `Pipelines with no deals created in ${t.unusedPipelineDays} days: ${bad.length}`, bad.map((pl) => pl.label));
  },

  // Segments and filters
  S1(s) {
    if (!s.lists) return unavailable(s, 'segments');
    const bad = [];
    walkListFilters(s, (list, filter, prop) => {
      if (!prop || prop.type !== 'enumeration') return;
      const op = filter.operation ?? {};
      const operator = String(op.operator ?? filter.operator ?? '');
      const wrongType = op.operationType && !['ENUMERATION', 'ALL_PROPERTY', 'MULTISTRING_ENUMERATION'].includes(op.operationType);
      if (/^(IS_EQUAL_TO|IS_NOT_EQUAL_TO|EQ|NEQ)$/.test(operator) || wrongType) {
        bad.push(`${list.name}: ${filter.property} uses ${operator || op.operationType}`);
      }
    });
    return countResult(bad.length, s.lists.length, `Segment filters using "is equal to" on a dropdown-style field: ${bad.length}. Saved views and reports must be checked in HubSpot`, bad);
  },

  S2(s) {
    if (!s.lists) return unavailable(s, 'segments');
    const bad = [];
    walkListFilters(s, (list, filter, prop, known) => {
      if (known && !prop) bad.push(`${list.name}: ${filter.property}`);
    });
    return countResult(bad.length, s.lists.length, `Segment filters on a property that no longer exists: ${bad.length}. Saved views and reports must be checked in HubSpot`, bad);
  },

  S3(s) {
    if (!s.lists) return unavailable(s, 'segments');
    const active = s.lists.filter((l) => l.processingType === 'DYNAMIC' && typeof l.size === 'number');
    const bad = active.filter((l) => l.size === 0);
    return countResult(bad.length, active.length, `Active segments with zero members: ${bad.length}`, bad.map((l) => l.name));
  },

  S4(s) {
    if (!s.lists) return unavailable(s, 'segments');
    const bad = s.lists.filter((l) => vagueName(l.name));
    return countResult(bad.length, s.lists.length, `Segment names that do not say what the segment is for: ${bad.length}`, bad.map((l) => l.name));
  },

  // Workflows
  W4(s) {
    if (!s.workflows) return unavailable(s, 'workflows');
    const bad = s.workflows.filter((w) => vagueName(w.name) || /^workflow( \d+)?$/i.test(String(w.name).trim()));
    return countResult(bad.length, s.workflows.length, `Workflow names that do not say what the workflow does: ${bad.length}`, bad.map((w) => w.name));
  },

  // W5 (workflow descriptions) is Judged: HubSpot's workflows API does not return descriptions.

  W6(s) {
    if (!s.workflows) return unavailable(s, 'workflows');
    if (s.workflows.every((w) => w.shouldReEnroll === undefined)) return { status: 'unchecked', detail: 'The API did not return re-enrollment settings.' };
    const noDescriptions = s.workflows.every((w) => w.description === undefined);
    const bad = s.workflows.filter((w) => w.isEnabled && w.shouldReEnroll === true && !/re-?enrol/i.test(w.description ?? ''));
    const note = noDescriptions ? '. Confirm each has a written reason in HubSpot' : '';
    return countResult(bad.length, s.workflows.length, `Active workflows that re-enroll records${noDescriptions ? '' : ' with no reason in the description'}: ${bad.length}${note}`, bad.map((w) => w.name));
  },

  W7(s, t, now) {
    if (!s.workflows) return unavailable(s, 'workflows');
    const bad = s.workflows.filter((w) => !w.isEnabled && daysSince(w.updatedAt, now) > t.offWorkflowDays);
    return countResult(bad.length, s.workflows.length, `Workflows off for more than ${t.offWorkflowDays} days: ${bad.length}`, bad.map((w) => w.name));
  },

  // Data quality
  Q1(s, t, now, gate) {
    const companies = sample(s, 'companies');
    if (!companies) return unavailable(s, 'companies');
    const withDomain = companies.filter((c) => !isBlank(c.properties?.domain));
    const groups = new Map();
    for (const c of withDomain) {
      const d = cleanDomain(c.properties.domain);
      if (!groups.has(d)) groups.set(d, []);
      groups.get(d).push(c);
    }
    const dupes = [...groups.values()].filter((g) => g.length > 1).flat();
    return sampleResult(gate, dupes.length, withDomain.length, 'Companies sharing a domain with another company', dupes.map((c) => `company ${c.id}`), t);
  },

  Q2(s, t, now, gate) {
    const contacts = sample(s, 'contacts');
    if (!contacts) return unavailable(s, 'contacts');
    const withEmail = contacts.filter((c) => !isBlank(c.properties?.email));
    const groups = new Map();
    for (const c of withEmail) {
      const e = String(c.properties.email).toLowerCase().trim();
      if (!groups.has(e)) groups.set(e, []);
      groups.get(e).push(c);
    }
    const dupes = [...groups.values()].filter((g) => g.length > 1).flat();
    return sampleResult(gate, dupes.length, withEmail.length, 'Contacts sharing an email with another contact', dupes.map((c) => `contact ${c.id}`), t);
  },

  Q3(s, t, now, gate) {
    const contacts = sample(s, 'contacts');
    if (!contacts) return unavailable(s, 'contacts');
    const later = contacts.filter((c) => SQL_AND_LATER.includes(c.properties?.lifecyclestage));
    const bad = later.filter((c) => isBlank(c.properties?.hubspot_owner_id));
    return sampleResult(gate, bad.length, later.length, 'Contacts at SQL or later with no owner', bad.map((c) => `contact ${c.id}`), t);
  },

  Q4(s, t, now, gate) {
    const companies = sample(s, 'companies');
    if (!companies) return unavailable(s, 'companies');
    const bad = companies.filter((c) => isBlank(c.properties?.domain));
    return sampleResult(gate, bad.length, companies.length, 'Companies with no domain', bad.map((c) => `company ${c.id}`), t);
  },

  Q5(s, t, now, gate) {
    const contacts = sample(s, 'contacts');
    const companies = sample(s, 'companies');
    if (!contacts) return unavailable(s, 'contacts');
    if (!companies) return unavailable(s, 'companies');
    const byDomain = new Map();
    for (const c of companies) {
      if (isBlank(c.properties?.domain)) continue;
      const d = cleanDomain(c.properties.domain);
      if (!byDomain.has(d)) byDomain.set(d, new Set());
      byDomain.get(d).add(c.id);
    }
    const matchable = contacts.filter((c) => {
      const d = emailDomain(c.properties?.email);
      return d && !FREE_EMAIL.has(d) && byDomain.has(d);
    });
    const bad = matchable.filter((c) => {
      const ids = byDomain.get(emailDomain(c.properties.email));
      return !(c.companyIds ?? []).some((id) => ids.has(id));
    });
    return sampleResult(gate, bad.length, matchable.length, 'Contacts not associated to the company that matches their email domain', bad.map((c) => `contact ${c.id}`), t);
  },

  Q6(s, t, now, gate) {
    const contacts = sample(s, 'contacts');
    if (!contacts) return unavailable(s, 'contacts');
    const badCase = (v) => !isBlank(v) && String(v).length > 1 && /[a-z]/i.test(v) && (v === String(v).toUpperCase() || v === String(v).toLowerCase());
    const bad = contacts.filter((c) => badCase(c.properties?.firstname) || badCase(c.properties?.lastname));
    return sampleResult(gate, bad.length, contacts.length, 'Contacts whose name is all capitals or all lowercase', bad.map((c) => `contact ${c.id}`), t);
  },

  // Forms and email
  E1(s) {
    const d = s.emailDomain;
    if (!d) return unavailable(s, 'email domain');
    const policy = d.dmarcPolicy ? ` with policy p=${d.dmarcPolicy}` : '';
    return d.dmarc
      ? { status: 'pass', affected: 0, checked: 1, detail: `${d.domain} has a DMARC record${policy}.`, examples: [] }
      : { status: 'fail', affected: 1, checked: 1, detail: `No DMARC record at _dmarc.${d.domain}.`, examples: [d.domain] };
  },

  E2(s) {
    const d = s.emailDomain;
    if (!d) return unavailable(s, 'email domain');
    return d.spf
      ? { status: 'pass', affected: 0, checked: 1, detail: `${d.domain} has an SPF record.`, examples: [] }
      : { status: 'fail', affected: 1, checked: 1, detail: `No SPF record on ${d.domain}.`, examples: [d.domain] };
  },

  E3(s) {
    const d = s.emailDomain;
    if (!d) return unavailable(s, 'email domain');
    if (d.dkim === null || d.dkim === undefined) return { status: 'unchecked', detail: 'The portal ID was not available, so the DKIM records could not be looked up.' };
    return d.dkim
      ? { status: 'pass', affected: 0, checked: 1, detail: `HubSpot DKIM records found on ${d.domain}.`, examples: [] }
      : { status: 'fail', affected: 1, checked: 1, detail: `No HubSpot DKIM records found on ${d.domain}. If email is sent from a different domain, confirm in HubSpot under Settings, Domains & URLs, Email sending domains.`, examples: [d.domain] };
  },

  E4(s) {
    if (!s.forms) return unavailable(s, 'forms');
    const live = s.forms.filter((f) => !f.archived);
    if (live.length === 0) return { status: 'na', detail: 'No live forms.' };
    if (live.every((f) => f.recaptchaEnabled === undefined)) return { status: 'unchecked', detail: 'The API did not return CAPTCHA settings for forms.' };
    const bad = live.filter((f) => f.recaptchaEnabled !== true && !f.hasHoneypot);
    return countResult(bad.length, live.length, `Live forms with no CAPTCHA and no honeypot field: ${bad.length} of ${live.length}. HubSpot's built-in honeypot setting is not visible through the API; confirm it in the form editor`, bad.map((f) => f.name));
  },

  E5(s) {
    if (!s.forms) return unavailable(s, 'forms');
    const live = s.forms.filter((f) => !f.archived);
    if (live.length === 0) return { status: 'na', detail: 'No live forms.' };
    if (live.every((f) => f.consentType === undefined)) return { status: 'unchecked', detail: 'The API did not return consent settings for forms.' };
    const bad = live.filter((f) => String(f.consentType ?? '').toLowerCase() === 'none');
    return countResult(bad.length, live.length, `Live forms with no consent or privacy notice: ${bad.length} of ${live.length}`, bad.map((f) => f.name));
  },

  E6(s) {
    const t = s.tracking;
    if (!t) return unavailable(s, 'website');
    if (t.found) return { status: 'pass', affected: 0, checked: 1, detail: `HubSpot tracking code found on ${t.url}.`, examples: [] };
    if (t.tagManager) return { status: 'unchecked', detail: `The tracking code is not in the page source of ${t.url}, but a tag manager is. Confirm in HubSpot under Settings, Tracking & Analytics that the code is firing.` };
    return { status: 'fail', affected: 1, checked: 1, detail: `No HubSpot tracking code found on ${t.url}.`, examples: [t.url] };
  },

  E7(s) {
    if (!s.forms) return unavailable(s, 'forms');
    const live = s.forms.filter((f) => !f.archived);
    if (live.length === 0) return { status: 'na', detail: 'No live forms.' };
    const bad = live.filter((f) => vagueName(f.name) || /^(new )?form( #?\d+)?$/i.test(String(f.name).trim()));
    return countResult(bad.length, live.length, `Form names that do not say what the form is for: ${bad.length}`, bad.map((f) => f.name));
  },

  // Users and access
  U1(s, t) {
    if (!s.users) return unavailable(s, 'users');
    const admins = s.users.filter((u) => u.superAdmin === true);
    return {
      status: admins.length > t.maxSuperAdmins ? 'fail' : 'pass',
      affected: admins.length,
      checked: s.users.length,
      detail: `${admins.length} super admins (limit ${t.maxSuperAdmins}). Confirm each is a named person, not a shared login.`,
      examples: admins.slice(0, 10).map((u) => `user ${u.id}`),
    };
  },

  U2(s) {
    if (!s.owners?.archived) return unavailable(s, 'owners');
    const archived = new Set(s.owners.archived.map((o) => String(o.id)));
    const open = openDeals(s) ?? [];
    const contacts = sample(s, 'contacts') ?? [];
    const bad = [
      ...open.filter((d) => archived.has(String(d.properties?.hubspot_owner_id))).map((d) => `deal ${d.id}`),
      ...contacts.filter((c) => archived.has(String(c.properties?.hubspot_owner_id))).map((c) => `contact ${c.id}`),
    ];
    return countResult(bad.length, open.length + contacts.length, `Sampled open deals and contacts owned by deactivated users: ${bad.length}`, bad);
  },

  U3(s) {
    if (!s.users) return unavailable(s, 'users');
    const onTeams = s.users.filter((u) => !isBlank(u.primaryTeamId));
    if (onTeams.length === 0) return { status: 'na', detail: 'The portal does not use teams.' };
    const bad = s.users.filter((u) => isBlank(u.primaryTeamId));
    return countResult(bad.length, s.users.length, `Users not on a team while the portal uses teams: ${bad.length}`, bad.map((u) => `user ${u.id}`));
  },
};

function vagueName(name) {
  const n = String(name ?? '').trim();
  return n.length < 4 || /^(untitled|new list|new workflow|unnamed|test)\b/i.test(n) || /\bcopy\b/i.test(n) || /\(\d+\)$/.test(n) || /^list \d+$/i.test(n);
}

function walkListFilters(snapshot, visit) {
  const propsByObject = {};
  for (const [id, obj] of Object.entries(OBJECT_TYPE_IDS)) {
    if (Array.isArray(snapshot.properties?.[obj])) {
      propsByObject[id] = new Map(snapshot.properties[obj].map((p) => [p.name, p]));
    }
  }
  const walk = (list, branch, objectTypeId) => {
    if (!branch) return;
    const objType = branch.filterBranchType === 'ASSOCIATION' && branch.objectTypeId ? branch.objectTypeId : objectTypeId;
    const map = propsByObject[objType];
    for (const f of branch.filters ?? []) {
      if (f.filterType !== 'PROPERTY' || !f.property) continue;
      visit(list, f, map?.get(f.property), Boolean(map));
    }
    for (const child of branch.filterBranches ?? []) walk(list, child, objType);
  };
  for (const list of snapshot.lists ?? []) walk(list, list.filterBranch, list.objectTypeId);
}

// How to fix each automatically checked gate, and a typical size.
export const FIXES = {
  P1: ['Write a description for each property: what it means, what sets it, where it is used.', 'Half day'],
  P2: ['Pick one property per fact, copy values into it, point forms, workflows and reports at it, then retire the others.', 'Project'],
  P3: ['Internal names cannot be renamed. For new properties, follow references/naming.md; replace the worst offenders only when they cause real errors.', 'Half day'],
  P4: ['Confirm nothing uses each property (forms, workflows, reports, integrations), then archive it.', 'Half day'],
  P5: ['Create a property with the right field type, copy values across, repoint everything that uses the old one, then retire it.', 'Project'],
  P6: ['Look at the "Other" values, add the options people really need, and recode the old answers.', 'Half day'],
  P7: ['Split the list or move it to a related object. Keep long lists only for reference data such as countries.', 'Half day'],
  P8: ['Move custom properties into groups named for their business area.', 'Quick'],
  P9: ['Use short stable codes as option values on new options. Existing values only change with a planned update of everything that uses them.', 'Quick'],
  L2: ['Find the customers without a closed won deal: create the missing deals, or correct the lifecycle stage under a written rule.', 'Half day'],
  L4: ['Review stale leads: recycle, disqualify with a reason, or hand to sales, then add a workflow that flags them in future.', 'Half day'],
  L5: ['Write lifecycle definitions (references/lifecycle.md) and add workflows that set the stage from forms, deals and imports.', 'Project'],
  D1: ['Set stage probabilities so they rise from stage to stage, with closed won at 100% and closed lost at 0%.', 'Quick'],
  D2: ['Make amount and close date required at the stage where they are known, and fill in the open deals missing them.', 'Quick'],
  D3: ['Have each owner update or close their deals with past close dates, then add a weekly pipeline review.', 'Quick'],
  D4: ['Merge stages that do not mark a real buyer step, or waive the gate with the reason the extra stages exist.', 'Half day'],
  D6: ['Review stalled deals with each owner and close the dead ones with a lost reason.', 'Quick'],
  D7: ['Add the missing closed stage, and make a lost reason required on closed lost.', 'Quick'],
  D8: ['Archive pipelines nobody uses, or note why they are kept.', 'Quick'],
  S1: ['Rebuild each filter with "is any of" or "is none of" (references/filters.md), then check the record count in HubSpot.', 'Quick'],
  S2: ['Rebuild the filter on a property that exists, or archive the segment.', 'Quick'],
  S3: ['Fix the filter if the segment should have members, or archive it.', 'Quick'],
  S4: ['Rename segments as "Purpose | Who is in it" (references/naming.md).', 'Quick'],
  W4: ['Rename workflows as "Object | What it does | Trigger" (references/naming.md).', 'Quick'],
  W5: ['Add a description to each active workflow: trigger, goal and owner.', 'Half day'],
  W6: ['Turn off re-enrollment, or write the reason it is needed in the description.', 'Quick'],
  W7: ['Archive old workflows that are off, or note why they are kept.', 'Quick'],
  Q1: ['Merge duplicate companies, then find and fix the import or integration creating them.', 'Half day'],
  Q2: ['Merge duplicate contacts, then fix the source creating them.', 'Half day'],
  Q3: ['Assign owners to SQLs and later stages, and add routing (patterns 01 and 02) so it does not happen again.', 'Quick'],
  Q4: ['Add domains to companies so contacts associate automatically and duplicates can be caught.', 'Half day'],
  Q5: ['Turn on automatic company association, then associate the existing contacts.', 'Quick'],
  Q6: ['Clean name formatting with a workflow or a one-time import.', 'Quick'],
  E1: ['Add a DMARC record at _dmarc.yourdomain with your domain host. Start with p=none to monitor, then tighten once reports look clean.', 'Quick'],
  E2: ['Add an SPF record with your domain host, listing every service that sends email for the domain.', 'Quick'],
  E3: ['In HubSpot, go to Settings, Domains & URLs, Email sending domains, connect the domain, and add the DNS records HubSpot gives you.', 'Quick'],
  E4: ['Turn on CAPTCHA in each live form\'s options, or use HubSpot\'s honeypot setting.', 'Quick'],
  E5: ['Add a consent or privacy notice to forms that collect contact details, matching the privacy rules that apply to your contacts.', 'Half day'],
  E6: ['Add the HubSpot tracking code to every page of the website, or confirm your tag manager loads it.', 'Quick'],
  E7: ['Rename forms as "Team | Form | Purpose | Version" (references/naming.md).', 'Quick'],
  U1: ['Reduce super admins to the named people who need it and give others a permission set.', 'Quick'],
  U2: ['Reassign records owned by deactivated users to active owners.', 'Quick'],
  U3: ['Put every user on a team so team routing and reports include them.', 'Quick'],
};
