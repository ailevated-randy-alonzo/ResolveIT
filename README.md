# ResolveIT v2.0

**Report. Resolve. Restore.** A PostgreSQL-backed IT service desk for the BSIT-3C Web Development project by Randy Jr. Morales Alonzo.

Requesters report problems, follow conversations, and confirm resolutions. Technicians claim work from a restricted queue, record internal notes, and publish structured troubleshooting articles. Administrators manage assignments, categories, accounts, and audit history. Every workflow uses the same-origin Express API and persistent PostgreSQL database.

## What's new in v2.0

- **Refined Enterprise UI & Design System**: Centralized color, typography, and spacing tokens (`apps/web/src/styles.css`) with a collapsible desktop sidebar, clickable breadcrumbs, topbar unread notification badge, and an accessible account dropdown menu.
- **Faster Perceived Loading & State Continuity**: Page-specific skeleton loaders replace blank loading screens; in-flight GET deduplication and a user-scoped short-lived read cache (cleared on mutations, logout, and session expiry) keep navigation responsive; list search/filter/page state is preserved when opening a ticket or article and returning.
- **Actionable Dashboard**: Compact KPI cards, status bars, and priority chips link directly to filtered ticket queues, with a tighter 7-day UTC activity chart and an accessible tabular summary so `Recent tickets` sits higher on desktop viewports.
- **Upgraded Knowledge Base**: Cards show content-derived excerpts; individual articles use a safe React-element structured renderer (headings, lists, callouts, inline code, inert HTML) and a contextual support ticket CTA; seeded guides include full troubleshooting templates.
- **Safer Forms & Administration**: Standardized dialogs with explicit `Cancel` actions, focus restoration, and unsaved-changes discard confirmation; debounced search with clear buttons; zero-eligible-technician assignment guard; enriched category descriptions; and an Account Settings identity banner with live UTF-8 password byte guidance.

## Start a fresh local installation

Use Node 22.12 or later in the Node 22 LTS line, npm, and a running Docker engine with Compose. Run these commands from the directory containing `package.json`. On PowerShell systems that block `npm.ps1`, use `npm.cmd`.

```sh
npm ci
npm run local:setup
npm run db:up
npm run db:generate
npm run db:migrate
npm run db:seed
npm run build
npm start
```

Open `http://127.0.0.1:4178`. The default startup serves the built web application in local development mode. The local environment generator creates private random database credentials, a session secret, and a demo password, and refuses to overwrite an existing file.

For interactive development, run `npm run dev` in place of `npm start`, then open `http://127.0.0.1:5173`.

## Demo accounts

| Role | Local demo email |
|---|---|
| Administrator | `admin@resolveit.example` |
| Technician | `tech1@resolveit.example`, `tech2@resolveit.example` |
| Requester | `requester1@resolveit.example`, `requester2@resolveit.example` |

Run `npm run demo:accounts` in a private local terminal to display the generated seed password. Public registration always creates a requester. Re-seeding preserves existing user passwords.

## Verification commands

```sh
npm run typecheck
npm run lint
npm test
npm run test:integration
npm run build
npm run test:e2e
```

To capture updated visual evidence while the local service is running, execute `node scripts/screenshots.mjs`.

## Documentation and evidence

- [UI/UX QA Report (v2.0)](docs/ui-ux-qa-report.md)
- [Changelog](CHANGELOG.md)
- [Requirements and checkpoints](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Database and ERD](docs/database.md)
- [API contract](docs/api.md)
- [User guide](docs/user-guide.md)
- [Test report](docs/testing.md)
- [Rubric mapping](docs/rubric-mapping.md)
- [Demonstration script](docs/demo-script.md)
- [Deployment procedure](docs/deployment.md)
