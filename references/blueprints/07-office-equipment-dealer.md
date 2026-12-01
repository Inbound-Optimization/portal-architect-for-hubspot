# Blueprint 07: Office equipment and managed print dealer

**Fits:** dealers that sell or lease copiers, printers and office technology, and sell service contracts and managed print or IT services. Lease-driven sales cycles, territory reps, and a large base of existing accounts whose leases end on a known date.

**Does not fit:** manufacturers selling only through dealers (see 03).

## Ask first

1. Which dealer management or ERP system holds equipment, leases and service contracts, and does it sync to HubSpot?
2. Do reps own territories, named accounts or both?
3. Do you sell managed IT or other services alongside equipment?
4. How far ahead of a lease end date do reps start working the renewal?
5. Do you track competitor equipment at prospect accounts?

## Lifecycle

| Stage | Entry rule |
|---|---|
| Lead | Submitted a form, was scanned at an event, or was added by a rep |
| Marketing qualified lead | Fits the territory and size, or showed buying intent |
| Sales qualified lead | A rep confirmed a need, a decision maker and a time frame |
| Opportunity | A deal was created |
| Customer | A deal closed won or the account has an active contract in the dealer system |

## Pipelines

### New equipment and services

| Stage | Probability | Exit criterion |
|---|---|---|
| Needs assessment | 10% | Agreed to an assessment or site walk |
| Proposal presented | 35% | Saw the proposal |
| Decision maker review | 55% | Proposal is with the person who signs |
| Credit approved | 80% | Lease or credit application approved |
| Closed won | 100% | Signed |
| Closed lost | 0% | Chose a competitor, kept current equipment, or went dark for 60 days |

### Lease renewals and upgrades

| Stage | Probability | Exit criterion |
|---|---|---|
| Lease ending | 50% | Created automatically 270 days before lease end |
| Review meeting held | 65% | Met to review usage and needs |
| Upgrade proposal presented | 80% | Saw the renewal or upgrade proposal |
| Renewed | 100% | Signed |
| Lost to competitor | 0% | Moved to another dealer |

## Properties

| Object | Label | Internal name | Type | Notes |
|---|---|---|---|---|
| Company | Territory | `territory` | Dropdown | Drives routing |
| Company | Dealer system account number | `dealer_account_number` | Single-line text | Match key for the sync |
| Company | Lease end date | `lease_end_date` | Date | From the dealer system; drives the renewal pipeline |
| Company | Current equipment brand | `current_equipment_brand` | Dropdown | For prospects with competitor equipment |
| Company | Monthly print volume | `monthly_print_volume` | Number | |
| Deal | Deal type | `deal_type` | Dropdown | New equipment, Upgrade, Renewal, Managed print, Managed IT, Service contract |
| Deal | Financing | `financing` | Dropdown | Lease, Purchase, Rental |
| Deal | Closed lost reason | `closed_lost_reason` | Dropdown | Price, Chose competitor, Kept current equipment, Credit declined, No decision |

## Segments

- `Leases ending next 12 months | Companies with lease end date in 12 months` (active)
- `Competitor equipment | Prospects with current equipment brand known` (active)
- `Customers without managed services | Customers with no Managed print or Managed IT deal` (active)

## Workflows

- `Deal | Create renewal deal | 270 days before lease end date`
- `Company | Route to territory rep | Territory is set` (see pattern 01)
- `Deal | Task: post-install check-in | 30 days after closed won`
- `Company | Set lifecycle to Customer | Dealer system account number is known`

## Reports

1. Lease renewals due by month and rep, next 12 months
2. Win rate on renewals vs new logos
3. Pipeline by deal type and territory
4. Competitor displacement wins, by competitor
5. Customers with equipment only vs equipment plus services

## Gates to watch

- **Q1:** dealer system syncs create duplicate companies without a match key.
- **D1:** renewal probabilities start high on purpose. Keep them separate from new business in forecasts.
- **W2:** the dealer system owns lease and contract fields.
