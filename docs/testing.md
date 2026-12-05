# Release verification

Verified on 5 December 2026, Asia/Manila, using Windows, Node 22.23.5, npm 10.9.9, PostgreSQL 16 in Docker, Prisma 7.10.1 and Microsoft Edge through Playwright 1.58.2. Tests use the separate resolveit_test database. The demonstration database retains fifteen seeded tickets and six published guides.

## Recorded results

| Check | Command | Actual result |
|---|---|---|
| TypeScript | npm run typecheck | Passed |
| ESLint | npm run lint | Passed |
| Domain validation | npm test | 16 tests passed |
| Actual PostgreSQL integration | npm run test:integration | 9 scenarios passed |
| Browser workflows | npm run test:e2e | 7 tests passed in 34.6 seconds, including administrative forms and filters |
| Production build | npm run build | Passed; client and server artifacts generated |
| Fresh dependency installation | npm ci --no-audit --no-fund in a separate clean source copy | Passed, 576 packages installed |
| Clean-copy client generation/build/lint/unit | npm run db:generate; npm run build; npm run lint; npm test | All passed; 16 unit tests passed |
| Dependency advisories | npm audit --json | Zero reported vulnerabilities across the complete lockfile |
| Runtime dependency advisories | npm audit --omit=dev --json | Zero reported vulnerabilities |

The original schema was applied to empty development and test databases. The clean-copy installation reused the existing local database URL for client generation and compilation. The clean-copy procedure did not reset or recreate the user's PostgreSQL volume. Migration replay against a second hosting provider remains unverified.

## Functional evidence

The database suite covers anonymous access, CSRF and origin rejection, registration normalization and duplicate emails, wrong passwords, forged actor/role fields, cross-user reads, priority recalculation, optimistic edit conflicts, actual persisted records read through a second database client, scoped counts, pagination, restricted queue projection and simultaneous claims. Exactly one claimant succeeds.

Lifecycle checks cover required assignees, reasons and resolutions, internal/public conversation projection and counts, reopen history, reassignment, loss of access after reassignment, notification visibility, closing, archive/restore, closed write rejection, inactive categories/technicians, case-insensitive category uniqueness, draft CRUD and publication permissions. Access-management checks cover password changes, stale sessions after password/role/deactivation changes, and administrator self-demotion/deactivation rejection.

Browser tests exercise registration, native form validation, inert markup, persisted refresh, public reply, sign-out, administrator assignment, technician internal/public conversation, resolution, requester closure, archive/restore and real knowledge draft editing/deletion. A separate process restart check verifies both the saved ticket and the PostgreSQL-backed session survive an Express restart.

## Regressions repaired

- Omitted search terms created empty OR query branches in user and article lists. Conditional search clauses now populate the eligible technician picker and published library. A dedicated PostgreSQL regression asserts both results.
- Uncontrolled category selects could lose the saved value when asynchronously loaded options replaced the initial option. Remounting the select when the option list becomes ready preserves the saved category. Browser draft editing now passes.
- Playwright selectors were corrected to locate select controls by their accessible combobox role.
- Ticket tables render as readable stacked records on phones. The chart uses its full container dimensions. The dashboard bundle loads separately from the main application.

## Responsive and accessibility evidence

Browser checks passed at 360, 390, 768, 1024 and 1440 CSS pixels without document-level horizontal overflow. Desktop and phone captures were visually inspected, as were tablet, ticket detail and knowledge screens. The mobile menu was checked through Enter, Escape and focus restoration. Native dialog behavior supports focus containment and Escape dismissal.

Axe scans using WCAG 2 A/AA, 2.1 A/AA and 2.2 AA tags found zero violations on the login page and administrator dashboard. This is limited to the tested states. A full manual screen-reader audit, every interactive state, all pages at every width, and Firefox/Safari testing remain unperformed. Human keyboard walkthrough of every workflow remains pending. These results do not establish complete WCAG conformance.

## Security and dependency findings

The earlier lockfile contained advisories in routing, rate limiting, validation, Prisma configuration and test/build dependencies. Pinned compatible patches were installed. Prisma now uses its PostgreSQL driver adapter. The lockfile includes narrowly scoped overrides for Effect 3.22.6 and esbuild 0.28.1. The final full and runtime audit JSON reports are included in evidence.

Zero advisories describes npm's response at verification time. The local server uses HTTP on loopback. Hosted HTTPS, secure-cookie behavior through a production proxy, backup restoration and production capacity remain unverified. Auth and mutation rate limiting is per Node process. The implementation enforces eight-hour idle and 24-hour absolute session expiry; a real 24-hour elapsed-time experiment was not performed. Last-admin protection is implemented; the suite exercises self-protection and access revocation, with no separate concurrent last-admin scenario.

The clean install reports maintenance deprecation notices for Recharts 2.15.4 and ESLint 9.39.1. These versions remain pinned and pass the current checks. Rollup reports harmless third-party Zod annotation warnings during bundling. The two application JavaScript chunks are approximately 365 KB and 411 KB before compression.

## Delivery limitations

Public deployment requires a selected provider, authorized database and HTTPS origin. The actual professor rubric pages, Google Form, submission deadline, mandatory PDF/video format and sharing permissions were not available beyond the supplied specification. No public hosting or submission is represented as completed.
- Final review also repaired a reply-composer timing issue by preventing tab changes and input edits during a pending save.


## ResolveIT v2.0 verification note (5 December 2026)

- **Static checks executed**: Verified all 10 modified v2.0 files (`styles.css`, `lib.tsx`, `main.tsx`, `Dashboard.tsx`, `TicketPages.tsx`, `Knowledge.tsx`, `Manage.tsx`, `Auth.tsx`, `seed.ts`, `v2-ux.spec.ts`) for relative export/import alignment, absence of `dangerouslySetInnerHTML`, absence of `target="_blank"` on internal links, and preservation of all 36 Playwright E2E UI anchors.
- **Unchanged lockfile & security baseline**: `package.json` and `package-lock.json` were intentionally preserved unchanged so the v1.0 zero-vulnerability `npm audit` baseline remains intact for `npm ci`.
- **Blocked runtime checks in offline sandbox**: `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:integration`, `npm run build`, `npm run test:e2e`, and `node scripts/screenshots.mjs` could not execute inside the offline sandbox container (no `node_modules`, outbound network disabled, Node v18.20.4 vs required `>=22.12.0`, no Docker/PostgreSQL service). No unexecuted v2.0 runtime test is claimed as passed. Run the commands in `README.md` on the host environment to produce live v2.0 runtime results and after-screenshots.
