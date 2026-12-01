# Pattern 01: Lead routing by territory or product

**Use when:** different people own different regions, industries or product lines, and new leads must reach the right owner without someone sorting them by hand.

**Do not use when:** one person or one small team takes every lead. Use pattern 02 Round robin instead.

## What you need

| Item | Type | Notes |
|---|---|---|
| `territory` | Dropdown on contact and company | The routing key. One value per owner or team |
| `product_interest` | Dropdown on contact | Only if routing is by product |
| A routing table | Written down | Which values go to which owner. Lives in the workflow description and in the portal's admin notes |
| A fallback owner | A named person | Gets anything that cannot be routed |

## Build steps

1. **Set the routing key.** Fill `territory` from the form (a state or country field), from company data, or with a workflow that maps state or country to territory. Do not ask visitors to pick a territory.
2. **Build one routing workflow** per object, named `Contact | Route by territory | Lifecycle becomes MQL`.
3. **Enrollment trigger:** lifecycle stage is any of MQL, and contact owner is unknown.
4. **Branch on territory** with one branch per value, using "is any of" (gate S1).
5. **Each branch sets contact owner** to the named owner, or rotates among a team (pattern 02).
6. **None-met branch** sets the fallback owner and creates a task for them to fix the territory.
7. **Copy the owner to the company** if the company has no owner.
8. **Notify the owner** with the lead's name, source and a link to the record.

## Test

1. Create one test contact per territory value plus one with no territory.
2. Confirm each lands with the right owner and the fallback gets the blank one.
3. Delete the test contacts.

## What goes wrong

- **Leads that already have an owner get reassigned.** The trigger must require owner is unknown (gate W3).
- **A new territory value is added but no branch exists.** Everything goes to the fallback. Review the branches whenever the dropdown changes.
- **The owner leaves.** Update the workflow the same day (gate U2).
- **Re-enrollment on** sends a lead around again each time it re-converts. Keep it off unless there is a reason (gate W6).

## Gates

S1, W3, W4, W5, W6, U2, Q3
