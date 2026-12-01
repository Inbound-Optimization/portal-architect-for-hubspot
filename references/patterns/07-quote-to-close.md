# Pattern 07: Quote to close

**Use when:** deals close on a quote built from products and prices, and the company wants consistent pricing, faster approvals and quote status in the pipeline.

## What you need

| Item | Type | Notes |
|---|---|---|
| Product library | HubSpot products | One product per thing sold, with a price and a SKU |
| Quote template | HubSpot quote template | Branded, with standard terms |
| Discount rule | Written down | Who can approve what discount |
| `quote_sent_date` | Date on deal | Stamped by workflow |

Quote features such as e-signature, payments and approvals depend on the HubSpot subscription. Check what the portal has before planning on them.

## Build steps

1. **Build the product library** before the first quote. Retire products instead of deleting them so old quotes stay intact.
2. **Line items on every deal at the quote stage,** so amount comes from the line items, not typed by hand (gate D2).
3. **Quote template** with the company's standard terms and an expiry date.
4. **Stamp quote sent date** when the deal enters the quote stage, and task the owner to follow up after 5 business days.
5. **Discount approvals:** if the portal supports quote approvals, turn them on above the agreed discount; if not, a workflow notifies the manager when the deal discount exceeds it.
6. **On signature or acceptance,** move the deal to closed won.

## Test

1. Build a test quote with two products and a discount over the limit, and confirm the approval or alert fires.
2. Accept it and confirm the deal moves stage.
3. Delete the test records.

## What goes wrong

- **Amount typed by hand** and different from the line items.
- **Product price changes do not reach quotes already built,** because line items are copies. Review open quotes after a price change.
- **Expired quotes left open** in the pipeline (gate D3).

## Gates

D2, D3, D6, W5, P1
