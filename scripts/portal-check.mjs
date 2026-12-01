#!/usr/bin/env node
// Portal Architect for HubSpot: portal checker.
// Reads a HubSpot portal (read-only), grades it against references/gates.md and writes a report.
//
//   node scripts/portal-check.mjs                      asks for a HubSpot service key
//   node scripts/portal-check.mjs --fixture <file>     runs on saved test data, no network
//
// Options:
//   --out <folder>       where to write the report (default: reports)
//   --sample <number>    records to sample per object (default 1000, max 10000)
//   --config <file>      JSON with "thresholds" and "waivers" (see scripts/README.md)
//   --domain <domain>    your email sending domain and website, if the checker guesses wrong
//
// The key can also come from the HUBSPOT_TOKEN environment variable. It is never saved.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { loadGates } from './lib/gates.mjs';
import { runAudit } from './lib/audit.mjs';
import { renderHtml, renderJson } from './lib/report.mjs';
import { createClient, collectSnapshot } from './lib/hubspot.mjs';
import { cleanDomain } from './lib/web.mjs';

function parseArgs(argv) {
  const args = { out: 'reports', sample: 1000 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`${a} needs a value.`);
      return argv[++i];
    };
    if (a === '--fixture') args.fixture = next();
    else if (a === '--out') args.out = next();
    else if (a === '--sample') args.sample = Number(next());
    else if (a === '--config') args.config = next();
    else if (a === '--domain') args.domain = cleanDomain(next());
    else if (a === '--help' || a === '-h') args.help = true;
    else throw new Error(`Unknown option ${a}. Run with --help to see the options.`);
  }
  if (!Number.isInteger(args.sample) || args.sample < 1 || args.sample > 10000) throw new Error('--sample must be a whole number from 1 to 10000.');
  return args;
}

// Reads the token without showing it. Each character shows as *, so a paste is visible.
function askHidden(question) {
  return new Promise((resolvePromise, rejectPromise) => {
    const stdin = process.stdin;
    let value = '';
    process.stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const finish = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
      process.stdout.write('\n');
    };
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          finish();
          resolvePromise(value.trim());
          return;
        }
        if (ch === '\u0003') {
          finish();
          rejectPromise(new Error('Cancelled.'));
          return;
        }
        if (ch === '\u0008' || ch === '\u007f') {
          if (value.length) {
            value = value.slice(0, -1);
            process.stdout.write('\b \b');
          }
          continue;
        }
        if (ch >= ' ') {
          value += ch;
          process.stdout.write('*');
        }
      }
    };
    stdin.on('data', onData);
  });
}

function readJson(path, what) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new Error(`Could not read the ${what} file ${path}: ${err.message}`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'));
    return;
  }

  const gates = loadGates();
  const config = args.config ? readJson(args.config, 'config') : {};
  let snapshot;

  if (args.fixture) {
    snapshot = readJson(args.fixture, 'fixture');
    Object.assign(config, { thresholds: { ...(snapshot.config?.thresholds ?? {}), ...(config.thresholds ?? {}) }, waivers: { ...(snapshot.config?.waivers ?? {}), ...(config.waivers ?? {}) } });
    console.log(`Using test data from ${args.fixture}. No connection to HubSpot.`);
  } else {
    let token = process.env.HUBSPOT_TOKEN?.trim();
    if (!token) {
      if (!process.stdin.isTTY) throw new Error('No token. Set HUBSPOT_TOKEN or run this in a terminal so it can ask for one.');
      console.log('Paste your HubSpot service key once, then press Enter. It shows as stars and is never saved.');
      token = await askHidden('Token: ');
    }
    if (!token) throw new Error('No token entered.');
    const client = createClient(token, { log: (m) => console.log(m) });
    token = null;
    snapshot = await collectSnapshot(client, { sampleSize: args.sample, domain: args.domain, log: (m) => console.log(m) });
  }

  const audit = runAudit(snapshot, gates, config);
  const generatedAt = snapshot.now ?? new Date().toISOString();
  const outDir = resolve(args.out);
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
  const stamp = generatedAt.slice(0, 10);
  const htmlPath = join(outDir, `portal-audit-${stamp}.html`);
  const jsonPath = join(outDir, `portal-audit-${stamp}.json`);
  writeFileSync(htmlPath, renderHtml(audit, { generatedAt }), 'utf8');
  writeFileSync(jsonPath, renderJson(audit, { generatedAt }), 'utf8');

  const s = audit.score;
  console.log('');
  if (s.incomplete) console.log('No grade: too few checks could run. The report lists what could not be read and why.');
  else console.log(`Grade ${s.grade} (score ${s.score})${s.capped ? ', capped at C by a must-fix rule' : ''}${s.provisional ? ', provisional' : ''}`);
  console.log(`${s.counts.FAIL} must fix, ${s.counts.FIX} should fix, ${s.counts.NOTE} polish, ${s.counts.ASK} need your answer, ${s.counts.PASS} passed`);
  if (s.counts.UNCHECKED) console.log(`${s.counts.UNCHECKED} checks could not run. The report says why.`);
  console.log(`Report: ${htmlPath}`);
}

main().catch((err) => {
  console.error(`\nStopped: ${err.message}`);
  process.exitCode = 1;
});
