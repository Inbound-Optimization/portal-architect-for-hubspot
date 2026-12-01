# Blueprint 03: Distributor and manufacturer

**Fits:** companies that make or resell physical products to other businesses through quotes, repeat orders and dealer or rep networks. The ERP holds orders and inventory; HubSpot holds relationships, quotes and opportunities.

**Does not fit:** ecommerce stores selling mostly to consumers.

## Ask first

1. Which ERP holds orders, and will order history sync to HubSpot?
2. Do you sell direct, through dealers or reps, or both?
3. Are deals one-off projects, repeat orders, or both?
4. Who quotes: inside sales, outside reps, or the ERP?
5. Do you need to see sales by territory, product line or both?

## Lifecycle

| Stage | Entry rule |
|---|---|
| Lead | Submitted a quote request, contact form or trade show scan |
| Marketing qualified lead | Fits the target industry and size, or asked for a quote |
| Sales qualified lead | A rep confirmed a real need and a buying contact |
| Opportunity | A deal was created |
| Customer | A deal closed won or an order exists in the ERP |

Dealers and reps are tracked with a company property (`account_type`), not a lifecycle stage.

## Pipelines

### Projects and new accounts

| Stage | Probability | Exit criterion |
|---|---|---|
| Requirement received | 10% | Sent specs, drawings or a request for quote |
| Quote sent | 30% | Received the quote |
| Sample or trial | 50% | Accepted a sample, trial or site visit |
| Quote accepted | 80% | Accepted the quote, purchase order pending |
| Closed won | 100% | Purchase order received |
| Closed lost | 0% | Chose another supplier or the project was cancelled |

### Repeat orders (optional)

If the ERP does not sync orders, use a short pipeline (Order expected, Order placed, Lost) for large planned reorders only. Do not log every routine order as a deal.

## Properties

| Object | Label | Internal name | Type | Notes |
|---|---|---|---|---|
| Company | Account type | `account_type` | Dropdown | End customer, Dealer, Distributor, Rep firm, Supplier |
| Company | ERP customer number | `erp_customer_number` | Single-line text | The match key for the ERP sync |
| Company | Territory | `territory` | Dropdown | Drives routing |
| Company | Last order date | `last_order_date` | Date | From the ERP |
| Company | Revenue last 12 months | `revenue_last_12_months` | Number | From the ERP |
| Deal | Product line | `product_line` | Dropdown | |
| Deal | Quote number | `quote_number` | Single-line text | When quotes come from the ERP |
| Deal | Closed lost reason | `closed_lost_reason` | Dropdown | Price, Lead time, Spec not met, Chose competitor, Project cancelled |

## Segments

- `Dormant customers | Customers with no order in 12 months` (active)
- `Dealers by territory | Companies with account type Dealer` (active)
- `Open quotes over 30 days | Contacts on deals in Quote sent for over 30 days` (active)

## Workflows

- `Company | Route to territory owner | Territory is set` (see pattern 01 Lead routing)
- `Deal | Task: follow up on quote | 7 days in Quote sent`
- `Company | Task: reorder check-in | Last order date is more than 90 days ago`
- `Company | Set lifecycle to Customer | ERP customer number is known`

## Reports

1. Quotes sent vs won, by product line and territory
2. Average days from quote sent to purchase order
3. Revenue last 12 months by territory, from the ERP
4. Dormant customers by territory and owner
5. Closed lost reasons, last 12 months

## Gates to watch

- **Q1:** ERP syncs create duplicate companies when the match key is missing. Map on ERP customer number.
- **W2:** let the ERP own order fields. No workflow should write them.
- **D4:** do not add a stage for every internal approval step.
