# Filters

Read before building any filter in HubSpot: segments (lists), saved views, workflow enrollment triggers, workflow branches, report filters and dashboard filters.

The most common way a HubSpot filter breaks is using "is equal to" on a dropdown-style field or on segment membership. HubSpot rejects it, or worse, saves a filter that matches nothing.

## Step 1: check the field type

Look up the property definition before writing the filter. The field type decides the operator, not the label.

| HubSpot field type (UI) | API `type` / `fieldType` | Use | Never use |
|---|---|---|---|
| Dropdown select, radio select, multiple checkboxes | enumeration / select, radio, checkbox | is any of, is none of (API: `IS_ANY_OF` / `IS_NONE_OF` with a `values` array). Multiple checkboxes also allow "contains all of" | is equal to |
| Single checkbox (Yes/No) | enumeration / booleancheckbox | is any of `["true"]`. For "not checked" use is none of `["true"]` with `includeObjectsWithNoValueSet: true` | is equal to |
| Owner, team, lifecycle stage, lead status, pipeline, deal stage | enumeration | is any of / is none of | is equal to |
| HubSpot system true/false fields | bool | is equal to true / false | is any of |
| Single-line text | string / text | is equal to any of, contains any of, starts with | |
| Number | number | is equal to, greater than, less than, between | |
| Date / datetime | date, datetime | is, after, before, between, more than X days ago | |
| Any field | any | is known / is unknown | |
| Segment membership | n/a | is member of / is not member of | is equal to |

## Step 2: use the right format for where the filter lives

### Segments (Lists API) and workflow enrollment triggers

- Enumeration: `{"filterType":"PROPERTY","property":"customer_status","operation":{"operationType":"ENUMERATION","operator":"IS_ANY_OF","values":["Active"],"includeObjectsWithNoValueSet":false}}`
- Single checkbox not checked: `{"operationType":"ENUMERATION","operator":"IS_NONE_OF","values":["true"],"includeObjectsWithNoValueSet":true}`
- Known / unknown: `{"operationType":"ALL_PROPERTY","operator":"IS_KNOWN"}`
- Segment membership: `{"filterType":"IN_LIST","listId":"123","operator":"NOT_IN_LIST"}` (or `IN_LIST`)
- Associated object filters: a branch with `filterBranchType: "ASSOCIATION"`, nested inside an AND branch, with at least one filter. Association branches cannot use `NOT_IN_LIST`. To exclude, build a helper segment and filter on not being a member of it.
- The root filter branch is OR, containing AND branches.

### Saved views (CRM search filter groups)

- Segment membership: `{"property":"hs_crm_search.ilsListIds","operator":"IN","values":["123"]}`. Never `"operator":"EQ"`.
- Enumeration fields: `IN` / `NOT_IN` with `values`.
- `EQ` / `NEQ` only for exact text and number matches.

### Reports and dashboards

- Same field-type logic. Enumeration filters use is any of / is none of.

## Step 3: verify in the HubSpot UI

1. Open the segment, view, workflow or report in HubSpot and click into its filters.
2. Confirm there is no red error and the record count looks right.
3. When unsure of a format, build one condition by hand in the UI, save it, read the saved definition back through the API and copy that format.
