# Portal checker

`portal-check.mjs` reads a HubSpot portal, checks it against every automatic gate in `references/gates.md`, and writes a scored report (HTML and JSON) using the math in `references/audit-scoring.md`.

## Safety

- **Read-only.** The checker only sends GET requests, plus POST requests to HubSpot's search and batch-read endpoints, which read data. Every other request is blocked in code before it leaves your computer, and a test proves it.
- **The token is never saved.** It is asked for when the checker starts (or read from the `HUBSPOT_TOKEN` environment variable), kept in memory for that run, and kept out of error messages.
- **The report names records by id only.** No contact names, emails or phone numbers are written. Segment, workflow, pipeline and property names appear as they are written in the portal.
- **Outside HubSpot, it only looks.** For the Forms and email checks it looks up your sending domain's public DNS records (SPF, DMARC, DKIM) and loads your home page once to look for the HubSpot tracking code. Nothing is sent to those servers but the lookup itself.
- **No outside packages.** Only Node.js itself.

## Run it

1. Install [Node.js](https://nodejs.org) 18 or newer.
2. In HubSpot, go to **Development > Keys > Service Keys** (or **Settings > Integrations > Service Keys**), click **Create service key**, and add only these scopes:
   - `crm.objects.contacts.read`
   - `crm.objects.companies.read`
   - `crm.objects.deals.read`
   - `crm.objects.owners.read`
   - `crm.schemas.contacts.read`
   - `crm.schemas.companies.read`
   - `crm.schemas.deals.read`
   - `crm.lists.read`
   - `automation`
   - `settings.users.read`
   - `forms`

   `automation` is the only one HubSpot offers without a read-only version. The checker never edits workflows; leave `automation` out if you want a strictly read-only key, and the three automatic workflow checks will show as Not checked.
3. Click **Create**, then copy the key (it starts with `pat-`).
4. In a terminal, in this folder, run:

```
node scripts/portal-check.mjs
```

5. Paste the key once when asked (it shows as stars) and press Enter. The report is saved in `reports/`.
6. When you're done, delete the service key in HubSpot, or keep it for the next audit.

If HubSpot rejects the key, the checker stops straight away. If a scope is missing, the checks that need it are marked **Not checked** and the rest still run. If half or more of the checks cannot run, the report gives no grade.

HubSpot stopped allowing new private apps in October 2026. A token from an existing legacy private app with the same read scopes also works.

## Options

| Option | What it does |
|---|---|
| `--sample 1000` | Records sampled per object for the Sample gates (1 to 10000) |
| `--out reports` | Folder for the report |
| `--config my-portal.json` | Change thresholds or waive Reflex gates (below) |
| `--domain yourcompany.com` | Your email sending domain and website. By default the checker uses the most common company email domain among your HubSpot users |
| `--fixture scripts/fixtures/sample-portal.json` | Run on the fake test portal, with no connection to HubSpot |

## Changing thresholds and waiving gates

Create a JSON file and pass it with `--config`:

```json
{
  "thresholds": { "maxOpenStages": 10, "staleDealDays": 90 },
  "waivers": { "D4": "Renewals has ten steps because legal and procurement review are real buyer steps." }
}
```

- Threshold names and defaults are at the top of `lib/checks.mjs`. Every changed threshold is listed in the report.
- Only Reflex gates can be waived, and only with a reason of at least 24 characters about this portal. Floor gates cannot be waived.

## What it checks

Every gate in `references/gates.md` marked **Auto** or **Sample**: properties, lifecycle, deals and pipelines, segment filters, workflows, data quality, forms and email, and users. Gates marked **Judged** are listed in the report as questions for the portal owner. Imports and migrations are checked by the migrate command, not scored here.

Known limits:

- Filter checks (S1, S2) read segments. Saved views and report filters are not available through the API and are listed for a manual check.
- Workflow errors (W1) and workflow folders (W8) are not available through the API.
- Sample gates look at the first records HubSpot returns (up to `--sample`), not a random sample. Unused properties (P4) and lifecycle coverage (L5) are counted across every record.
- HubSpot's built-in form honeypot setting and form notifications (E8) are not available through the API. If your site loads the tracking code through a tag manager, E6 asks you to confirm it.

## Files

| File | What it does |
|---|---|
| `portal-check.mjs` | The command you run |
| `lib/gates.mjs` | Reads the gates from `references/gates.md` |
| `lib/checks.mjs` | One check per automatic gate, plus fix text and default thresholds |
| `lib/audit.mjs` | Runs the checks, applies waivers, scores and ranks |
| `lib/hubspot.mjs` | The read-only HubSpot reader |
| `lib/web.mjs` | The DNS and website checks for the Forms and email gates |
| `lib/report.mjs` | Writes the HTML and JSON reports |
| `fixtures/sample-portal.json` | A fake portal with planted problems, used by the tests and the demo |
| `portal-check.test.mjs` | The tests |

## Test

```
node --test scripts/
```
