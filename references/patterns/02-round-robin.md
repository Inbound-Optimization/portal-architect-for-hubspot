# Pattern 02: Round robin assignment

**Use when:** a team of reps shares incoming leads and each should get a fair share.

## What you need

| Item | Type | Notes |
|---|---|---|
| A HubSpot team, or a named list of users | Users and teams settings | Keep membership current |
| A rotation workflow | Workflow | Uses the "Rotate record to owner" action |

## Build steps

1. **Name it** `Contact | Rotate to sales team | Lifecycle becomes MQL and owner is unknown`.
2. **Enrollment trigger:** lifecycle stage is any of MQL, and contact owner is unknown.
3. **Action:** rotate record to owner, choosing the team or the named users. Turn on "only assign to users who are available" if the team uses working hours.
4. **Create a task** for the new owner: "New lead: call within 1 business day."
5. **Copy the owner** to the associated company and open deal if they have none.

## Test

1. Create 6 test contacts that meet the trigger.
2. Confirm they spread across the team.
3. Delete them.

## What goes wrong

- **Someone leaves the team** but stays in the rotation, and their leads sit untouched (gate U2).
- **Two workflows rotate the same contacts**, so leads get two owners in a row (gate W2).
- **Big accounts land at random.** Route named accounts first (pattern 01), then rotate the rest.
- **Rotation ignores who is out.** Use availability or remove people while they are away.

## Gates

W2, W3, W4, W5, U2, U3, Q3
