# Blueprint 06: Healthcare practice

**Fits:** private practices and clinics that market to new patients and referral sources: dental, physical therapy, med spa, chiropractic, specialty clinics. HubSpot handles inquiries, marketing and referral relationships.

**Does not fit:** anything that needs HubSpot to hold clinical records. The practice management or EHR system stays the record of care.

**Before anything else:** do not store protected health information (diagnoses, treatments, appointment reasons) in HubSpot unless your HubSpot subscription and a signed agreement with HubSpot cover it, and your compliance lead has approved it. This blueprint is built to work without any clinical data.

## Ask first

1. Which practice management or EHR system do you use, and what may sync (if anything)?
2. Has your compliance lead approved what HubSpot can store?
3. Where do new patients come from: search, referrals from other providers, insurance directories, ads?
4. Do you track referral sources (doctors, clinics) as relationships?
5. How does a new patient book: phone, online booking, or a form?

## Lifecycle

| Stage | Entry rule |
|---|---|
| Subscriber | Signed up for the newsletter |
| Lead | Submitted an inquiry or called |
| Sales qualified lead | Staff confirmed the inquiry is a fit for the practice |
| Opportunity | A new patient inquiry deal was created |
| Customer | First visit completed, the deal is closed won (rename the label to "Patient" if the portal allows) |

## Pipeline: New patient inquiries

| Stage | Probability | Exit criterion |
|---|---|---|
| Inquiry received | 20% | Submitted a form, called or messaged |
| Contacted | 40% | Spoke with staff |
| Consultation booked | 70% | Booked a consultation or first visit |
| First visit completed (closed won) | 100% | Attended the first visit |
| Not booked (closed lost) | 0% | Did not book within 30 days, or was not a fit |

No treatment or reason for visit is stored on the deal.

## Properties

| Object | Label | Internal name | Type | Notes |
|---|---|---|---|---|
| Contact | Inquiry source | `inquiry_source` | Dropdown | Search, Provider referral, Insurance directory, Ads, Social, Walk-in, Other |
| Contact | Preferred location | `preferred_location` | Dropdown | For multi-location practices |
| Contact | Referring provider | Association to contact | | Associate the provider contact, do not type it |
| Contact | Contact type | `contact_type` | Dropdown | Patient inquiry, Referring provider, Partner, Vendor |
| Deal | Not booked reason | `not_booked_reason` | Dropdown | Cost, Insurance, Timing, Chose another provider, No response, Not a fit |

## Segments

- `Referring providers | Contact type Referring provider` (active)
- `Inquiries not contacted | Deals in Inquiry received for over 1 business day` (active)
- `Not booked, last 90 days | For a check-in campaign` (active)

## Workflows

- `Deal | Create inquiry deal | Inquiry form submitted`
- `Deal | Task: call new inquiry | Deal enters Inquiry received`
- `Deal | Close not booked | 30 days in Contacted or Inquiry received`
- `Contact | Thank referring provider | Associated deal closed won`

## Reports

1. New patient inquiries by source and location, by month
2. Inquiry to first visit conversion, by source
3. Speed to first contact
4. First visits by referring provider, last 12 months
5. Not booked reasons

## Gates to watch

- **Q2:** families share email addresses. Decide early how to handle them.
- **W3:** never let a workflow overwrite contact details staff confirmed by phone.
- Any field that could hold clinical information is a Floor issue for this blueprint. Remove it.
