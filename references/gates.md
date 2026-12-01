# Gates

The full list of what Portal Architect checks. The 15 rules in `SKILL.md` are the short version; this file is the long one. The **audit** command walks every gate, the **design** and **migrate** commands check their plan against every gate before handing it back, and `scripts/portal-check.mjs` tests every gate marked **Auto** or **Sample**.

Thresholds (90 days, 8 stages and so on) are defaults. A portal owner can change them in the checker's config file (`scripts/README.md`), and the report says when a default was changed.

## 1. Tiers

Every gate has a tier, which says how much it matters:

- **Floor.** Breaks reporting, automation or trust in the data. Must be fixed. Never waived.
- **Reflex.** A shortcut people take that usually causes trouble later. It can be waived with a written reason about this portal (for example "10 deal stages because legal review is a real buyer step"). A waiver without a real reason does not count.
- **Finish.** Polish. Reported so the owner knows, never counted against the grade.

## 2. Check type

- **Auto.** The checker tests it through the HubSpot API.
- **Sample.** The checker tests it on a sample of records (up to 1,000 per object) and says it was a sample.
- **Judged.** The API cannot see it, or it needs a human answer. The audit asks the owner or reviews screenshots and exports.

## 3. Grades in a report

- `FAIL`: a Floor gate is broken.
- `FIX`: a Reflex gate is broken and has no waiver.
- `WAIVED`: a Reflex gate is broken on purpose, with the reason shown.
- `NOTE`: a Finish finding.
- `ASK`: a Judged gate the owner still needs to answer.

`FAIL` and `FIX` are counted separately, so "0 FAIL" always means the Floor holds.

## 4. The gates

### Properties

| # | Tier | Check | Gate | Why it matters |
|---|---|---|---|---|
| P1 | Floor | Auto | Every custom property has a description. | The next admin cannot tell what a field means or whether it is safe to change. |
| P2 | Floor | Auto | No two custom properties on the same object have labels that match after removing spaces, numbers and words like "new", "old" or "copy". | Duplicate fields split the data, and reports quietly count only half of it. |
| P3 | Reflex | Auto | Custom property internal names are lowercase with underscores and follow one convention (`references/naming.md`). | Mixed conventions make workflows, imports and integrations error-prone. |
| P4 | Reflex | Sample | A custom property with no value on any record, and created more than 90 days ago, is reviewed for removal. | Unused fields clutter forms, records and import mapping. |
| P5 | Reflex | Auto | Fields holding dates, numbers or yes/no answers use the date, number or checkbox field type, not text. | Text fields cannot be filtered by range, summed or reported on properly. |
| P6 | Reflex | Sample | In a dropdown, "Other" is not the most used option. | The options do not match reality, so the field tells you nothing. |
| P7 | Reflex | Auto | A dropdown has no more than 30 options, unless it is a reference list such as countries or products. | Long lists get picked at random. |
| P8 | Finish | Auto | Custom properties sit in a group named for their business area, not in the default "information" group. | Records are easier to read and admins can find fields. |
| P9 | Finish | Auto | Dropdown option internal values are stable codes, not sentences. | Renaming a label later will not break workflows and imports. |

### Lifecycle stage and lead status

| # | Tier | Check | Gate | Why it matters |
|---|---|---|---|---|
| L1 | Floor | Judged | Every lifecycle stage in use has a written definition and entry rule (`references/lifecycle.md`). | Without definitions, funnel reports measure opinions. |
| L2 | Floor | Sample | No contact or company is a Customer without at least one closed won deal, unless the portal does not use deals for that business. | Customer counts and revenue reports disagree. |
| L3 | Floor | Judged | Lifecycle stage is set by automation or a documented rule, not by hand at random. | Hand-set stages make conversion rates meaningless. |
| L4 | Reflex | Sample | Records do not sit in Lead, MQL or SQL for more than 180 days with no activity. | Stale stages inflate the pipeline and hide lost leads. |
| L5 | Reflex | Sample | More than 20 percent of contacts have a lifecycle stage. | A mostly blank lifecycle field means the funnel cannot be reported. |
| L6 | Reflex | Judged | Lead status values describe sales work (New, Attempting, Connected, Unqualified) and are used alongside lifecycle stage, not instead of it. | Mixing the two hides where people are in the process. |

