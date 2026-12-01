// Reads references/gates.md so the checker and the written rules never drift apart.
// gates.md is the source of truth for every gate's area, tier, check type and wording.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
export const GATES_PATH = join(here, '..', '..', 'references', 'gates.md');

const AREA_KEYS = {
  'Properties': 'properties',
  'Lifecycle stage and lead status': 'lifecycle',
  'Deals and pipelines': 'deals',
  'Segments and filters': 'segments',
  'Workflows': 'workflows',
  'Data quality': 'data',
  'Forms and email': 'email',
  'Reports and dashboards': 'reports',
  'Users and access': 'users',
  'Imports and migrations': 'imports',
};

export function parseGates(markdown) {
  const gates = [];
  let area = null;
  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    const heading = line.match(/^###\s+(.+)$/);
    if (heading) {
      area = AREA_KEYS[heading[1].trim()] ?? null;
      continue;
    }
    const row = line.match(/^\|\s*([A-Z]\d+)\s*\|\s*(Floor|Reflex|Finish)\s*\|\s*(Auto|Sample|Judged)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|$/);
    if (row && area) {
      gates.push({ id: row[1], area, tier: row[2], check: row[3], text: row[4], why: row[5] });
    }
  }
  return gates;
}

export function loadGates(path = GATES_PATH) {
  const gates = parseGates(readFileSync(path, 'utf8'));
  if (gates.length === 0) throw new Error(`No gates found in ${path}`);
  return gates;
}
