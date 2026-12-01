# Pattern 03: MQL to sales handoff with a response time target

**Use when:** marketing passes leads to sales and leaders want to know how fast they are worked and what happens to the ones that are not.

## What you need

| Item | Type | Notes |
|---|---|---|
| Written MQL definition | `references/lifecycle.md` | Agreed by marketing and sales (gate L1) |
| `became_mql_date` | Date, or the built-in "Became a Marketing Qualified Lead date" | HubSpot stamps the built-in one automatically |
| `first_sales_touch_date` | Date on contact | Stamped when the owner first logs a call, email or meeting |
| Lead status | Built-in dropdown | New, Attempting, Connected, Meeting booked, Unqualified |
| A response target | Agreed number | For example 1 business day |

## Build steps

1. **Route the MQL** (pattern 01 or 02) and set lead status to New.
2. **Stamp first touch:** workflow `Contact | Stamp first sales touch | Last contacted is known and first sales touch date is unknown` copies last contacted into `first_sales_touch_date`.
3. **Escalate misses:** workflow `Contact | Escalate untouched MQL | Lead status is New for 1 business day` notifies the owner's manager.
4. **Recycle dead leads:** when lead status becomes Unqualified, require a reason and move lifecycle to Other or keep as Lead with a nurture flag. Lifecycle never moves backward on its own (gate L3), so write the rule down before automating it.
5. **Report the gap:** a calculated property or report showing time from became MQL to first sales touch.

## Test

1. Create a test MQL, leave it untouched past the target, and confirm the manager is notified.
2. Log a call on a second test MQL and confirm the first touch date stamps.
3. Delete the test contacts.

## What goes wrong

- **Sales and marketing never agreed what an MQL is,** so sales ignores them. Fix the definition before the workflow.
- **Lead status is used as extra lifecycle stages** (gate L6).
- **Moving lifecycle backward** needs the field cleared first in HubSpot, and doing it silently breaks funnel reports. Document any recycle rule.

## Gates

L1, L3, L4, L6, Q3, W5
