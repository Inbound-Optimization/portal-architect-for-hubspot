// Run with: node --test scripts/
// Every test uses the fake portal in fixtures/. Nothing here talks to HubSpot.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { loadGates } from './lib/gates.mjs';
import { CHECKS, FIXES } from './lib/checks.mjs';
import { runAudit, scoreResults, resolveSettings } from './lib/audit.mjs';
import { renderHtml, renderJson } from './lib/report.mjs';
import { assertReadOnly, createClient, collectSnapshot } from './lib/hubspot.mjs';
import { pickDomain, cleanDomain, checkEmailDomain, checkTracking } from './lib/web.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const FIXTURE = join(here, 'fixtures', 'sample-portal.json');
const fixture = () => JSON.parse(readFileSync(FIXTURE, 'utf8'));
const gates = loadGates();
const auditFixture = () => {
  const snap = fixture();
  return runAudit(snap, gates, snap.config);
};
const statusOf = (audit) => Object.fromEntries(audit.results.map((r) => [r.id, r.status]));

test('gates.md parses into 62 gates with the documented tiers', () => {
  assert.equal(gates.length, 62);
  const count = (tier) => gates.filter((g) => g.tier === tier).length;
  assert.equal(count('Floor'), 22);
  assert.equal(count('Reflex'), 31);
  assert.equal(count('Finish'), 9);
  assert.equal(new Set(gates.map((g) => g.id)).size, 62, 'gate ids are unique');
  assert.equal(gates.filter((g) => g.area === 'email').length, 8);
});

test('pickDomain finds the company domain and ignores free mail', () => {
  assert.equal(pickDomain(['a@acme.example', 'b@ACME.example', 'c@gmail.com', 'd@other.example', null]), 'acme.example');
  assert.equal(pickDomain(['a@gmail.com', 'b@hubspot.com']), null);
  assert.equal(cleanDomain('https://www.Acme.example/about'), 'acme.example');
  assert.throws(() => cleanDomain('not a domain'), /not a domain/);
});

test('email domain checks read SPF, DMARC and HubSpot DKIM records', async () => {
  const records = {
    'acme.example': [['v=spf1 include:_spf.example ~all']],
    '_dmarc.acme.example': [['v=DMARC1; p=quarantine; rua=mailto:x@acme.example']],
  };
  const resolveTxt = async (name) => {
    if (records[name]) return records[name];
    throw Object.assign(new Error('nope'), { code: 'ENOTFOUND' });
  };
  const cnames = new Set(['hs1-123._domainkey.acme.example', 'hs2-123._domainkey.acme.example']);
  const resolveCname = async (name) => {
    if (cnames.has(name)) return ['acme-example.hs10a.dkim.hubspotemail.net'];
    throw Object.assign(new Error('nope'), { code: 'ENODATA' });
  };
  const ok = await checkEmailDomain('acme.example', '123', { resolveTxt, resolveCname });
  assert.deepEqual(ok, { domain: 'acme.example', spf: true, dmarc: true, dmarcPolicy: 'quarantine', dkim: true });
  const bad = await checkEmailDomain('other.example', '123', { resolveTxt, resolveCname });
  assert.deepEqual(bad, { domain: 'other.example', spf: false, dmarc: false, dmarcPolicy: null, dkim: false });
  const noPortal = await checkEmailDomain('acme.example', null, { resolveTxt, resolveCname });
  assert.equal(noPortal.dkim, null);
});

test('tracking check finds this portal\'s script and notices tag managers', async () => {
  const page = (html, status = 200) => async () => new Response(html, { status });
  const found = await checkTracking('acme.example', '123', { fetchImpl: page('<script src="//js-na2.hs-scripts.com/123.js"></script>') });
  assert.equal(found.found, true);
  const other = await checkTracking('acme.example', '123', { fetchImpl: page('<script src="//js.hs-scripts.com/999.js"></script>') });
  assert.equal(other.found, false);
  const gtm = await checkTracking('acme.example', '123', { fetchImpl: page('<script src="https://www.googletagmanager.com/gtm.js"></script>') });
  assert.deepEqual([gtm.found, gtm.tagManager], [false, true]);
  await assert.rejects(() => checkTracking('acme.example', '123', { fetchImpl: page('down', 503) }), /Could not load the website/);
});

