// Writes the audit as a self-contained HTML page and a JSON file.
// Reports name records by id only. No names, emails or phone numbers are written.

import { rankFixes } from './audit.mjs';

const BOOKING_URL = 'https://calendly.com/rileypopovich';

const STATUS_LABEL = {
  FAIL: 'Must fix',
  FIX: 'Should fix',
  WAIVED: 'Waived',
  NOTE: 'Polish',
  ASK: 'Needs your answer',
  PASS: 'Passed',
  NA: 'Does not apply',
  UNCHECKED: 'Not checked',
};

function esc(v) {
  return String(v ?? '')
    .replace(/`/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function findingCard(r) {
  const examples = (r.examples ?? []).length
    ? `<details><summary>Examples (${r.examples.length}${r.affected > r.examples.length ? ` of ${r.affected}` : ''})</summary><ul>${r.examples.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></details>`
    : '';
  const fix = r.fix ? `<p><strong>Fix:</strong> ${esc(r.fix)}${r.size ? ` <span class="size">${esc(r.size)}</span>` : ''}</p>` : '';
  const waiver = r.waiver ? `<p><strong>Waived because:</strong> ${esc(r.waiver)}</p>` : '';
  return `<article class="finding s-${esc(r.status)}">
  <header><span class="tag">${esc(STATUS_LABEL[r.status])}</span><span class="gate">${esc(r.id)} · ${esc(r.tier)}</span></header>
  <h3>${esc(r.text)}</h3>
  <p class="detail">${esc(r.detail)}</p>
  <p><strong>Why it matters:</strong> ${esc(r.why)}</p>
  ${fix}${waiver}${examples}
</article>`;
}

export function renderHtml(audit, { generatedAt = new Date().toISOString() } = {}) {
  const { score, results, settings, meta } = audit;
  const ranked = rankFixes(results);
  const top = ranked.filter((r) => r.status === 'FAIL' || r.status === 'FIX').slice(0, 3);
  const action = ranked.filter((r) => r.status === 'FAIL' || r.status === 'FIX');
  const asks = ranked.filter((r) => r.status === 'ASK');
  const notes = ranked.filter((r) => r.status === 'NOTE');
  const other = results.filter((r) => ['PASS', 'NA', 'UNCHECKED', 'WAIVED'].includes(r.status));
  const c = score.counts;

  const gradeNote = [
    score.capped ? 'Capped at C because at least one must-fix rule is broken.' : '',
    score.provisional ? 'Provisional: some automatic checks could not run (see Not checked below).' : '',
  ].filter(Boolean).join(' ');

  const areaRows = score.areas
    .map((a) => a.scored
      ? `<tr><td>${esc(a.label)}</td><td class="num">${a.score}</td><td class="num">${a.fails}</td><td class="num">${a.fixes}</td><td><div class="bar"><span style="width:${a.score}%"></span></div></td></tr>`
      : `<tr><td>${esc(a.label)}</td><td class="num">Not scored</td><td class="num">${a.fails}</td><td class="num">${a.fixes}</td><td>Needs your answers below</td></tr>`)
    .join('');

  const changed = settings.changed.length
    ? `<p>Thresholds changed from the defaults: ${settings.changed.map((t) => `${esc(t.name)} ${esc(t.value)} (default ${esc(t.default)})`).join(', ')}.</p>`
    : '<p>All thresholds are the defaults.</p>';

  const otherRows = other
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
    .map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(STATUS_LABEL[r.status])}</td><td>${esc(r.text)}</td><td>${esc(r.detail)}</td></tr>`)
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HubSpot portal audit: ${score.incomplete ? 'no grade' : `grade ${esc(score.grade)}`}</title>
<style>
:root {
  --ink: #1d232b; --muted: #5b6573; --line: #dde2e8; --paper: #ffffff; --wash: #f4f6f8;
  --fail: #b3261e; --fix: #a15c00; --note: #3d6b8f; --ask: #5a4b8a; --pass: #2e7d4f;
  --font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
* { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font-family: var(--font); color: var(--ink); background: var(--wash); line-height: 1.5; }
main { max-width: 920px; margin: 0 auto; padding: 32px 20px 64px; }
h1 { font-size: 1.6rem; margin: 0 0 4px; }
h2 { font-size: 1.2rem; margin: 40px 0 12px; }
h3 { font-size: 1rem; margin: 4px 0 6px; }
.sub { color: var(--muted); margin: 0 0 24px; }
.summary { display: grid; grid-template-columns: minmax(0, 160px) minmax(0, 1fr); gap: 24px; background: var(--paper); border: 1px solid var(--line); border-radius: 10px; padding: 24px; }
.grade { font-size: 4rem; font-weight: 700; line-height: 1; }
.score { color: var(--muted); }
.counts { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 8px 0; padding: 0; list-style: none; }
.counts b { font-size: 1.2rem; }
table { width: 100%; border-collapse: collapse; background: var(--paper); border: 1px solid var(--line); }
th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line); vertical-align: top; font-size: 0.92rem; }
td.num { text-align: right; font-variant-numeric: tabular-nums; }
.bar { background: var(--wash); height: 8px; border-radius: 4px; min-width: 80px; }
.bar span { display: block; height: 8px; border-radius: 4px; background: var(--ink); }
.finding { background: var(--paper); border: 1px solid var(--line); border-left: 4px solid var(--line); border-radius: 8px; padding: 14px 16px; margin: 12px 0; }
.finding header { display: flex; justify-content: space-between; gap: 12px; font-size: 0.85rem; color: var(--muted); }
.finding .tag { font-weight: 600; }
.s-FAIL { border-left-color: var(--fail); } .s-FAIL .tag { color: var(--fail); }
.s-FIX { border-left-color: var(--fix); } .s-FIX .tag { color: var(--fix); }
.s-NOTE { border-left-color: var(--note); } .s-NOTE .tag { color: var(--note); }
.s-ASK { border-left-color: var(--ask); } .s-ASK .tag { color: var(--ask); }
.detail { margin: 0 0 6px; }
.size { display: inline-block; margin-left: 6px; padding: 0 8px; border: 1px solid var(--line); border-radius: 10px; font-size: 0.8rem; color: var(--muted); }
details summary { cursor: pointer; color: var(--muted); font-size: 0.9rem; }
details summary:focus-visible, a:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.cta { background: var(--paper); border: 1px solid var(--line); border-radius: 10px; padding: 20px 24px; margin-top: 40px; }
a { color: var(--ink); }
footer { color: var(--muted); font-size: 0.85rem; margin-top: 32px; }
@media (max-width: 640px) { .summary { grid-template-columns: minmax(0, 1fr); } }
@media print { body { background: #fff; } details { display: block; } }
</style>
</head>
<body>
<main>
<h1>HubSpot portal audit</h1>
<p class="sub">${meta.portalId ? `Portal ${esc(meta.portalId)}. ` : ''}Run ${esc(generatedAt.slice(0, 10))}. Made with Portal Architect for HubSpot.</p>

<section class="summary" aria-label="Summary">
  <div>${score.incomplete
    ? '<div class="grade">None</div><div class="score">Too few checks could run to grade this portal</div>'
    : `<div class="grade">${esc(score.grade)}</div><div class="score">Score ${score.score} of 100</div>`}</div>
  <div>
    <ul class="counts">
      <li><b>${c.FAIL}</b> must fix</li><li><b>${c.FIX}</b> should fix</li><li><b>${c.WAIVED}</b> waived</li>
      <li><b>${c.NOTE}</b> polish</li><li><b>${c.ASK}</b> need your answer</li><li><b>${c.PASS}</b> passed</li>
    </ul>
    ${gradeNote ? `<p>${esc(gradeNote)}</p>` : ''}
    ${top.length ? `<p><strong>Fix these first:</strong></p><ol>${top.map((r) => `<li>${esc(r.id)}: ${esc(r.text)}</li>`).join('')}</ol>` : '<p>No must-fix or should-fix problems found.</p>'}
  </div>
</section>

<h2>Scores by area</h2>
<table><thead><tr><th>Area</th><th class="num">Score</th><th class="num">Must fix</th><th class="num">Should fix</th><th></th></tr></thead><tbody>${areaRows}</tbody></table>

<h2>What to fix, in order (${action.length})</h2>
${action.map(findingCard).join('') || '<p>Nothing to fix.</p>'}

<h2>Questions for the portal owner (${asks.length})</h2>
<p>The API cannot see these. Answer them to finish the audit.</p>
${asks.map(findingCard).join('')}

<h2>Polish (${notes.length})</h2>
${notes.map(findingCard).join('') || '<p>None.</p>'}

<h2>Everything else (${other.length})</h2>
<table><thead><tr><th>Gate</th><th>Result</th><th>Rule</th><th>Detail</th></tr></thead><tbody>${otherRows}</tbody></table>

<section class="cta">
  <h2 style="margin-top:0">Want help fixing this?</h2>
  <p>Built by Riley Popovich at Inbound Optimization. If this audit turned up more than you want to fix yourself, <a href="${BOOKING_URL}">book time with me</a>.</p>
</section>

<footer>
  <p>This checker only read the portal. It changed nothing and did not save the access token.</p>
  <p>Sample checks looked at up to ${esc(meta.sampleSize ?? 'the first 1,000')} records per object.${meta.apiCalls ? ` ${esc(meta.apiCalls)} API calls.` : ''}</p>
  ${changed}
</footer>
</main>
</body>
</html>
`;
}

export function renderJson(audit, { generatedAt = new Date().toISOString() } = {}) {
  return JSON.stringify(
    {
      generatedAt,
      portalId: audit.meta.portalId ?? null,
      score: audit.score,
      thresholdsChanged: audit.settings.changed,
      results: audit.results.map(({ id, area, tier, check, text, status, affected, checked, detail, examples, fix, size, waiver }) => ({
        id, area, tier, check, text, status, affected, checked, detail, examples, fix, size, waiver,
      })),
    },
    null,
    2,
  );
}