### Deals and pipelines

| # | Tier | Check | Gate | Why it matters |
|---|---|---|---|---|
| D1 | Floor | Auto | Deal stage probabilities go up from stage to stage, closed won is 100 and closed lost is 0. | The weighted forecast is wrong. |
| D2 | Floor | Sample | Open deals have an amount and a close date. | Forecast and pipeline reports leave them out or show zero. |
| D3 | Reflex | Sample | No more than 10 percent of open deals have a close date in the past. | The forecast includes deals that are really lost or stalled. |
| D4 | Reflex | Auto | A pipeline has no more than 8 open stages. | Reps skip stages and stage reports stop meaning anything. |
| D5 | Reflex | Judged | Every stage is a step the buyer took, with a written exit criterion. | Task-based stages ("Send proposal") track rep activity, not deal progress. |
| D6 | Reflex | Sample | Open deals have had activity or a stage change in the last 60 days. | Stalled deals sit in the forecast. |
| D7 | Reflex | Auto | Each pipeline has at least one closed won and one closed lost stage, and closed lost has a required reason. | Win rate and loss reasons cannot be reported. |
| D8 | Finish | Auto | Unused pipelines (no deals created in 180 days) are archived or explained. | Reps pick the wrong pipeline. |

### Segments and filters

| # | Tier | Check | Gate | Why it matters |
|---|---|---|---|---|
| S1 | Floor | Auto | No filter uses "is equal to" on a dropdown, radio, checkbox, owner, team, lifecycle stage, lead status, pipeline, deal stage or segment membership (`references/filters.md`). | HubSpot rejects the filter or it silently matches nothing. |
| S2 | Floor | Auto | No segment, view or report filters on a property that has been deleted. | The filter fails or returns the wrong records. |
| S3 | Reflex | Auto | Active segments with zero members are reviewed. | Usually a broken filter, or a leftover that confuses people. |
| S4 | Reflex | Auto | Segment names say their purpose and who is in them (`references/naming.md`). | Nobody can tell which "Newsletter list v2" is the real one. |
| S5 | Finish | Judged | Segments not used by any workflow, email, ad audience or report in 180 days are archived. | Clutter, and they slow down the segments tool. |

### Workflows

| # | Tier | Check | Gate | Why it matters |
|---|---|---|---|---|
| W1 | Floor | Judged | No workflow has unresolved errors or failed actions in the last 30 days. | Automation is silently not happening. |
| W2 | Floor | Judged | No two active workflows set the same property on the same records in conflicting ways. | Values flip back and forth and nobody knows why. |
| W3 | Floor | Judged | No workflow overwrites a value a person entered unless the rule is written down and agreed. | Users stop trusting the CRM. |
| W4 | Reflex | Auto | Every workflow name follows the convention and says what it does. | "Copy of Workflow 12" cannot be maintained. |
| W5 | Reflex | Judged | Every active workflow has a description of its trigger and purpose. | The next admin is afraid to touch it. |
| W6 | Reflex | Auto | Re-enrollment is only turned on with a reason recorded in the description. | Records loop through emails or assignments again. |
| W7 | Reflex | Auto | Workflows that have been off for more than 90 days are archived or explained. | Off workflows get turned back on by mistake. |
| W8 | Finish | Judged | Workflows are in folders by business area. | Easier to find and audit. |

### Data quality

| # | Tier | Check | Gate | Why it matters |
|---|---|---|---|---|
| Q1 | Floor | Sample | Companies do not share the same domain. | Duplicate companies split contacts, deals and history. |
| Q2 | Floor | Sample | Contacts do not share the same email. | Usually from imports or integrations writing around dedupe. |
| Q3 | Reflex | Sample | Contacts with a lifecycle stage of SQL or later have an owner. | Leads nobody owns do not get worked. |
| Q4 | Reflex | Sample | Companies have a domain. | Contacts cannot auto-associate and duplicates multiply. |
| Q5 | Reflex | Sample | Contacts are associated to a company when their email domain matches one. | Account views and company reports are incomplete. |
| Q6 | Finish | Sample | Names are not all caps or all lowercase, and phone numbers use one format. | Personalization looks broken and calling tools fail. |

