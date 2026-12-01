// Public checks outside HubSpot for the Forms and email gates (E1, E2, E3, E6).
// Read-only: DNS lookups of the sending domain's public records, and one GET of the home page.
// Nothing is sent to these servers except the lookup or page request itself.

import { promises as dns } from 'node:dns';

const FREE_EMAIL = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com', 'msn.com',
  'aol.com', 'icloud.com', 'me.com', 'protonmail.com', 'proton.me', 'hubspot.com',
]);

const NOT_FOUND = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN', 'ESERVFAIL']);

// The most common company domain among the portal's users. Returns null when there is none.
export function pickDomain(emails) {
  const counts = new Map();
  for (const e of emails ?? []) {
    const m = String(e ?? '').toLowerCase().trim().match(/@([a-z0-9.-]+\.[a-z]{2,})$/);
    if (!m || FREE_EMAIL.has(m[1])) continue;
    counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : null;
}

export function cleanDomain(domain) {
  const d = String(domain ?? '').toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/?#].*$/, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) throw new Error(`"${domain}" is not a domain name.`);
  return d;
}

async function txt(resolveTxt, name) {
  try {
    return (await resolveTxt(name)).map((parts) => parts.join(''));
  } catch (err) {
    if (NOT_FOUND.has(err.code)) return [];
    throw err;
  }
}

async function exists(resolveCname, name) {
  try {
    return (await resolveCname(name)).length > 0;
  } catch (err) {
    if (NOT_FOUND.has(err.code)) return false;
    throw err;
  }
}

export async function checkEmailDomain(domain, portalId, { resolveTxt = dns.resolveTxt, resolveCname = dns.resolveCname } = {}) {
  const root = await txt(resolveTxt, domain);
  const dmarcRecords = await txt(resolveTxt, `_dmarc.${domain}`);
  const dmarc = dmarcRecords.find((r) => /^v=DMARC1/i.test(r.trim()));
  const policy = dmarc?.match(/(?:^|;)\s*p\s*=\s*([a-z]+)/i)?.[1]?.toLowerCase() ?? null;
  let dkim = null;
  if (portalId) {
    dkim = (await exists(resolveCname, `hs1-${portalId}._domainkey.${domain}`))
      && (await exists(resolveCname, `hs2-${portalId}._domainkey.${domain}`));
  }
  return {
    domain,
    spf: root.some((r) => /^v=spf1(\s|$)/i.test(r.trim())),
    dmarc: Boolean(dmarc),
    dmarcPolicy: policy,
    dkim,
  };
}

export async function checkTracking(domain, portalId, { fetchImpl = globalThis.fetch } = {}) {
  const errors = [];
  for (const url of [`https://${domain}/`, `https://www.${domain}/`]) {
    try {
      const res = await fetchImpl(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'portal-architect-checker' } });
      if (!res.ok) {
        errors.push(`${url} returned ${res.status}`);
        continue;
      }
      const html = (await res.text()).slice(0, 3_000_000);
      const pattern = portalId ? new RegExp(`hs-scripts\\.com/${portalId}\\.js`) : /hs-scripts\.com\/\d+\.js/;
      return {
        url,
        found: pattern.test(html),
        tagManager: /googletagmanager\.com|cdn\.segment\.com/.test(html),
      };
    } catch (err) {
      errors.push(`${url}: ${err.message}`);
    }
  }
  throw new Error(`Could not load the website (${errors.join('; ')}).`);
}
