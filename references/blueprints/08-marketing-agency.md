# Blueprint 08: Marketing agency

**Fits:** agencies selling marketing, web, creative or RevOps services on retainer or by project, often with partner referrals (software vendors, other agencies) as a key source.

**Does not fit:** agencies that also need full project delivery and resourcing inside HubSpot. Keep delivery in a project management tool and sync status fields only.

## Ask first

1. Retainers, projects, or both? What share of revenue is each?
2. Which partner programs send you referrals?
3. Do you sell software licenses as well as services?
4. Which tool tracks delivery and hours?
5. Who sells: founders, account managers, or a sales team?

## Lifecycle

| Stage | Entry rule |
|---|---|
| Subscriber | Signed up for content |
| Lead | Downloaded content, attended a webinar, or was referred |
| Marketing qualified lead | Booked a call or requested a proposal |
| Sales qualified lead | A seller confirmed fit, budget and timing |
| Opportunity | A deal was created |
| Customer | A deal closed won |
| Evangelist | Referred a client, left a review or did a case study |

## Pipelines

### New business

| Stage | Probability | Exit criterion |
|---|---|---|
| Discovery held | 15% | Attended the discovery call |
| Scope agreed | 35% | Agreed on goals and scope outline |
| Proposal reviewed | 60% | Reviewed the proposal with the seller |
| Verbal yes | 85% | Said yes, agreement in signature |
| Closed won | 100% | Signed |
| Closed lost | 0% | Said no, went dark for 45 days, or chose another agency |

### Account growth

| Stage | Probability | Exit criterion |
|---|---|---|
| Idea raised | 15% | Client showed interest in added work |
| Scope agreed | 40% | Agreed on what the added work covers |
| Change order reviewed | 70% | Reviewed the change order or new statement of work |
| Closed won | 100% | Signed |
| Closed lost | 0% | Declined or deferred |

## Properties

| Object | Label | Internal name | Type | Notes |
|---|---|---|---|---|
| Deal | Engagement type | `engagement_type` | Dropdown | Retainer, Project, Change order, License |
| Deal | Monthly retainer value | `monthly_retainer_value` | Number | For retainers; amount holds the contract total |
| Deal | Service line | `service_line` | Dropdown | The agency's own services |
| Deal | Referral partner | Association to company | | Associate the partner company with a "Referred by" association label |
| Deal | Closed lost reason | `closed_lost_reason` | Dropdown | Price, Timing, Chose another agency, Brought in-house, No decision |
| Company | Account type | `account_type` | Dropdown | Client, Prospect, Referral partner, Software vendor, Vendor |
| Company | Retainer renewal date | `retainer_renewal_date` | Date | |

## Segments

- `Referral partners | Account type Referral partner or Software vendor` (active)
- `Retainers renewing in 90 days | Companies with retainer renewal date in 90 days` (active)
- `Past clients | Customers with no open deal in 12 months` (active)

## Workflows

- `Deal | Thank referral partner | Deal with a Referred by partner closed won`
- `Deal | Create retainer renewal deal | 90 days before retainer renewal date`
- `Contact | Set lifecycle to Opportunity | Associated deal created`
- `Company | Quarterly business review task | Every 90 days for active retainers`

## Reports

1. New business and account growth closed won, by quarter
2. Revenue by referral partner, last 12 months
3. Win rate by service line
4. Monthly recurring retainer value, trend
5. Retainers renewing next 90 days

## Gates to watch

- **P2:** agencies often have several "source" fields from past tools. Keep one.
- **D5:** stages track what the client did, not internal approvals.
- **U2:** account managers leave. Reassign their clients the day they go.
