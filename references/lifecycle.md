# Lifecycle stages and lead status

Lifecycle stage is the one field that says where a person or company is in their relationship with the business. Funnel reports, routing and most marketing automation depend on it. Gates L1 to L6 check this file has been followed.

## The rules

1. **Every stage in use has a written definition and entry rule** before any workflow touches it (gate L1). Use the table below as the starting point and edit it with the client.
2. **Stages move forward only.** Forms, imports and most automation will not move a record backward unless the field is cleared first, though a person editing the record can. Any rule that moves records backward (for example recycling unqualified leads) is written down, agreed and automated, never done by hand (gate L3).
3. **Automation or a documented rule sets the stage,** not people choosing from the dropdown (gate L3).
4. **Customer means a closed won deal** (or an active contract synced from another system), so customer counts match revenue reports (gate L2).
5. **Lead status tracks sales work; lifecycle tracks the relationship.** Do not add lifecycle stages for sales activity (gate L6).
6. **Contacts and companies stay in step.** When a company becomes a Customer, its associated contacts do too, and the reverse when the business wants it. HubSpot can sync this automatically; check the setting.

## Starting definitions

| Stage | Definition | Typical entry rule | Set by |
|---|---|---|---|
| Subscriber | Opted in to content only | Subscribed to blog or newsletter | Form |
| Lead | Gave contact details and showed some interest | Any other form, event, import or chat | Form, import, workflow |
| Marketing qualified lead (MQL) | Fits the target profile and showed buying intent | Requested a demo, quote or call, started a trial, or passed a lead score threshold | Workflow |
| Sales qualified lead (SQL) | A seller confirmed there is a real opportunity worth pursuing | Seller sets lead status to Connected and qualifies | Workflow from lead status or a seller action |
| Opportunity | An active deal exists | A deal is created and associated | HubSpot automatic setting or workflow |
| Customer | Has bought | A deal closed won, or an active contract exists in the source system | HubSpot automatic setting or workflow |
| Evangelist | Actively promotes the business | Referred a customer, gave a case study or review | Workflow or seller action |
| Other | Not a buyer: partner, vendor, job seeker, competitor | Set when the contact type is not a buyer | Workflow from contact type |

**Stages a business may skip:** Subscriber (no content program), SQL (founder-led sales with no separate qualification step), Evangelist (no referral program). Skipped stages are written down so nobody adds them later by accident.

## Lead status

Lead status describes where a seller is with a lead. It only applies to Leads, MQLs and SQLs.

| Status | Meaning |
|---|---|
| New | Assigned, not yet contacted |
| Attempting to contact | Reaching out, no reply yet |
| Connected | Had a conversation |
| Meeting booked | A sales meeting is scheduled |
| Unqualified | Not a fit now. Requires a reason |
| Bad timing | A fit, but not now. Set a follow-up date |

## The handoff

Agree these with marketing and sales before building pattern 03:

1. **What makes an MQL,** in one sentence.
2. **Who gets it,** by routing rule (patterns 01 and 02).
3. **How fast** sales must make first contact (for example 1 business day).
4. **What happens when they do not:** escalation to a manager.
5. **What happens to Unqualified leads:** stay as Lead with a nurture flag, move to Other, or recycle to Lead after a set time. Written down either way.

## Where these definitions live

- In the description of the lifecycle stage property, short form.
- In the portal's admin notes or a shared document, full form.
- In this file, adjusted for the business, when the design command writes a build plan.
