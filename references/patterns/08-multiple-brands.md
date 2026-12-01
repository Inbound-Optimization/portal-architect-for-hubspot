# Pattern 08: Multiple brands in one portal

**Use when:** one company runs two or more brands, divisions or acquired businesses from one HubSpot portal and needs to keep their marketing, pipelines and reporting apart while sharing one database.

**Do not use when:** the brands have no shared customers, staff or leadership reporting. Separate portals may be simpler.

## What you need

| Item | Type | Notes |
|---|---|---|
| `brand` | Dropdown on contact, company and deal | The one field every brand filter uses |
| One pipeline per brand, if their sales steps differ | Pipelines | Name each with the brand first |
| HubSpot's brands feature | Subscription feature | If the portal has it, use it for email, domains and assets. If not, use the `brand` field and naming alone |
| Teams per brand | Users and teams | For routing, permissions and reporting |

## Build steps

1. **Agree on the rule** for a contact who buys from two brands: usually `brand` is a multiple checkbox on contact and company, and a single dropdown on deal.
2. **Set brand at the point of entry:** each brand's forms set `brand` with a hidden field; imports must include it.
3. **Name everything with the brand first:** pipelines, segments, workflows, emails, reports (`references/naming.md`).
4. **Route by brand first,** then territory or rotation (patterns 01 and 02).
5. **Filter every brand report** on `brand` using "is any of" (gate S1).
6. **Permissions:** limit who can see each brand's deals if the business requires it.
7. **Subscription types:** give each brand its own email subscription types so unsubscribing from one brand does not unsubscribe from the other, where that is legally allowed.

## Test

1. Submit each brand's form with a test contact and confirm `brand` is set and routing is right.
2. Confirm each brand's dashboard shows only its own records.
3. Delete the test contacts.

## What goes wrong

- **Records with no brand,** so they vanish from every brand report. Keep a segment of records with `brand` unknown and review it weekly.
- **Duplicate properties per brand** (`brand_a_industry`, `brand_b_industry`) instead of one field filtered by brand (gate P2).
- **One brand's workflow emails the other brand's contacts** because the trigger forgot the brand filter.

## Gates

P2, S1, S4, W2, W4, U3, R2