test('every Auto and Sample gate has a check and a fix, and every check has a gate', () => {
  const automatic = gates.filter((g) => g.check !== 'Judged' && g.area !== 'imports');
  for (const g of automatic) {
    assert.ok(CHECKS[g.id], `missing check for ${g.id}`);
    assert.ok(FIXES[g.id], `missing fix text for ${g.id}`);
  }
  const ids = new Set(gates.map((g) => g.id));
  for (const id of Object.keys(CHECKS)) {
    assert.ok(ids.has(id), `check ${id} has no gate in gates.md`);
    assert.notEqual(gates.find((g) => g.id === id).check, 'Judged', `${id} is Judged in gates.md but has an automatic check`);
  }
});

test('the fake portal produces the planted findings', () => {
  const s = statusOf(auditFixture());
  const expected = {
    P1: 'FAIL', P2: 'FAIL', P3: 'FIX', P4: 'FIX', P5: 'FIX', P6: 'FIX', P7: 'FIX', P8: 'NOTE', P9: 'NOTE',
    L1: 'ASK', L2: 'FAIL', L3: 'ASK', L4: 'FIX', L5: 'PASS', L6: 'ASK',
    D1: 'FAIL', D2: 'FAIL', D3: 'FIX', D4: 'FIX', D5: 'ASK', D6: 'FIX', D7: 'FIX', D8: 'NOTE',
    S1: 'FAIL', S2: 'FAIL', S3: 'FIX', S4: 'FIX', S5: 'ASK',
    W1: 'ASK', W2: 'ASK', W3: 'ASK', W4: 'FIX', W5: 'ASK', W6: 'FIX', W7: 'FIX', W8: 'ASK',
    Q1: 'FAIL', Q2: 'FAIL', Q3: 'FIX', Q4: 'FIX', Q5: 'FIX', Q6: 'NOTE',
    E1: 'FAIL', E2: 'PASS', E3: 'FIX', E4: 'FIX', E5: 'FIX', E6: 'FIX', E7: 'NOTE', E8: 'ASK',
    R1: 'ASK', R2: 'ASK', R3: 'ASK',
    U1: 'FAIL', U2: 'FAIL', U3: 'FIX', U4: 'ASK',
  };
  for (const [id, status] of Object.entries(expected)) assert.equal(s[id], status, `${id}`);
  assert.equal(Object.keys(s).length, Object.keys(expected).length, 'imports gates are not scored');
});

test('exact counts replace the sample for P4 and L5 when collected', () => {
  const snap = fixture();
  snap.propertyUsage = { contacts: { territory: 5, territory_2: 0, RenewalDate: 3, lead_source_detail: 9, interest_area: 2 }, companies: { account_type: 4 }, deals: { closed_lost_reason: 1 } };
  snap.lifecycleCoverage = { withStage: 10, total: 100 };
  const audit = runAudit(snap, gates, snap.config);
  const p4 = audit.results.find((r) => r.id === 'P4');
  assert.deepEqual(p4.examples, ['contacts.territory_2']);
  assert.match(p4.detail, /on any record: 1 of 7/);
  const l5 = audit.results.find((r) => r.id === 'L5');
  assert.equal(l5.status, 'FIX');
  assert.match(l5.detail, /10 of 100 contacts/);
});

test('naming and typed-text checks do not flag HubSpot form-question properties', () => {
  const snap = fixture();
  snap.properties.contacts.push(
    { name: 'how_do_you_measure_revenue__039_s_impact_', label: 'How do you measure marketing revenue and its impact?', type: 'string', fieldType: 'text', hubspotDefined: false, groupName: 'forms', description: 'Form question.', createdAt: '2025-01-01T00:00:00.000Z' },
  );
  const audit = runAudit(snap, gates, snap.config);
  for (const id of ['P3', 'P5']) {
    const r = audit.results.find((x) => x.id === id);
    assert.ok(!r.examples.some((e) => e.includes('how_do_you_measure')), `${id} flagged a form question`);
  }
});

