# Naming conventions

One convention across the whole portal, written down before the first build. The aim: anyone can find a thing by searching for it, and can tell what it does from its name alone. Gates P3, S4 and W4 check these.

If the portal already has a working convention, keep it and write it down instead of switching. Consistency matters more than which convention.

## Properties

| Part | Rule | Example |
|---|---|---|
| Label | Plain words, sentence case, says what the value is | Contract end date |
| Internal name | Lowercase, underscores, no brand or client names, never changed after launch | `contract_end_date` |
| Description | What it means, who or what sets it, where it is used (gate P1) | "Date the current contract ends. Synced from billing. Drives the renewal workflow." |
| Group | A group named for the business area | Contract and billing |
| Field type | Matches the data: date, number, dropdown, checkbox (gate P5) | Date picker |

**Dropdown options:** labels in sentence case; internal values are short stable codes (`chose_competitor`, not "Chose a competitor instead") so a label can be reworded later without breaking workflows (gate P9).

**Do not:**
- Add a person's initials, a year or "new" to a name (`industry_new`, `jd_status`).
- Create a second property because the first one is messy. Clean up the first one (gate P2).
- Put the object in the name when it is already obvious (`contact_email_address` on contacts).

**When a property needs replacing,** relabel the old one with "(retired)" at the end, add the replacement's name to its description, and archive it once nothing uses it.

## Pipelines and stages

- **Pipeline:** named for what is being sold or worked: "New business," "Renewals," "Onboarding." With several brands, brand first: "Brand A | New business."
- **Stage:** named for what the buyer did or the milestone reached, in past tense where possible: "Proposal reviewed," "Deposit paid." Never a task for the rep ("Send proposal") (gate D5).

## Workflows

Format: `Object | What it does | Trigger`

- `Contact | Route by territory | Lifecycle becomes MQL`: a contact workflow that routes by territory when someone becomes an MQL
- `Deal | Create renewal deal | 120 days before contract end date`: a deal workflow that creates renewals on a schedule
- `Company | Set lifecycle to Customer | Associated deal closed won`: a company workflow that updates lifecycle

- The description holds the full trigger, the goal and the re-enrollment reason if re-enrollment is on (gates W5, W6).
- Folders by business area: Routing, Lifecycle, Sales, Renewals, Marketing nurture, Data hygiene (gate W8).
- Never "Copy of," a person's name or a date in a live workflow's name.

## Segments (lists)

Format: `Purpose | Who is in it`

- `Renewals next 120 days | Companies with contract ending in 120 days`
- `Lapsed donors | Gave 13 to 24 months ago, nothing since`

The description says whether it is active or static, what uses it, and who owns it. Static segments for one-off imports or sends get the date: `Import | Trade show leads | 2026-03`.

## Emails, forms and pages

Format: `Brand or team | Type | Topic | Version or date`

- `Marketing | Newsletter | Product update | 2026-04`
- `Sales | Form | Demo request | v2`

## Reports and dashboards

- **Report:** named for the question it answers: "Win rate by service line, last 12 months," not "Deals report 3."
- **Dashboard:** named for its audience and cadence: "Leadership weekly," "Sales team daily," "Board quarterly."

## Users, teams and owners

- Teams named for how the business routes and reports: by region, product or brand.
- No shared logins. Every user is a named person (gate U1).
