# Value First CRM

A mobile-first sales and community CRM for Value First Consultancy (payroll and statutory compliance, Bengaluru). It runs as a single web page hosted as a Claude artifact, with data stored in the artifact's database and shared live between team members.

## What's in this repository

| Path | What it is |
| --- | --- |
| `crm/index.html` | The whole CRM: HTML, CSS and JavaScript in one file. This is the file published to the Claude artifact. |
| `intake/VF-CRM-Lead-Intake.gs` | Google Apps Script web app that receives leads from Google Ads lead forms, Pabbly/Zapier and website forms, and adds them to the "VF CRM Lead Inbox" Google Sheet. |
| `docs/scheduled-tasks.md` | The two Claude scheduled tasks that run alongside the CRM: the hourly lead import and the morning summary. |

## The CRM (`crm/index.html`)

Two workspaces, switched from the header:

- **Sales**: New → Contacted → Meeting → Proposal sent → Negotiation → On hold → Won → Onboarding → Active client → Lost. A deal can only reach Active client once its five-step onboarding checklist is complete.
- **Community**: lead magnet sign-ups and community members (CAs, auditors, business owners). Signed up → Welcomed → Joined community → Engaged → Active partner → Inactive.

Features: Today list with new leads waiting for a first reply and due follow-ups, drag-and-drop pipeline board (touch and mouse), company/member records, WhatsApp and email message templates with placeholders (`{name}`, `{company}`, `{me}`, `{services}`, `{magnet}`), follow-up sequences, bulk WhatsApp queue, content library, CSV/paste import with duplicate checks, tags, owners, lost reasons, and a Numbers tab (first-reply speed, lead source results with cost per lead, win rate, sign-ups by source and lead magnet).

### How it runs

- Hosted as a Claude artifact: https://claude.ai/artifact/8nDUd7DUCNvmk6oHH111AH (private to the owner unless shared).
- Uses the artifact runtime's `db` capability (collections `companies`, `templates`, `sequences`, `content`, `team`, `settings`) and `user` capability (profile names). Declared capabilities: `{"db": {}, "user": {"scopes": ["profile"]}}`.
- Opened outside the artifact host, the page runs in preview mode: everything works but nothing is saved.
- WhatsApp opens through `wa.me` links and email through `mailto:` links; nothing is sent automatically.

### Updating the CRM

Edit `crm/index.html`, then republish it to the same artifact so the link stays the same. Records in the database are not affected by a republish.

## Lead intake (`intake/VF-CRM-Lead-Intake.gs`)

1. Open the "VF CRM Lead Inbox" Google Sheet, then Extensions → Apps Script.
2. Paste the script, set `KEY` to your own secret (the committed file holds a placeholder on purpose), and save.
3. Deploy → New deployment → Web app, execute as yourself, access "Anyone".
4. Send leads to `<web app URL>?key=<your key>`. Add `&ws=sales` to route a source to the Sales workspace; the default is Community.

Accepted input: Google Ads lead form webhooks (`user_column_data`, key in `google_key`), flat JSON from Pabbly/Zapier/Make, and form posts. Field names are matched loosely (for example `full_name`, `phone_number`, `company_name`, `lead_magnet`).

Keep the real key out of this repository. If it is ever committed, change it in the script, redeploy, and update every source.

## Scheduled tasks

See [docs/scheduled-tasks.md](docs/scheduled-tasks.md).
