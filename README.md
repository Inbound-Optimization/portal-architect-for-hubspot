# Portal Architect for HubSpot

![Portal Architect for HubSpot: 62 rules, 8 industry blueprints, 8 build patterns and a graded audit report](assets/social-preview.png)

A free Claude skill that designs, audits and plans migrations for HubSpot portals the way an experienced implementation consultant would.

- **design**: describe your business and get a full portal build plan: lifecycle stages, properties, pipelines, segments, workflows and reports.
- **audit**: get a graded report of what is broken in your portal and what to fix first.
- **migrate**: plan a clean move into HubSpot from another CRM or from spreadsheets.

It runs on 62 rules across properties, lifecycle, pipelines, segments, workflows, data quality, forms and email, reports, users and migrations: the mistakes that quietly break HubSpot portals. The portal checker tests 42 of them automatically, including email authentication (SPF, DKIM, DMARC), form spam protection and the tracking code on your website, and turns the rest into questions for the portal owner. Add a library of 8 industry blueprints and 8 build patterns, and you never start from a blank portal.

Not affiliated with or endorsed by HubSpot. HubSpot is a trademark of HubSpot, Inc.

## Get it

1. Click the green **Code** button at the top of this page.
2. Click **Download ZIP**.
3. Unzip it and rename the folder to `portal-architect`.

## Use it with Claude

**Claude Code:** copy the `portal-architect` folder into your skills folder:

- Windows: `C:\Users\<you>\.claude\skills\`
- Mac: `~/.claude/skills/`

**Claude desktop or web app:** zip the `portal-architect` folder and upload it as a custom skill in the app's settings.

Then ask Claude something like:

- "Use Portal Architect to design a portal for a 12-person IT services company."
- "Use Portal Architect to audit my portal."
- "Use Portal Architect to plan our move from Salesforce."

## Audit your portal: two ways

**The easy way: HubSpot connected to Claude.** If you've connected HubSpot to Claude, just ask: "Use Portal Architect to audit my portal." Claude reads your portal through that connection, grades it and lists the fixes. There's nothing to set up. It only reads and never changes anything.

**The full report: the portal checker.** For the most complete audit, run the checker below. It needs a free HubSpot Service Key (about 3 minutes to set up) and writes a graded report you can share.

Want to see a report first? Open `examples/portal-audit-2026-12-01.html`, an audit of a fake portal with problems planted on purpose.

## Run the portal checker

The checker reads your portal and writes a graded report. It never changes anything.

1. Install [Node.js](https://nodejs.org) (version 18 or newer).
2. In HubSpot, create a **Service Key** with the read scopes listed in `scripts/README.md`, and copy it.
3. Open a terminal in this folder and run:

```
node scripts/portal-check.mjs
```

4. Paste the key when asked. Open the report it creates.

Everything runs on your own computer. The key is used for that one run and never saved, and the report stays on your computer. Records are named by id only; segment, workflow, pipeline and property names appear as they are written in your portal. Full details and options: `scripts/README.md`.

## What's inside

| Folder | What it holds |
|---|---|
| `SKILL.md` | The rules and the three commands |
| `references/` | All 62 rules, filter rules, naming conventions, lifecycle definitions, audit scoring |
| `references/blueprints/` | 8 industry starting points |
| `references/patterns/` | 8 reusable builds like lead routing and renewals |
| `scripts/` | The read-only portal checker and its tests |
| `examples/` | A sample report from a fake portal |
| `assets/` | Images used by this page |

## Use at your own risk

- This is free software, provided as is, with no warranty (see LICENSE).
- The checker only reads your portal, but you are responsible for the key you create and for any change you make based on a report. Test changes in a sandbox or on a few records first.
- The blueprints and reports are general guidance, not legal, privacy or compliance advice. Check with your own advisers, especially for health, financial or personal data.
- There is no promised support. Questions and suggestions are welcome as GitHub issues and may or may not get a reply.

## Want help fixing what it finds?

Built by Inbound Optimization. If the audit turns up more than you want to fix yourself, book time with us: [calendly.com/rileypopovich](https://calendly.com/rileypopovich)

## License

MIT. Free to use, change and share.
