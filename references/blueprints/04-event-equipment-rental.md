# Blueprint 04: Event and equipment rental

**Fits:** businesses that rent items for a date range: event rentals (tents, tables, linens, staging), equipment rental, and AV and staging rental. Many quotes, short sales cycles, strong seasonality, and repeat customers such as planners and venues.

**Does not fit:** long-term equipment leasing with financing contracts.

## Ask first

1. Which rental or booking system holds inventory and orders, and does it sync to HubSpot?
2. Who are the repeat buyers: planners, venues, corporate clients, consumers?
3. Do quotes come from the booking system or from HubSpot?
4. Is a deposit required to confirm a booking?
5. How far ahead do most events book?

## Lifecycle

| Stage | Entry rule |
|---|---|
| Lead | Requested a quote or submitted an inquiry |
| Sales qualified lead | Staff confirmed the date, location and rough order |
| Opportunity | A deal was created |
| Customer | A deal reached Booked (closed won) |
| Evangelist | A planner or venue who refers repeat business |

Planners and venues are tracked with `account_type`, not with lifecycle stages.

## Pipeline: Bookings

| Stage | Probability | Exit criterion |
|---|---|---|
| Inquiry received | 10% | Sent the date, location and what they need |
| Quote sent | 30% | Received the quote |
| Quote revised | 50% | Asked for changes, showing intent |
| Order signed | 75% | Signed the order, deposit not yet paid |
| Booked (closed won) | 100% | Paid the deposit |
| Closed lost | 0% | Booked elsewhere, cancelled or no response by the event date |

Close date is the date the deposit is paid. Event date is its own property, so revenue can be reported both by booking month and by event month. Cancellations after booking are moved to closed lost with the reason "Event cancelled."

## Properties

| Object | Label | Internal name | Type | Notes |
|---|---|---|---|---|
| Deal | Event date | `event_date` | Date | Required from Quote sent |
| Deal | Event type | `event_type` | Dropdown | Wedding, Corporate, Festival, Private, Nonprofit, Other |
| Deal | Venue | Association to company | | Associate the venue company, do not type it in a text field |
| Deal | Guest count | `guest_count` | Number | |
| Deal | Order number | `order_number` | Single-line text | From the booking system |
| Deal | Closed lost reason | `closed_lost_reason` | Dropdown | Price, Availability, Booked elsewhere, Event cancelled, No response |
| Company | Account type | `account_type` | Dropdown | Planner, Venue, Corporate, Consumer, Nonprofit |

## Segments

- `Planners and venues | Companies with account type Planner or Venue` (active)
- `Past customers, last season | Contacts with a closed won deal 9 to 15 months ago` (active), for rebooking
- `Quotes awaiting reply | Contacts on deals in Quote sent for over 3 days` (active)

## Workflows

- `Deal | Task: quote follow-up | 3 days in Quote sent`
- `Deal | Close lost no response | Event date passed and the deal is not Booked`
- `Contact | Rebooking reminder | 10 months after event date`
- `Company | Notify owner of new booking from planner | Deal created with a planner company`

## Reports

1. Bookings and revenue by event month, next 6 months
2. Quote to booking conversion, by event type
3. Revenue by planner and venue, last 12 months
4. Average time from inquiry to quote sent
5. Closed lost reasons in peak season

## Gates to watch

- **D3:** open deals past their close date distort the forecast. The workflow above closes quotes whose event date has passed.
- **D2:** amount (the quoted order total) and event date are required once a quote is sent. Update the amount when the quote is revised.
- **P5:** event date must be a date field, never text.
