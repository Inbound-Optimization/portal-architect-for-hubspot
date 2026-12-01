# Blueprint 02: B2B SaaS

**Fits:** software companies selling subscriptions to businesses, with a trial, a demo or both, and a sales team that works inbound and outbound leads. Annual or monthly contracts and renewals.

**Does not fit:** pure self-serve products with no sales touch, where billing and product data live elsewhere and HubSpot only sends email.

## Ask first

1. Is the motion trial-led, demo-led, or both?
2. Do you have separate roles for SDRs, account executives and customer success?
3. Which billing system holds subscription data, and does it sync to HubSpot?
4. Is product usage data available to send to HubSpot?
5. Annual, monthly, or multi-year contracts?

## Lifecycle

| Stage | Entry rule |
|---|---|
| Subscriber | Signed up for the blog or newsletter |
| Lead | Downloaded content, attended a webinar, or was added by outbound |
| Marketing qualified lead | Started a trial, requested a demo, or hit the lead score threshold |
| Sales qualified lead | An SDR confirmed fit and booked a meeting with an account executive |
| Opportunity | A deal was created |
| Customer | A deal closed won |
| Evangelist | Left a review, joined the reference program or referred a customer |

Use lead status for SDR work: New, Attempting, Connected, Meeting booked, Unqualified.

## Pipelines

### New business

| Stage | Probability | Exit criterion |
|---|---|---|
| Meeting held | 10% | Attended the first meeting with an account executive |
| Qualified | 25% | Confirmed the problem, the decision process and the timeline |
| Demo completed | 40% | Saw a tailored demo with the decision maker present |
| Proposal reviewed | 60% | Reviewed pricing and terms |
| Security and legal | 80% | Sent the contract to legal or security review |
| Closed won | 100% | Signed |
| Closed lost | 0% | Said no, went dark for 45 days, or chose a competitor |

### Renewals

| Stage | Probability | Exit criterion |
|---|---|---|
| Renewal upcoming | 70% | Created 120 days before the contract end date |
| Renewal discussed | 80% | Customer confirmed they plan to renew |
| Renewal quote reviewed | 90% | Reviewed the renewal quote |
| Renewed | 100% | Signed |
| Churned | 0% | Gave notice or let the contract lapse |

## Properties

| Object | Label | Internal name | Type | Notes |
|---|---|---|---|---|
| Deal | Deal type | `deal_type` | Dropdown | New business, Expansion, Renewal |
| Deal | Annual contract value | `annual_contract_value` | Number | Use this, not amount, for ARR reports when contracts are multi-year |
| Deal | Contract start date | `contract_start_date` | Date | |
| Deal | Contract end date | `contract_end_date` | Date | Drives the renewal workflow |
| Deal | Competitor | `competitor` | Dropdown | Required on closed lost when the reason is "Chose competitor" |
| Deal | Closed lost reason | `closed_lost_reason` | Dropdown | Price, Missing feature, Chose competitor, No decision, Timing |
| Company | Plan | `plan` | Dropdown | From billing |
| Company | Seats | `seats` | Number | From billing |
| Contact | Trial start date | `trial_start_date` | Date | From the product |

## Segments

- `Active trials | Contacts with a trial start date in the last 30 days` (active)
- `MQLs not worked | MQLs with lead status New for over 2 business days` (active)
- `Renewals next 120 days | Companies with a contract ending in 120 days` (active)

## Workflows

- `Contact | Set MQL | Trial started or demo requested`
- `Contact | Rotate to SDR | Lifecycle becomes MQL` (see pattern 02 Round robin)
- `Deal | Create renewal deal | 120 days before contract end date`
- `Company | Set lifecycle to Customer | Associated deal closed won`
- `Deal | Alert manager | Deal over 50,000 enters Security and legal`

## Reports

1. MQL to SQL to closed won conversion, by source, by month
2. Speed to lead: time from MQL to first SDR activity
3. Pipeline created vs closed won, by quarter
4. Win rate and closed lost reasons by competitor
5. Renewals due next 120 days, and gross revenue retention

## Gates to watch

- **L6:** SDR status belongs in lead status, not in extra lifecycle stages.
- **D2:** require amount and close date from Qualified onward.
- **W2:** billing syncs and workflows often both write plan and seat fields. Pick one owner per field.
