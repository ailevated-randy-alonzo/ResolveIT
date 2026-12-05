# Rubric evidence assessment

The criteria and point weights below come from the supplied ResolveIT master specification. The original professor rubric pages were unavailable in this workspace. This assessment maps demonstrated work to those criteria and assigns no guaranteed grade.

| Criterion | Weight | Evidence and assessment | Remaining evidence |
|---|---:|---|---|
| Functionality and completeness | 25 | Implemented FR-01–FR-15. PostgreSQL and browser tests demonstrate three-role ticket workflows, session management, knowledge CRUD, category administration and notifications. Strong core-flow evidence. | Exhaustive combinations of every filter and permission branch have not all been browser-tested. |
| UI and visual design | 15 | Original wordmark, consistent light-first palette, restrained sidebar, typography, chips, charts, state feedback and screenshots from the running application. Design is consistent with the specification. | Professor's visual judgment remains external. |
| Responsive design and accessibility | 10 | Five required widths checked for overflow. Mobile ticket cards and accessible drawer. Login/dashboard automated accessibility checks passed. Focus restoration checked with keyboard automation. | Full screen-reader review and manual keyboard coverage across every page remain pending. |
| Code quality and organization | 15 | Strict TypeScript, shared validation/domain policy, separated auth/ticket/administration/reporting modules, pinned lockfile, formatter, clean lint and build. | Independent code review and long-term maintenance evidence remain pending. |
| Data handling/backend/API | 15 | PostgreSQL migrations, real foreign keys, indexes and constraints, serializable mutations, durable sessions, actual draft deletion, documented ERD/API and restart persistence. Strong evidence for real backend operation. | Hosted migration and backup-restoration exercise remains pending. |
| Security and error handling | 10 | Password hashing, session regeneration/revocation, CSRF and origin checks, role/object scope, restricted queue projection, audit trail and negative tests. Final full dependency audit reports zero advisories. | Independent penetration testing, hosted TLS verification and exhaustive concurrent administration tests remain pending. |
| Documentation, demonstration and delivery | 10 | README with installation/environment reference, architecture, database dictionary/ERD, API guide, user manual, test report, deployment guide, demo script, screenshots and source archive. | Actual submission instructions, live presentation, any required video/PDF and public hosting remain unverified. |

## Requirement completion

| Requirements | Implementation and verified evidence |
|---|---|
| FR-01, FR-14 | Register/login/logout/current session/profile/password routes and forms. Registration and sign-out pass browser tests; password/session revocation passes PostgreSQL tests. |
| FR-02 | Server role and object access checks. Cross-user ticket access, forged identity, restricted admin routes and internal visibility tested. |
| FR-03, FR-04 | Persisted references, computed priority, scoped lists with filters, sort and pagination. API and browser coverage. |
| FR-05 | Eligible administrator assignment and atomic technician claim. Double-claim and picker regressions pass. |
| FR-06 | Guarded transitions, resolution, close/reopen, archive/restore. API and three-role browser flow pass. |
| FR-07, FR-08 | Public/internal comments, visibility-safe timeline and durable change history. API leakage checks and browser role views pass. |
| FR-09 | Live scoped metrics with daily UTC counts and priority/status breakdown. API count assertions and rendered charts. |
| FR-10 | Published/draft search and create/edit/publish/unpublish/delete. API author permissions and browser draft CRUD. |
| FR-11 | User directory, role/activation guards and session revocation. API checks and browser directory filtering. |
| FR-12 | Case-insensitive categories, retention and activation. API duplicate/inactive checks and browser management. |
| FR-13 | Eligible own notifications, no self-notification generation, mark read/all. API ownership/scope assertions. |
| FR-15 | Loading, empty, error, validation and confirmation feedback. Browser validation, dialogs, responsive navigation and screenshot review. |

All implementation requirements have corresponding code. Verification is scoped to the recorded tests and observations. Open release prerequisites are listed in the testing and deployment documents.


## ResolveIT v2.0 UI/UX refinement update (5 December 2026)

- **UI and visual design (15 pts)**: Upgraded to centralized design tokens, collapsible desktop sidebar, clickable breadcrumbs, topbar account menu and unread notification badge, compact actionable dashboard, excerpted knowledge cards, safe structured article reader, avatar/chip administration tables, standardized dialogs, and page-specific skeleton loaders.
- **Responsive design and accessibility (10 pts)**: Preserved 360–1440px responsive support, added explicit 1920px coverage and extended WCAG 2.2 AA axe specs in `tests/e2e/v2-ux.spec.ts`, added focus restoration and unsaved-change guards to `Dialog`, and respected `prefers-reduced-motion`. Live host execution of the updated Playwright + axe suite remains required before final grading submission.
- **Code quality, backend, security & delivery**: Preserved all v1.0 API contracts, PostgreSQL migrations, authorization rules, and zero-vulnerability lockfile. Added `docs/ui-ux-qa-report.md` and `CHANGELOG.md`.
