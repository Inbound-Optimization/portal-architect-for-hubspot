# Pattern 04: Renewal pipeline

**Use when:** revenue comes from contracts, subscriptions, retainers or leases with an end date, and renewals should be worked on purpose instead of noticed late.

## What you need

| Item | Type | Notes |
|---|---|---|
| `contract_end_date` | Date on company or deal | From the billing or contract system, or entered at close |
| A Renewals pipeline | Pipeline | Separate from new business so forecasts stay clean |
| `deal_type` | Dropdown on deal | New business, Expansion, Renewal |
| A lead time | Agreed number of days | Usually 90 to 270 days, longer for bigger contracts |

## Build steps

1. **Build the pipeline:** Renewal upcoming, Renewal discussed, Renewal quote reviewed, Renewed (closed won), Churned (closed lost). Probabilities start high because most renewals renew (see the B2B SaaS blueprint).
2. **Create the deal automatically:** workflow `Company | Create renewal deal | 120 days before contract end date` (use the agreed lead time in place of 120). Set deal type to Renewal, amount to the current contract value, close date to the contract end date, and owner to the account owner.
3. **Associate** the new deal with the company and its main contacts.
4. **Task the owner** to book a review meeting.
5. **On renew:** a workflow updates `contract_end_date` to the new end date, which starts the cycle again next term.
6. **On churn:** require a churn reason.

## Test

1. Set a test company's contract end date inside the lead time and confirm one renewal deal is created with the right amount and dates.
2. Mark it Renewed and confirm the end date moves forward.
3. Delete the test records.

## What goes wrong

- **Duplicate renewal deals** when the trigger re-fires. Check that no open renewal deal exists before creating one, and keep re-enrollment off unless the end date changes (gate W6).
- **Renewals mixed into the new business forecast,** inflating it. Keep a separate pipeline and filter reports by deal type.
- **End dates typed as text** cannot trigger anything (gate P5).

## Gates

D1, D2, D7, P5, W2, W6
