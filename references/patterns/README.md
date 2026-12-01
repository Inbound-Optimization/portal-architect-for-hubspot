# Build patterns

Reusable builds that sit on top of any blueprint. Every pattern has the same sections:

- **Use when / Do not use when**
- **What you need:** properties, pipelines, users and decisions to have in place first
- **Build steps:** in order, with workflow names that follow `../naming.md`
- **Test:** how to prove it works with test records, then remove them
- **What goes wrong:** the mistakes seen most often
- **Gates:** the gates from `../gates.md` the pattern must pass

| # | Pattern | File |
|---|---|---|
| 01 | Lead routing by territory or product | `01-lead-routing.md` |
| 02 | Round robin assignment | `02-round-robin.md` |
| 03 | MQL to sales handoff with a response time target | `03-mql-handoff-sla.md` |
| 04 | Renewal pipeline | `04-renewal-pipeline.md` |
| 05 | Customer onboarding pipeline | `05-onboarding-pipeline.md` |
| 06 | Partner and referral tracking | `06-partner-referral-tracking.md` |
| 07 | Quote to close | `07-quote-to-close.md` |
| 08 | Multiple brands in one portal | `08-multiple-brands.md` |

Some steps depend on the HubSpot subscription (quote approvals, e-signature, custom association labels, the brands feature). Each pattern says so where it matters and gives a fallback.
