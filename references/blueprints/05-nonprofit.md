# Blueprint 05: Nonprofit

**Fits:** nonprofits that raise money from individuals, foundations and corporate sponsors, run programs or events, and communicate with donors, volunteers and members.

**Does not fit:** organizations whose donor records must live in a dedicated fundraising database. In that case HubSpot handles marketing and the database stays the record of gifts; sync summary fields only.

## Ask first

1. Which system is the record of gifts today, and will it stay?
2. Which matters most: individual giving, major gifts, grants, sponsorships or events?
3. Do you track volunteers and program participants in HubSpot?
4. Who works major gifts and grants: a development director, the executive director, the board?
5. What does the board ask to see each quarter?

## Lifecycle

Lifecycle stage is built for buyers, so most nonprofits use it lightly and track relationships with a `constituent_type` property instead.

| Stage | Entry rule |
|---|---|
| Subscriber | Signed up for the newsletter |
| Lead | Attended an event, volunteered, or engaged without giving |
| Opportunity | A gift, grant or sponsorship deal exists |
| Customer | Gave at least once (rename the label to "Donor" if the portal allows) |

Gate L2 applies through the gift pipelines below.

## Pipelines

### Major gifts

| Stage | Probability | Exit criterion |
|---|---|---|
| Identified | 10% | Prospect has capacity and a connection to the mission |
| Cultivating | 25% | Met with staff or a board member, or toured a program |
| Ask planned | 40% | Agreed to a meeting where the ask will be made |
| Ask made | 60% | Heard the specific ask and amount |
| Verbal commitment | 85% | Said yes, pledge form pending |
| Gift received | 100% | Gift or signed pledge received |
| Declined | 0% | Said no or deferred past 12 months |

### Grants

| Stage | Probability | Exit criterion |
|---|---|---|
| Researching | 10% | Funder fits the program and the deadline is known |
| Letter of inquiry sent | 25% | Funder received the letter of inquiry |
| Invited to apply | 40% | Funder invited a full proposal |
| Application submitted | 50% | Funder received the full application |
| Awarded | 100% | Award letter received |
| Declined | 0% | Funder declined |

### Sponsorships

Use the major gifts stages for corporate sponsorships, with `gift_type` set to Sponsorship.

## Properties

| Object | Label | Internal name | Type | Notes |
|---|---|---|---|---|
| Contact | Constituent type | `constituent_type` | Multiple checkboxes | Donor, Volunteer, Board, Program participant, Partner, Staff |
| Contact | First gift date | `first_gift_date` | Date | From the gift record system or workflow |
| Contact | Last gift date | `last_gift_date` | Date | |
| Contact | Total giving, lifetime | `total_giving_lifetime` | Number | |
| Deal | Gift type | `gift_type` | Dropdown | Major gift, Grant, Sponsorship, Pledge, Planned gift |
| Deal | Fund or program | `fund_program` | Dropdown | Restricted funds need their own value |
| Deal | Grant deadline | `grant_deadline` | Date | |
| Deal | Grant report due date | `grant_report_due_date` | Date | Drives the reporting reminder |

## Segments

- `Lapsed donors | Gave 13 to 24 months ago, nothing since` (active)
- `Monthly donors | Constituent type Donor with an active recurring gift` (active)
- `Volunteers not yet donors | Constituent type Volunteer, no gift` (active)
- `Board members | Constituent type Board` (active)

## Workflows

- `Contact | Thank-you task | Gift received over the major gift threshold`
- `Deal | Grant report reminder | 30 days before grant report due date`
- `Contact | Lapsed donor re-engagement | Joins Lapsed donors`
- `Contact | Set lifecycle to Customer | First gift date is known`

## Reports

1. Raised to date vs goal, by fund and by gift type, this fiscal year
2. Major gift pipeline by stage, weighted
3. Grant calendar: deadlines and report due dates, next 90 days
4. Donor retention: donors last year who gave again this year
5. Volunteers who became donors

## Gates to watch

- **P2:** gift fields often get duplicated by different tools. Pick one source.
- **W2:** if a fundraising database syncs gifts, no workflow should write gift totals.
- **D7:** require a decline reason; it guides the next ask.
