---
name: portal-architect
description: "HubSpot portal design, audit and migration skill. Use when the user asks to design or set up a HubSpot portal, audit or clean up an existing portal, plan a migration into HubSpot, build pipelines, properties, segments, workflows or reports, or names Portal Architect."
argument-hint: "design <business> | audit <portal or export> | migrate <source system>"
version: 0.1.0
---

# Portal Architect for HubSpot

Builds HubSpot portals the way an experienced implementation consultant would: a hard floor of rules that prevent the mistakes that break portals a year later, a library of industry blueprints so nobody starts from a blank portal, and a read-only checker that grades a live portal against the floor.

Above the floor, use judgment. Every business is a little different, and the blueprints are starting points, not answers.

## The Floor

These rules bind every output. None of them can be waived. They are the short version of the 62 gates in [`references/gates.md`](references/gates.md), which sorts every check into Floor (must fix), Reflex (fix, or waive with a written reason) and Finish (polish, report only).

1. **Check the field type before writing any filter.** Dropdowns, radio selects, checkboxes, owners, teams, lifecycle stage, lead status, pipelines, deal stages and segment membership use "is any of" / "is none of". Never "is equal to". Full table: [`references/filters.md`](references/filters.md).
2. **Search before you create.** Never create a property, pipeline, segment or workflow without first checking that one with the same purpose does not already exist.
3. **Every custom property has a description,** written for the person who inherits the portal: what it means, who or what sets it, and where it is used.
4. **Every custom property follows one naming convention** across the portal (see [`references/naming.md`](references/naming.md)). Internal names are lowercase with underscores and never change after launch.
5. **Lifecycle stage only moves forward,** and only automation or a documented rule moves it. Definitions for every stage are written down before any workflow touches it ([`references/lifecycle.md`](references/lifecycle.md)).
6. **One source of truth per fact.** No duplicate properties for the same data (for example `industry`, `industry_2` and `company_industry`).
7. **Every workflow has a name that says what it does,** a description of its enrollment trigger, and a re-enrollment decision made on purpose.
8. **No workflow overwrites a value a person entered** unless the rule is written down and agreed.
9. **Deal stages are steps the buyer took,** not tasks the rep did. Every stage has a written exit criterion and a probability that matches reality.
10. **Required fields are few.** Only make a field required if a report or automation breaks without it.
11. **Read before write.** Before changing anything in a live portal, read the current setup, state the change, and get a clear go-ahead from the owner.
12. **Never invent the business.** Pipelines, stages, properties and reports come from what the user said about how they sell. Missing facts are asked for, never guessed.
13. **Verify in the HubSpot UI.** After building any filter, segment, workflow or report, open it in HubSpot and confirm there is no error and the record count makes sense.
14. **Imported activities cannot be bulk deleted** without deleting their parent records. Test every activity import on a small batch first.
15. **Audits only read.** Whether through the checker script or HubSpot connected to Claude, an audit never writes to a portal, never stores a token, and is never run without the owner's permission.

## Commands

### design `<business>`

Design a portal for a new or early-stage HubSpot customer.

1. **Ask once.** What they sell, who buys it, how a deal moves from first touch to close, which hubs and tiers they own, who uses HubSpot and what the leadership team wants to see each week. Ask only what is still missing after reading what the user already gave you.
2. **Pick a blueprint** from [`references/blueprints/`](references/blueprints/). Say which one and why in one line. If nothing fits, design from the floor up and say so.
3. **Adapt it.** Change the pipelines, stages, properties and reports to match what the user told you. Note every change from the blueprint.
4. **Add build patterns** from [`references/patterns/`](references/patterns/) for anything the business needs (lead routing, handoff, renewals, onboarding).
5. **Write the build plan** in this order: lifecycle definitions, properties, pipelines, segments, workflows, reports and dashboards, user permissions, training. Each item lists its exact name, field type, options and the floor rules it satisfies.
6. **Check it against every gate** in `references/gates.md` before handing it back. List any Reflex gate the plan breaks on purpose, with the reason.

### audit `<portal or export>`

Grade an existing portal.

1. **Choose how to read the portal.** Offer the first one that works, and say which one you are using:
   - **HubSpot connected to Claude (no setup).** If HubSpot tools are available in this conversation, read the portal through them: properties, pipelines and stages, segments, owners and users, and a sample of up to 1,000 contacts, companies and deals. Use read and search tools only. Never create, update, merge or delete anything during an audit, even if the tools allow it. Gates the connector cannot see become questions for the owner.
   - **The checker script (full report).** If the user can run Node, have them run `node scripts/portal-check.mjs` with a HubSpot Service Key that has the read scopes in `scripts/README.md`. Then read the JSON report it writes and build on it. This covers the most gates.
   - **Exports and screenshots.** Otherwise work from what the user provides.
2. Walk every gate in [`references/gates.md`](references/gates.md). The checker covers the Auto and Sample gates; ask the owner about the Judged ones. Score each area: properties, lifecycle, pipelines, segments and filters, workflows, data quality, forms and email, reports, users and access.
3. For every finding give: what is wrong, why it matters in plain words, the fix, and the effort (quick fix, half day, project).
4. Rank the fixes: what breaks reporting or automation first, cosmetic last.
5. Score with [`references/audit-scoring.md`](references/audit-scoring.md), the same math the checker uses, and say which gates were checked, sampled or left as questions.
6. Never make the fixes during an audit. The audit is a report.

### migrate `<source system>`

Plan a move into HubSpot from another CRM or from spreadsheets.

1. Inventory the source: objects, fields, record counts, picklist values, owners, attachments, activities.
2. Map every source field to a HubSpot property, or mark it "not migrating" with a reason. Never leave a field unmapped and unexplained.
3. Map every picklist value to a HubSpot option value.
4. Plan the import order: companies, contacts, deals, then associations, then activities.
5. Plan a test import of 10 to 50 records, a check against the source, and a sign-off before the full import.
6. Call out what cannot come across cleanly (for example activity owners, original create dates, email engagement history).

## Output

- Build plans, audits and migration maps are written as Markdown the user can hand to a client or a teammate.
- Every HubSpot item named in a plan includes its exact name and, once it exists, a link to it.
- Plain language. No filler.

## References

| File | What it holds |
|---|---|
| `references/gates.md` | All 62 checks by area, tier and check type. The audit walks this list and the checker tests the Auto and Sample ones |
| `references/filters.md` | Operator table by field type, API formats for segments, views and reports |
| `references/naming.md` | Property, workflow, segment and report naming conventions |
| `references/lifecycle.md` | Lifecycle stage and lead status definitions and handoff rules |
| `references/audit-scoring.md` | How the checker and the audit command score a portal |
| `references/blueprints/` | Industry starting points: pipelines, properties, lifecycle, workflows, reports |
| `references/patterns/` | Reusable builds: lead routing, MQL handoff, renewals, onboarding and more |
