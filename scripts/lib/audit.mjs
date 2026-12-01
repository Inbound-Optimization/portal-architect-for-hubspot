// Runs every gate against a snapshot and scores the result, following references/audit-scoring.md.

import { CHECKS, FIXES, DEFAULT_THRESHOLDS } from './checks.mjs';

export const AREAS = [
  { key: 'properties', label: 'Properties', weight: 15 },
  { key: 'lifecycle', label: 'Lifecycle', weight: 15 },
  { key: 'deals', label: 'Deals and pipelines', weight: 15 },
  { key: 'segments', label: 'Segments and filters', weight: 10 },
  { key: 'workflows', label: 'Workflows', weight: 10 },
  { key: 'data', label: 'Data quality', weight: 15 },
  { key: 'email', label: 'Forms and email', weight: 10 },
  { key: 'reports', label: 'Reports and dashboards', weight: 5 },
  { key: 'users', label: 'Users and access', weight: 5 },
];

// Areas whose Floor failures break reporting or automation are ranked first.
const REPORTING_AREAS = new Set(['properties', 'lifecycle', 'deals', 'segments', 'workflows', 'reports']);

export function resolveSettings(config = {}) {
  const thresholds = { ...DEFAULT_THRESHOLDS };
  const changed = [];
  for (const [k, v] of Object.entries(config.thresholds ?? {})) {
    if (!(k in DEFAULT_THRESHOLDS)) throw new Error(`Unknown threshold "${k}" in config.`);
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) throw new Error(`Threshold "${k}" must be a number of 0 or more.`);
    if (v !== DEFAULT_THRESHOLDS[k]) changed.push({ name: k, value: v, default: DEFAULT_THRESHOLDS[k] });
    thresholds[k] = v;
  }
  return { thresholds, changed, waivers: config.waivers ?? {} };
}

export function runAudit(snapshot, gates, config = {}) {
  const settings = resolveSettings(config);
  const now = snapshot.now ? Date.parse(snapshot.now) : Date.now();
  const results = [];

  for (const gate of gates) {
    if (gate.area === 'imports') continue; // checked by the migrate command, not scored here
    const base = { ...gate, fix: FIXES[gate.id]?.[0] ?? null, size: FIXES[gate.id]?.[1] ?? null };

    const check = CHECKS[gate.id];
    if (gate.check === 'Judged' || !check) {
      results.push({ ...base, status: 'ASK', detail: gate.check === 'Judged' ? 'Needs an answer from the portal owner.' : 'Not checked automatically yet. Needs an answer from the portal owner.' });
      continue;
    }

    let r;
    try {
      r = check(snapshot, settings.thresholds, now, gate);
    } catch (err) {
      r = { status: 'unchecked', detail: `Check failed to run: ${err.message}` };
    }

    let status;
    if (r.status === 'pass') status = 'PASS';
    else if (r.status === 'na') status = 'NA';
    else if (r.status === 'unchecked') status = 'UNCHECKED';
    else if (gate.tier === 'Floor') status = 'FAIL';
    else if (gate.tier === 'Finish') status = 'NOTE';
    else status = 'FIX';

    let waiver = null;
    if (status === 'FIX') {
      const reason = String(settings.waivers[gate.id] ?? '').trim();
      if (reason.length >= 24) {
        status = 'WAIVED';
        waiver = reason;
      }
    }
    results.push({ ...base, ...r, status, waiver });
  }

  const usesDeals = (snapshot.samples?.deals?.length ?? 0) > 0 || !snapshot.samples;
  return { results, score: scoreResults(results, { usesDeals }), settings, meta: snapshot.meta ?? {} };
}

export function scoreResults(results, { usesDeals = true } = {}) {
  const CHECKED = new Set(['PASS', 'FAIL', 'FIX', 'WAIVED', 'NOTE']);
  const areas = AREAS.filter((a) => usesDeals || a.key !== 'deals').map((a) => {
    const inArea = results.filter((r) => r.area === a.key);
    const fails = inArea.filter((r) => r.status === 'FAIL').length;
    const fixes = inArea.filter((r) => r.status === 'FIX').length;
    // An area where nothing was actually checked is not scored, so it cannot show a free 100.
    const scored = inArea.some((r) => CHECKED.has(r.status));
    return { ...a, scored, score: scored ? Math.max(0, 100 - 25 * fails - 10 * fixes) : null, fails, fixes };
  });

  const scoredAreas = areas.filter((a) => a.scored);
  const totalWeight = scoredAreas.reduce((sum, a) => sum + a.weight, 0);
  const score = totalWeight === 0 ? 0 : Math.round(scoredAreas.reduce((sum, a) => sum + a.score * a.weight, 0) / totalWeight);

  let grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';
  const counts = {};
  for (const s of ['FAIL', 'FIX', 'WAIVED', 'NOTE', 'ASK', 'PASS', 'NA', 'UNCHECKED']) counts[s] = results.filter((r) => r.status === s).length;
  const capped = counts.FAIL > 0 && (grade === 'A' || grade === 'B');
  if (capped) grade = 'C';

  const automatic = results.filter((r) => r.check !== 'Judged');
  const unreadShare = automatic.length > 0 ? counts.UNCHECKED / automatic.length : 0;
  const provisional = unreadShare >= 0.2;

  // Too little was read to grade honestly: no score, no letter.
  if (unreadShare >= 0.5) {
    return { score: null, grade: 'None', incomplete: true, capped: false, provisional: true, counts, areas };
  }
  return { score, grade, incomplete: false, capped, provisional, counts, areas };
}

export function rankFixes(results) {
  const rank = (r) => {
    if (r.status === 'FAIL') return REPORTING_AREAS.has(r.area) ? 0 : 1;
    if (r.status === 'FIX') return 2;
    if (r.status === 'ASK') return 3;
    if (r.status === 'NOTE') return 4;
    return 9;
  };
  return results
    .filter((r) => rank(r) < 9)
    .sort((a, b) => rank(a) - rank(b) || (b.affected ?? 0) - (a.affected ?? 0) || a.id.localeCompare(b.id, 'en', { numeric: true }));
}