### Forms and email

| # | Tier | Check | Gate | Why it matters |
|---|---|---|---|---|
| E1 | Floor | Auto | The email sending domain has a DMARC record. | Gmail and Yahoo require DMARC from bulk senders. Without it, marketing email lands in spam or bounces. |
| E2 | Floor | Auto | The email sending domain has an SPF record. | Receiving servers use SPF to decide whether to trust mail from the domain. |
| E3 | Reflex | Auto | HubSpot's DKIM records are set up on the sending domain. | Without them, HubSpot signs email with a shared domain and deliverability suffers. |
| E4 | Reflex | Auto | Every live form has CAPTCHA turned on, or a hidden honeypot field. | Bot submissions fill the CRM with junk contacts and trigger workflows. |
| E5 | Reflex | Auto | Forms that collect contact details show a consent or privacy notice. | Privacy laws in many places require it, and it records why you may email someone. Which rules apply depends on where your contacts are. |
| E6 | Reflex | Auto | The HubSpot tracking code is on the main website. | Without it, page views, original source and lead scoring are blank. |
| E7 | Finish | Auto | Form names say what the form is and where it lives. | "Copy of Form 3" cannot be found or reported on. |
| E8 | Reflex | Judged | Every form sends a notification or creates a task, so submissions reach a person. | Leads wait for days in a form nobody watches. |

### Reports and dashboards

| # | Tier | Check | Gate | Why it matters |
|---|---|---|---|---|
| R1 | Floor | Judged | The leadership dashboard answers the questions leadership asks every week, and each report says which question it answers. | Dashboards nobody reads do not change decisions. |
| R2 | Reflex | Judged | Reports that answer the same question with different numbers are reconciled or removed. | People argue about whose number is right. |
| R3 | Finish | Judged | Dashboards no one has opened in 90 days are archived. | Clutter. |

### Users and access

| # | Tier | Check | Gate | Why it matters |
|---|---|---|---|---|
| U1 | Floor | Auto | No more than 2 or 3 super admins, and each one is a named person, not a shared login. | Too many people can change or delete anything. |
| U2 | Floor | Auto | Deactivated users do not still own open deals or active contacts. | Work owned by someone who left never gets done. |
| U3 | Reflex | Auto | Users are on teams when the portal reports or routes by team. | Team reports and round robin miss people. |
| U4 | Finish | Judged | Permission sets or roles are used instead of setting each user by hand. | Access drifts as people join. |

### Imports and migrations

| # | Tier | Check | Gate | Why it matters |
|---|---|---|---|---|
| M1 | Floor | Judged | Every source field is mapped to a HubSpot property or marked "not migrating" with a reason. | Data disappears and nobody notices until someone asks for it. |
| M2 | Floor | Judged | A test import of 10 to 50 records is checked against the source and signed off before the full import. | Mistakes repeat across thousands of records. |
| M3 | Floor | Judged | Activity imports are tested on a small batch first. Imported activities cannot be bulk deleted without deleting their parent records. | A bad activity import may force deleting the records themselves. |
| M4 | Reflex | Judged | Import files keep the source system's record ID in a property. | Fixes and re-imports cannot match records back to the source. |
| M5 | Reflex | Judged | Picklist values in the source are mapped to existing HubSpot option values before import. | The import creates junk values or fails rows. |

## 5. Count

| Area | Floor | Reflex | Finish | Total |
|---|---|---|---|---|
| Properties | 2 | 5 | 2 | 9 |
| Lifecycle | 3 | 3 | 0 | 6 |
| Deals and pipelines | 2 | 5 | 1 | 8 |
| Segments and filters | 2 | 2 | 1 | 5 |
| Workflows | 3 | 4 | 1 | 8 |
| Data quality | 2 | 3 | 1 | 6 |
| Forms and email | 2 | 5 | 1 | 8 |
| Reports | 1 | 1 | 1 | 3 |
| Users and access | 2 | 1 | 1 | 4 |
| Imports and migrations | 3 | 2 | 0 | 5 |
| **Total** | **22** | **31** | **9** | **62** |

## 6. Retired numbers

When a gate is removed, its number is never reused, so older audit reports still read correctly.
