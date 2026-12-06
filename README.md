<div align="center">

<img src="apps/web/public/mark.svg" width="88" height="88" alt="ResolveIT mark">

# ResolveIT

**Report. Resolve. Restore.**

A full-stack IT service desk and ticket management system.

[![Live demo](https://img.shields.io/badge/Launch-Live%20Demo-2563EB?style=for-the-badge&logo=render&logoColor=white)](https://resolveit-jgya.onrender.com)
[![Documentation](https://img.shields.io/badge/Explore-Documentation-334155?style=for-the-badge&logo=readthedocs&logoColor=white)](#documentation)
[![Quick start](https://img.shields.io/badge/Run-Locally-0F766E?style=for-the-badge&logo=terminal&logoColor=white)](#quick-start)

![Project milestone](https://img.shields.io/badge/Milestone-v2.1-2563EB?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-087EA4?style=flat-square&logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=flat-square&logo=postgresql&logoColor=white)

**Randy Jr. Morales Alonzo** · BSIT-3C · Web Development Final Project  
Technological University of the Philippines — Manila

[Overview](#overview) · [Features](#features) · [Architecture](#architecture) · [Quick start](#quick-start) · [Testing](#quality-assurance) · [Rubric evidence](#academic-evaluation)

</div>

---

## Overview

ResolveIT centralizes the process of reporting, assigning, investigating and resolving IT support requests. It replaces fragmented conversations and manually tracked incidents with a structured, traceable ticket lifecycle.

Built as an academic project informed by real service desk workflows, ResolveIT combines three role-specific workspaces, a persistent relational database, server-enforced authorization and a responsive interface.

| **3** user roles | **5** ticket states | **4** priority levels | **1** shared service desk |
| :---: | :---: | :---: | :---: |

> **Design objective:** Make support requests easy to submit, accountable to manage and straightforward to resolve.

## Explore the application

[**Open the hosted ResolveIT application →**](https://resolveit-jgya.onrender.com)

The hosted academic demonstration uses Render for the web service and Neon for PostgreSQL. A cold start may delay the first request. Contact the project owner for authorized evaluator credentials; do not use real organizational or personal support records.

### Interface gallery

The following version-controlled screenshots are **baseline interface captures** retained from earlier development. The hosted application incorporates subsequent v2.0/v2.1 refinements; consult the final submission screenshot PDF for the newer production captures.

<table>
  <tr>
    <td width="50%"><strong>Service desk overview</strong><br><img src="docs/screenshots/overview-1440.png" alt="Desktop service desk dashboard" width="100%"></td>
    <td width="50%"><strong>Ticket management</strong><br><img src="docs/screenshots/tickets.png" alt="Ticket list with management controls" width="100%"></td>
  </tr>
  <tr>
    <td><strong>Ticket details</strong><br><img src="docs/screenshots/ticket-detail.png" alt="Ticket details and support conversation" width="100%"></td>
    <td><strong>Knowledge base</strong><br><img src="docs/screenshots/knowledge.png" alt="Troubleshooting knowledge base" width="100%"></td>
  </tr>
</table>

<details>
<summary><strong>View authentication and responsive layouts</strong></summary>

<br>

<table>
  <tr>
    <td width="46%"><strong>Authentication</strong><br><img src="docs/screenshots/login.png" alt="Sign-in screen" width="100%"></td>
    <td width="30%"><strong>Tablet</strong><br><img src="docs/screenshots/overview-768.png" alt="Dashboard at 768 pixels" width="100%"></td>
    <td width="24%"><strong>Mobile</strong><br><img src="docs/screenshots/overview-390.png" alt="Dashboard at 390 pixels" width="100%"></td>
  </tr>
</table>

</details>

## Features

| Module | Capabilities |
| --- | --- |
| **Authentication** | Registration, sign-in, sign-out, profile updates, password changes and persistent sessions |
| **Ticket management** | Unique ticket references, impact/urgency priority calculation, search, filtering, sorting and pagination |
| **Service operations** | Assignment, reassignment, atomic queue claiming, controlled state transitions, resolution, closure and reopening |
| **Communication** | Public replies, staff-only internal notes, ticket timelines and scoped notifications |
| **Reporting** | Role-scoped dashboard metrics, grouped KPI navigation, priority breakdown and seven-day UTC activity chart |
| **Knowledge base** | Searchable troubleshooting guides, content-derived previews, draft management and publication controls |
| **Administration** | User roles, account activation, category management, audit history and ticket archive/restore |
| **User experience** | Responsive layouts, loading skeletons, confirmation dialogs, accessible controls and useful error feedback |

### Role-based workspaces

| Role | Primary responsibilities |
| --- | --- |
| **Requester** | Submit and track own tickets, exchange public replies, review resolutions, close or reopen eligible requests, read published articles |
| **Technician** | Manage assigned work, claim eligible tickets, document troubleshooting, update lifecycle states and author knowledge articles |
| **Administrator** | Oversee all tickets, manage assignments, users and categories, review audit history and administer archived records |

Public registration creates a requester account only. Privileged operations are authorized on the server, not merely hidden in the interface.

### Ticket lifecycle

```mermaid
flowchart LR
    O["Open"] -->|"Assigned technician starts work"| I["In progress"]
    I -->|"Pending reason"| P["Pending"]
    P -->|"Resume work"| I
    I -->|"Resolution summary"| R["Resolved"]
    P -->|"Resolution summary"| R
    R -->|"Confirm closure"| C["Closed"]
    R -->|"Reopen reason"| I
    classDef active fill:#DBEAFE,stroke:#2563EB,color:#1E3A8A
    classDef waiting fill:#FEF3C7,stroke:#D97706,color:#78350F
    classDef complete fill:#DCFCE7,stroke:#16A34A,color:#14532D
    class O,I active
    class P waiting
    class R,C complete
```

Assignment does not automatically change the status. Transitions require the applicable permissions, active assignee, reason or resolution summary. Closed tickets can be archived or restored by administrators.

<details>
<summary><strong>Automatic priority calculation</strong></summary>

<br>

Priority is calculated from impact and urgency using shared domain rules.

| Impact ↓ / Urgency → | Low | Medium | High |
| --- | :---: | :---: | :---: |
| High | P3 | P2 | P1 |
| Medium | P4 | P3 | P2 |
| Low | P4 | P4 | P3 |

P1 Critical · P2 High · P3 Medium · P4 Low

</details>

## Architecture

ResolveIT is organized as a TypeScript monorepo with a React frontend, a same-origin Express API and PostgreSQL persistence through Prisma.

```mermaid
flowchart TD
    U["Requester · Technician · Administrator"] --> W["React 19 / React Router"]
    W -->|"Same-origin JSON API + session cookie"| A["Express 5 / REST API"]
    A --> S["Session, CSRF, validation and authorization"]
    S --> B["Ticket · Management · Reporting services"]
    B --> P["Prisma ORM / PostgreSQL adapter"]
    P --> D[("PostgreSQL")]
    SH["Shared TypeScript domain rules / Zod"] -.-> W
    SH -.-> A
    A -.->|"Serves built SPA"| W
```

**Hosted topology:** browser → Render HTTPS web service → Neon PostgreSQL.  
**Local topology:** browser → Express/Vite → Dockerized PostgreSQL.

See the [architecture and security boundaries](docs/architecture.md) for transaction design, session handling and authorization.

### Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | ![React](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white&style=flat-square) ![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white&style=flat-square) · React Router · CSS · Recharts · Lucide |
| Backend | ![Node](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white&style=flat-square) ![Express](https://img.shields.io/badge/Express-5-404040?logo=express&logoColor=white&style=flat-square) · REST |
| Language & validation | TypeScript 5.9 · Zod 4 |
| Persistence | PostgreSQL · Prisma 7 · versioned SQL migrations |
| Security | bcrypt · Express sessions · Helmet · CSRF protection · rate limiting |
| Quality assurance | Vitest · Supertest · Playwright · axe-core · ESLint |
| Infrastructure | Docker Compose · Git/GitHub · Render · Neon |

### Repository structure

```text
ResolveIT/
├── apps/
│   ├── web/                 # React application and UI design system
│   └── api/
│       ├── src/             # Auth, tickets, management, reporting, server
│       └── prisma/          # Schema, migrations and synthetic seed data
├── packages/
│   └── shared/src/          # Shared validation and domain policies
├── tests/
│   ├── unit/                # Domain and validation tests
│   ├── integration/         # Real PostgreSQL integration tests
│   └── e2e/                 # Browser and accessibility regression tests
├── scripts/                # Setup, database, testing and evidence tooling
├── docs/                   # Architecture, API, user guide and evidence
├── docker-compose.yml
├── .env.example
└── package.json
```

### Data model

```mermaid
erDiagram
    USERS ||--o{ TICKETS : requests
    USERS o|--o{ TICKETS : assigned
    CATEGORIES ||--o{ TICKETS : classifies
    TICKETS ||--o{ TICKET_COMMENTS : contains
    TICKETS ||--o{ TICKET_EVENTS : records
    USERS ||--o{ KNOWLEDGE_ARTICLES : authors
    CATEGORIES ||--o{ KNOWLEDGE_ARTICLES : classifies
    USERS ||--o{ NOTIFICATIONS : receives
    TICKETS ||--o{ NOTIFICATIONS : concerns
    USERS ||--o{ AUDIT_LOGS : acts
```

This simplified relationship diagram omits some author/actor links and the session store for readability. See the [complete database design and constraints](docs/database.md) and [Prisma schema](apps/api/prisma/schema.prisma).

### REST API at a glance

All application API endpoints use the `/api/v1` prefix.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/health` | Database-backed health check |
| POST | `/auth/login` | Authenticate and establish a session |
| GET | `/dashboard` | Role-scoped metrics |
| GET / POST | `/tickets` | List authorized tickets / create a ticket |
| PATCH | `/tickets/:id/assignment` | Administrator assignment |
| POST | `/tickets/:id/transition` | Controlled status transition |
| GET / POST | `/tickets/:id/comments` | Authorized conversation |
| GET / POST | `/articles` | Knowledge article listing / draft creation |
| GET | `/audit-logs` | Administrative audit history |

See the [full API contract](docs/api.md) for payloads, permissions, errors and CSRF requirements.

## Quick start

### Prerequisites

- Node.js 22 LTS, version 22.12 or newer, with npm
- Git
- Docker Desktop or Docker Engine with Compose running
- Authorized access to this repository

### 1. Clone and prepare

```bash
git clone https://github.com/ailevated-randy-alonzo/ResolveIT.git
cd ResolveIT
npm ci
npm run local:setup
```

The setup script creates a private local environment file with generated database credentials, session secret and demo password. It refuses to overwrite an existing environment.

### 2. Initialize PostgreSQL

```bash
npm run db:up
npm run db:generate
npm run db:migrate
npm run db:seed
```

The current local v2 setup uses port **15439** for PostgreSQL. Existing v1 installations can remain separate.

### 3. Build and run

```bash
npm run build
npm start
```

Open **[http://127.0.0.1:4178](http://127.0.0.1:4178)**.

For interactive development, run `npm run dev` instead of `npm start` and open [http://127.0.0.1:5173](http://127.0.0.1:5173). On Windows systems that block `npm.ps1`, substitute `npm.cmd` for `npm`.

### Local demo accounts

| Role | Email |
| --- | --- |
| Administrator | `admin@resolveit.example` |
| Technician | `tech1@resolveit.example`, `tech2@resolveit.example` |
| Requester | `requester1@resolveit.example`, `requester2@resolveit.example` |

Run `npm run demo:accounts` in a **private local terminal** to retrieve the generated local demo password. Re-seeding preserves existing user passwords.

> [!IMPORTANT]
> Do not commit .env files, database URLs containing credentials, session secrets or demo passwords. Hosted demo credentials are separate from local setup and should be shared privately with authorized evaluators.

## Security and reliability

Security is implemented at the API and persistence boundaries:

- bcrypt password hashing, PostgreSQL-backed sessions and session regeneration/revocation.
- Server-side role and record authorization, including requester ownership and internal-note restrictions.
- Session-bound CSRF tokens, origin checks, request validation, security headers and rate limiting.
- Transactional ticket mutations, optimistic version checks and atomic claiming to reduce conflicting writes.
- Relational constraints, structured API errors and synthetic demonstration records.

The application is an academic demonstration, not a certified production service. Rate limiting is per process; independent penetration testing, comprehensive accessibility conformance and production backup restoration have not been established.

## Quality assurance

| Check | Previously observed local result |
| --- | --- |
| Unit testing | 16/16 passed |
| PostgreSQL integration | 10/10 passed before the latest excerpt test |
| Browser end-to-end | 13/13 passed |
| ESLint | Passed |
| TypeScript typecheck | Passed |
| Production build | Passed |

These are historical local regression results from the December 2026 development sessions, not a live CI badge or a fresh test run for this README commit. The latest source contains an additional integration scenario for knowledge article excerpts; its updated run is not asserted here.

```bash
npm run typecheck
npm run lint
npm test
npm run test:integration
npm run build
npm run test:e2e
```

Integration and browser suites use an isolated test database. Earlier verification covered cross-user access restrictions, ticket lifecycle operations, database persistence, concurrent claiming, draft CRUD, responsive layouts and selected automated axe checks.

See [test report](docs/testing.md) and [recorded evidence](docs/evidence/verification-summary.md). To capture updated interface images against the running local application, use `node scripts/screenshots.mjs`.

## Academic evaluation

The project addresses all seven categories of the Web Development Project Rubric. The table maps each category to reviewable artifacts; it does not assign or guarantee a grade.

| Evaluation criterion | Weight | Evidence for review |
| --- | ---: | --- |
| Functionality and completeness | 25% | [Requirements](docs/requirements.md), [user guide](docs/user-guide.md), live ticket lifecycle |
| User interface and visual design | 15% | [Interface gallery](#explore-the-application), [UI/UX report](docs/ui-ux-qa-report.md) |
| Responsive design and accessibility | 10% | Responsive captures, [browser tests](tests/e2e), selected axe checks |
| Code quality and organization | 15% | [Source modules](apps), [shared logic](packages/shared), TypeScript and lint checks |
| Data handling / backend / API | 15% | [ERD](docs/database.md), [API](docs/api.md), [migrations](apps/api/prisma/migrations) |
| Security and error handling | 10% | [Architecture](docs/architecture.md), [integration tests](tests/integration) |
| Documentation, demonstration and delivery | 10% | README, [demo guide](docs/demo-script.md), separately prepared screenshot PDF and video |

### Suggested evaluator walkthrough

1. Sign in as a requester and create a synthetic IT support ticket.
2. Use the administrator workspace to assign the ticket.
3. Switch to a technician, start work, add a public reply and an internal note, then resolve the ticket.
4. Return as the requester to review the resolution and close the ticket.
5. Inspect the timeline, notifications, dashboard, knowledge base and mobile layout.

For the full evaluation mapping, see [rubric evidence](docs/rubric-mapping.md).

## Development milestones

| Milestone | Scope |
| --- | --- |
| v2.0 | Refined application shell, centralized design tokens, loading states, dashboards and administration |
| v2.1 | Source normalization, grouped KPI filters, accurate linear activity chart, content-based knowledge previews |
| Hosted demo | Render web service, Neon database and explicitly guarded synthetic demo seeding |

The v2.1 label describes the project development milestone; the npm package metadata remains at version 1.0.0. Earlier development documents and screenshots are retained as historical evidence and may describe pre-deployment conditions or the older v1 database port. Use this README for the current local setup and hosted URL.

## Documentation

| Resource | What it covers |
| --- | --- |
| [Requirements & checkpoints](docs/requirements.md) | Functional scope and development requirements |
| [Architecture](docs/architecture.md) | Application design, transactions and security |
| [Database & ERD](docs/database.md) | Relational model, constraints and priority matrix |
| [API reference](docs/api.md) | Routes, payloads and response contracts |
| [User guide](docs/user-guide.md) | Role-based system operation |
| [Testing](docs/testing.md) | Historical test results, evidence and limitations |
| [UI/UX QA report](docs/ui-ux-qa-report.md) | Interface design and accessibility work |
| [Rubric mapping](docs/rubric-mapping.md) | Evaluation evidence |
| [Demonstration guide](docs/demo-script.md) | Guided walkthrough |
| [Deployment procedure](docs/deployment.md) | Earlier release procedure and recovery principles |
| [Changelog](CHANGELOG.md) · [Project status](PROJECT_STATUS.md) | Development history |

---

<div align="center">

**Developed by [Randy Jr. Morales Alonzo](https://github.com/ailevated-randy-alonzo)**  
BS Information Technology · BSIT-3C · Web Development · 2026

[Open ResolveIT](https://resolveit-jgya.onrender.com) · [View source](https://github.com/ailevated-randy-alonzo/ResolveIT)

*Report. Resolve. Restore.*

</div>

---

## v2.1 Engineering Release

### Administration and usability
- Active and inactive account filtering.
- Active and inactive category filtering.
- Human-readable audit record identifiers.
- Audit filtering by record type, action and actor.
- Improved keyboard focus and responsive controls.

### Engineering validation
- Unit tests: 16/16 passed.
- Integration tests: 14/14 passed.
- End-to-end tests: 13/13 passed.
- Production dependency audit: 0 known vulnerabilities.
- Production build: successful.

The academic submission baseline is preserved under
the `academic-v2.1` Git tag.

These checks provide regression coverage but do not
constitute a comprehensive penetration test or
production performance benchmark.
