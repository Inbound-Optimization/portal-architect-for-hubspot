# Pattern 05: Customer onboarding pipeline

**Use when:** after a sale closes, a team gets the customer live (setup, kickoff, training) and leaders want to see who is stuck and for how long.

**Do not use when:** delivery is tracked in a project management tool. Sync a status field from that tool instead of running two trackers.

## What you need

| Item | Type | Notes |
|---|---|---|
| An onboarding pipeline | Deal pipeline, or a ticket pipeline if the portal has Service Hub | Separate from sales pipelines |
| `onboarding_owner` | HubSpot user field | Often not the salesperson |
| `go_live_target_date` | Date | Agreed at kickoff |
| `go_live_date` | Date | Stamped when onboarding finishes |

## Build steps

1. **Build the pipeline** with customer milestones, not internal tasks: Kickoff held, Access and data received, Setup approved by customer, Training completed, Live (closed won), Stalled or cancelled (closed lost).
2. **Create the onboarding record automatically:** workflow `Deal | Create onboarding record | Sales deal closed won`. Copy the company, contacts, amount and products, and set the onboarding owner.
3. **Task the onboarding owner** to schedule kickoff within 5 business days.
4. **Flag stalls:** workflow notifies the onboarding owner's manager when a record sits in one stage for more than 14 days.
5. **Stamp go-live date** when the record reaches Live, and set the company's lifecycle to Customer if it is not already.

## Test

1. Close a test sales deal and confirm one onboarding record is created with the right owner and associations.
2. Move it to Live and confirm the go-live date stamps.
3. Delete the test records.

## What goes wrong

- **Stages are internal tasks** ("Build workflows") instead of milestones the customer reached (gate D5).
- **Onboarding records count in the sales forecast.** Exclude the pipeline from sales reports, or use tickets.
- **Two systems track the same project** and disagree (gate W2).

## Gates

D5, D6, W2, W4, W5, L2
