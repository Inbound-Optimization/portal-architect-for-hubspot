# Audit scoring

How the **audit** command and `scripts/portal-check.mjs` turn gate results into a score. Both use the same math, so a report written by hand and a report written by the checker agree.

## 1. What gets scored

Nine areas, each scored 0 to 100. Imports and migrations (gates M1 to M5) are checked during the **migrate** command, not scored in a portal audit.

| Area | Gates | Weight |
|---|---|---|
| Properties | P1 to P9 | 15 |
| Lifecycle | L1 to L6 | 15 |
| Deals and pipelines | D1 to D8 | 15 |
| Segments and filters | S1 to S5 | 10 |
| Workflows | W1 to W8 | 10 |
| Data quality | Q1 to Q6 | 15 |
| Forms and email | E1 to E8 | 10 |
| Reports and dashboards | R1 to R3 | 5 |
| Users and access | U1 to U4 | 5 |

Weights add to 100. A portal that does not use deals drops that area, and an area where nothing could be checked (only unanswered questions) is shown as "Not scored". The weights of the areas left are scaled up to 100.

## 2. Gate results

Each gate gets one result (see `gates.md` § 3):

| Result | Effect on the area score |
|---|---|
| Pass | No change |
| `FAIL` (Floor gate broken) | Minus 25 |
| `FIX` (Reflex gate broken, no waiver) | Minus 10 |
| `WAIVED` (Reflex gate broken, with a written reason) | No change, listed in the report |
| `NOTE` (Finish finding) | No change, listed in the report |
| `ASK` (Judged gate not yet answered) | No change, listed as an open question |
| Not applicable | No change, listed with the reason |

An area score never goes below 0.

## 3. When a Sample gate fails

Sample gates count how many records break the rule. To stop one stray record from failing a gate:

- A **Floor** Sample gate fails when **1 percent or more** of the checked records break it, or 10 records, whichever is larger.
- A **Reflex** Sample gate fails when **5 percent or more** break it.
- The report always shows the count and the percentage, even when the gate passes, so the owner sees small problems early.
- Gates with their own threshold in `gates.md` (for example D3's 10 percent) use that threshold instead.

## 4. The portal grade

1. **Portal score** = the weighted average of the area scores, rounded to a whole number.
2. **Letter grade:**

| Score | Grade | Means |
|---|---|---|
| 90 to 100 | A | Well run. Polish only |
| 80 to 89 | B | Solid, a few fixes |
| 70 to 79 | C | Working, but reports or automation are at risk |
| 60 to 69 | D | Reports cannot be fully trusted |
| Below 60 | F | Needs a cleanup project before new builds |

3. **Floor cap:** any `FAIL` caps the grade at **C**, whatever the score. A portal with a broken Floor gate is not well run, however tidy the rest is.
4. **Coverage:** the report says how many gates were checked automatically, on a sample, or still need an answer. When 20 percent or more of the automatic gates could not run (usually a missing scope), the grade says "provisional." When half or more could not run, there is **no grade at all**: the report says so and lists what could not be read. A portal is never graded on what the checker could not see.

## 5. Ranking the fixes

The report lists fixes in this order:

1. `FAIL` results that break reporting or automation
2. `FAIL` results that break data quality or access
3. `FIX` results, largest records affected first
4. `ASK` questions for the owner
5. `NOTE` findings

Each fix shows: the gate number, what is wrong in plain words, why it matters, how to fix it, and a size: **Quick** (under an hour), **Half day**, or **Project** (needs a plan).

## 6. Report header

Every report starts with:

- Portal grade and score, and whether it is provisional
- Count of `FAIL`, `FIX`, `WAIVED`, `NOTE` and `ASK` results
- The three fixes that matter most
- Date run, gates checked, any thresholds the owner changed
- A line saying the checker only read the portal and changed nothing