test('a good segment filter passes and the right list is flagged', () => {
  const audit = auditFixture();
  const s1 = audit.results.find((r) => r.id === 'S1');
  assert.equal(s1.affected, 1);
  assert.match(s1.examples[0], /^Customers \| Contacts who bought/);
});

test('Q5 accepts any company sharing the domain', () => {
  const q5 = auditFixture().results.find((r) => r.id === 'Q5');
  assert.deepEqual(q5.examples, ['contact c2']);
});

test('sample thresholds: one stray record does not fail a Floor gate at default settings', () => {
  const snap = fixture();
  const audit = runAudit(snap, gates, {}); // default floorSampleMinRecords is 10
  const s = statusOf(audit);
  assert.equal(s.Q1, 'PASS');
  assert.equal(s.L2, 'PASS');
  assert.match(audit.results.find((r) => r.id === 'Q1').detail, /2 of 3 sampled records/);
});

test('scoring follows audit-scoring.md', () => {
  const audit = auditFixture();
  const props = audit.score.areas.find((a) => a.key === 'properties');
  assert.equal(props.score, 100 - 25 * 2 - 10 * 5 < 0 ? 0 : 100 - 25 * 2 - 10 * 5);
  assert.equal(audit.score.grade, 'F');
  const weights = audit.score.areas.reduce((sum, a) => sum + a.weight, 0);
  assert.equal(weights, 100);
  const reports = audit.score.areas.find((a) => a.key === 'reports');
  assert.equal(reports.scored, false, 'an area with only unanswered questions is not scored');
  assert.equal(reports.score, null);
});

test('any Floor failure caps an A or B at C', () => {
  const results = gates
    .filter((g) => g.area !== 'imports')
    .map((g) => ({ ...g, status: g.id === 'U1' ? 'FAIL' : 'PASS' }));
  const score = scoreResults(results);
  assert.ok(score.score >= 90);
  assert.equal(score.grade, 'C');
  assert.equal(score.capped, true);
});

test('a portal without deals drops the deals area and rescales weights', () => {
  const results = gates.filter((g) => g.area !== 'imports').map((g) => ({ ...g, status: 'PASS' }));
  const score = scoreResults(results, { usesDeals: false });
  assert.ok(!score.areas.some((a) => a.key === 'deals'));
  assert.equal(score.score, 100);
  assert.equal(score.grade, 'A');
});

test('a Reflex gate is waived only with a real reason', () => {
  const snap = fixture();
  const short = runAudit(snap, gates, { ...snap.config, waivers: { D4: 'needed' } });
  assert.equal(statusOf(short).D4, 'FIX');
  const real = runAudit(snap, gates, { ...snap.config, waivers: { D4: 'Renewals has nine steps because legal and procurement review are real buyer steps.' } });
  assert.equal(statusOf(real).D4, 'WAIVED');
  const floor = runAudit(snap, gates, { ...snap.config, waivers: { D1: 'A long reason that should still not waive a Floor gate.' } });
  assert.equal(statusOf(floor).D1, 'FAIL');
});

test('unknown or invalid thresholds are refused', () => {
  assert.throws(() => resolveSettings({ thresholds: { notAThing: 3 } }), /Unknown threshold/);
  assert.throws(() => resolveSettings({ thresholds: { maxOpenStages: -1 } }), /must be a number/);
});

test('missing data is reported as not checked, never as a pass', () => {
  const snap = fixture();
  delete snap.workflows;
  snap.unavailable = { workflows: 'HubSpot returned 403. The private app is missing a scope for this.' };
  const s = statusOf(runAudit(snap, gates, snap.config));
  for (const id of ['W4', 'W6', 'W7']) assert.equal(s[id], 'UNCHECKED');
});

