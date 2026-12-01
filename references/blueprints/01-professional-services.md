# Blueprint 01: Professional services and consulting

**Fits:** firms that sell expertise by the project or on retainer: consultancies, IT services, accounting and law firms, engineering and architecture practices. Usually 5 to 200 people, a partner or founder sells, and work starts with a scoping call and a proposal.

**Does not fit:** firms selling a packaged product with a fixed price (see 02 B2B SaaS), or agencies whose work is mostly marketing services (see 08 Marketing agency).

## Ask first

1. Do you sell projects, retainers, or both?
2. Who sells: partners, a sales team, or the people who deliver the work?
3. Do proposals go out of HubSpot, or from another tool?
4. Do you track delivery (hours, milestones) in HubSpot or in another system?
5. Where do most new clients come from: referrals, partners, events, inbound?

## Lifecycle

| Stage | Entry rule |
|---|---|
| Subscriber | Signed up for content only |
| Lead | Gave contact details through a form, event or referral |
| Marketing qualified lead | Booked a call, or fits the target profile and showed buying intent |
| Sales qualified lead | A seller confirmed need, budget owner and timing on a call |
| Opportunity | A deal was created |
| Customer | A deal closed won |
| Evangelist | Gave a referral or a case study |

## Pipelines

### New business

| Stage | Probability | Exit criterion (what the buyer did) |
|---|---|---|
| Discovery booked | 10% | Agreed to a discovery call |
| Needs confirmed | 25% | Confirmed the problem, the budget owner and a target date |
| Proposal requested | 40% | Asked for a proposal or scope |
| Proposal reviewed | 60% | Reviewed the proposal with the seller |
| Verbal yes | 80% | Said yes, contract in signature |
| Closed won | 100% | Signed |
| Closed lost | 0% | Said no, went dark for 60 days, or chose another firm |

### Expansion (optional)

Use the same stages for change orders, new phases and renewals of a retainer, so new business and expansion revenue report separately.

## Properties

| Object | Label | Internal name | Type | Notes |
|---|---|---|---|---|
| Deal | Engagement type | `engagement_type` | Dropdown | Project, Retainer, Time and materials, Change order |
| Deal | Service line | `service_line` | Dropdown | The firm's own service list |
| Deal | Estimated hours | `estimated_hours` | Number | From the scope |
| Deal | Proposal requested date | `proposal_requested_date` | Date | Set by workflow when the deal enters Proposal requested |
| Deal | Closed lost reason | `closed_lost_reason` | Dropdown | Price, Timing, Chose competitor, No decision, Not a fit. Required on closed lost |
| Contact | Referral source name | `referral_source_name` | Single-line text | Who sent them, when the source is a referral |
| Company | Client tier | `client_tier` | Dropdown | Set after the first project, used for account reviews |

## Segments

- `Open opportunities | Contacts on open deals` (active)
- `Referral partners | Contacts who referred a closed won deal` (active)
- `Past clients | Customers with no open deal in 12 months` (active), for check-ins and reactivation

## Workflows

- `Deal | Stamp proposal requested date | Deal enters Proposal requested`
- `Deal | Task: follow up on proposal | 5 business days in Proposal reviewed`
- `Contact | Set lifecycle to Opportunity | Associated deal created`
- `Company | Set lifecycle to Customer | Associated deal closed won`
- `Contact | Ask for referral | 30 days after closed won, if client tier is set`

## Reports

1. New business pipeline by stage, weighted by probability
2. Win rate by service line and by source, last 12 months
3. Average days from discovery to closed won
4. Revenue closed by engagement type, by quarter
5. Closed lost reasons, last 6 months

## Gates to watch

- **D5:** "Send proposal" is a seller task. The stage is "Proposal requested," which the buyer did.
- **D6:** consulting deals stall quietly. Keep the 60-day activity check on.
- **L3:** partners often set lifecycle by hand. Automate it from deals.
