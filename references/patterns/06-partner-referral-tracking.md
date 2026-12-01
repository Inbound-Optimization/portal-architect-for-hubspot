# Pattern 06: Partner and referral tracking

**Use when:** partners, referral sources or resellers send business, and the company wants to know which partners produce revenue and thank them reliably.

## What you need

| Item | Type | Notes |
|---|---|---|
| `account_type` | Dropdown on company | Includes Referral partner, Reseller, Software vendor |
| A "Referred by" association label | Deal to company association label | Check that your subscription supports custom association labels; if not, use a `referral_partner` company dropdown on the deal |
| `referral_date` | Date on deal | When the introduction happened |
| A partner owner | HubSpot user | Who manages the relationship |

## Build steps

1. **Mark partner companies** with account type, and keep them out of prospect segments.
2. **Capture the referral on the deal:** associate the partner company with the "Referred by" label when the deal is created. Do not rely on a free-text "referred by" field; a text field cannot be reported on cleanly.
3. **Set original source** on the contact to the right value; do not overwrite HubSpot's automatic source properties (gate W3).
4. **Thank the partner:** workflow `Deal | Notify partner owner | Deal with a Referred by partner closed won` creates a task to thank them.
5. **Partner scorecard:** a report of deals created and revenue won by Referred by partner, last 12 months.

## Test

1. Create a test deal with a Referred by partner, close it won, and confirm the partner owner gets the task.
2. Confirm it appears in the partner report.
3. Delete the test records.

## What goes wrong

- **Referrals typed into a text field** in a dozen spellings, so the report is useless.
- **Partners counted as prospects** and emailed sales sequences.
- **Several "source" fields** from past tools that disagree (gate P2).

## Gates

P2, P5, W3, S4, R1