test('the report never contains names, emails or the domain-level personal data from the sample', () => {
  const audit = auditFixture();
  const html = renderHtml(audit, { generatedAt: '2026-12-01T00:00:00.000Z' });
  const json = renderJson(audit, { generatedAt: '2026-12-01T00:00:00.000Z' });
  for (const secret of ['pat@acme.example', 'sam@acme.example', 'fixture-contact-0000@gmail.com', 'Rivera', 'SAM']) {
    assert.ok(!html.includes(secret), `html leaked ${secret}`);
    assert.ok(!json.includes(secret), `json leaked ${secret}`);
  }
  assert.match(html, /changed nothing and did not save the access token/);
});

test('the report escapes HTML in names that come from the portal', () => {
  const snap = fixture();
  snap.lists[1].name = '<script>alert(1)</script>';
  const html = renderHtml(runAudit(snap, gates, snap.config));
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('the HTTP client refuses every write', () => {
  assert.doesNotThrow(() => assertReadOnly('GET', '/crm/v3/properties/contacts'));
  assert.doesNotThrow(() => assertReadOnly('POST', '/crm/v3/objects/deals/search'));
  assert.doesNotThrow(() => assertReadOnly('POST', '/crm/v3/objects/contacts/batch/read'));
  assert.doesNotThrow(() => assertReadOnly('POST', '/crm/v3/lists/search'));
  for (const [m, p] of [
    ['POST', '/crm/v3/objects/contacts'],
    ['POST', '/crm/v3/objects/contacts/batch/update'],
    ['POST', '/crm/v3/objects/contacts/batch/archive'],
    ['PATCH', '/crm/v3/objects/contacts/1'],
    ['PUT', '/crm/v3/lists/1'],
    ['DELETE', '/crm/v3/objects/contacts/1'],
    ['POST', '/crm/v3/objects/deals/search/../batch/update'],
  ]) {
    assert.throws(() => assertReadOnly(m, p), /only reads/, `${m} ${p} should be blocked`);
  }
});

test('the client never sends a blocked request and keeps the token out of errors', async () => {
  let sent = 0;
  const fakeFetch = async () => {
    sent++;
    return new Response(JSON.stringify({ message: 'nope' }), { status: 401, headers: { 'content-type': 'application/json' } });
  };
  const client = createClient('pat-secret-token', { fetchImpl: fakeFetch, sleep: async () => {} });
  await assert.rejects(() => client.post('/crm/v3/objects/contacts', {}), /only reads/);
  assert.equal(sent, 0);
  await assert.rejects(
    () => client.get('/crm/v3/properties/contacts'),
    (err) => !err.message.includes('pat-secret-token') && /did not accept the key/.test(err.message),
  );
});

test('a rejected key stops the whole run after the first call', async () => {
  let sent = 0;
  const fakeFetch = async () => {
    sent++;
    return new Response('{}', { status: 401, headers: { 'content-type': 'application/json' } });
  };
  const client = createClient('pat-bad', { fetchImpl: fakeFetch, sleep: async () => {} });
  await assert.rejects(() => collectSnapshot(client), (err) => err.code === 'AUTH');
  assert.equal(sent, 1);
});

test('a portal that could not be read gets no grade, never an A', () => {
  const snap = { now: '2026-12-01T00:00:00.000Z', unavailable: {}, samples: {}, properties: {} };
  const audit = runAudit(snap, gates, {});
  assert.equal(audit.score.incomplete, true);
  assert.equal(audit.score.grade, 'None');
  assert.equal(audit.score.score, null);
  const html = renderHtml(audit);
  assert.match(html, /Too few checks could run/);
  assert.doesNotMatch(html, /class="grade">A</);
});

test('the command line runs on the fixture and writes both reports', () => {
  const out = mkdtempSync(join(tmpdir(), 'hs-architect-'));
  try {
    const stdout = execFileSync(process.execPath, [join(here, 'portal-check.mjs'), '--fixture', FIXTURE, '--out', out], { encoding: 'utf8' });
    assert.match(stdout, /Grade F/);
    const files = readdirSync(out).sort();
    assert.deepEqual(files, ['portal-audit-2026-12-01.html', 'portal-audit-2026-12-01.json']);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
