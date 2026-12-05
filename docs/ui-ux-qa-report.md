# ResolveIT v2.0 — UI/UX Quality Assurance Report

Updated: 5 December 2026 (Asia/Manila)

## 1. Initial Video & Source QA Findings

Baseline review was conducted against the 61.97-second desktop recording (`1920 × 1080`) and the ResolveIT v1.0 source repository (`apps/web/src/*`, `apps/api/prisma/seed.ts`, `tests/e2e/*`).

| Area | Observed Issue | Verified Root Cause |
|---|---|---|
| Knowledge article loading & browser tabs | Six browser tabs accumulated and briefly flashed blank white `Loading…` screens | `Knowledge.tsx` used standard React Router `<Link>` (no `target="_blank"`). The reviewer Ctrl-clicked/middle-clicked cards to open new tabs. Each fresh tab mounted `App()` from scratch and rendered a bare full-page `<State />` spinner during `/auth/me`, followed by a second `<State />` spinner inside `<ArticlePage />`. |
| Navigation active state | Nested routes (`/app/tickets/:id`, `/app/knowledge/:id`) lost active sidebar highlighting | `main.tsx` compared `path === loc.pathname` strictly without prefix matching for detail routes. |
| Dashboard vertical density | `Recent tickets` sat mostly below the fold at `1920 × 1080` | Tall KPI cards, generous padding, and a tall chart container pushed the recent tickets table downward. |
| Knowledge base cards & articles | Article cards lacked excerpts; article bodies were single plain paragraphs | `ArticleCard` omitted content previews; `seed.ts` stored 2–3 sentence strings; `ArticlePage` rendered a single `<p className="prose">`. |
| Ticket & admin toolbars | Search fired on every keystroke; no clear-search control; no return-state restoration | Direct URL/state mutation on `onChange`; `<Link to="/app/tickets">` discarded active query parameters on Back navigation. |
| Ticket categories & empty states | Categories displayed bare `—` when descriptions were empty; empty states were generic | `seed.ts` created categories without descriptions; `Empty` used generic fallback text. |
| Dialogs & form safety | Dialogs lacked explicit `Cancel` buttons, descriptions, focus restoration, and unsaved-change guards | Minimal `<Dialog>` wrapper in `TicketPages.tsx`. |
| Notifications & topbar account | Bell icon had no unread count; topbar avatar linked directly to Settings without an account menu | No unread-count fetch/event sync in `Workspace`; simple `<Link>` avatar. |

## 2. Implemented Improvements (v2.0)

- **Centralized Design System (`apps/web/src/styles.css`)**: Standardized color tokens (`#1D4ED8`, `#0F172A`, `#F6F8FC`, `#FFFFFF`, `#475569`, `#64748B`, `#E2E8F0`, `#15803D`, `#92400E`, `#B91C1C`), spacing scale (`4–48px`), typography scale, elevation, focus indicators, and reduced-motion rules.
- **Application Shell (`apps/web/src/main.tsx`)**: Added collapsible desktop sidebar (`localStorage` persisted, tooltips when collapsed), prefix-aware active route highlighting for detail pages, clickable breadcrumbs, topbar unread notification badge synced via `notifications-changed` events, and an accessible Account dropdown menu with identity, email, role badge, Settings, Notifications, and Sign out.
- **Loading, Caching & Request Deduplication (`apps/web/src/lib.tsx`)**: Added in-flight GET deduplication, 15-second user-scoped read cache (automatically cleared on mutations, logout, and session expiry), standardized deduplicated Toast notifications, and page-specific skeleton loaders (`ShellSkeleton`, `DashboardSkeleton`, `TableSkeleton`, `KnowledgeSkeleton`, `ArticleSkeleton`, `DetailSkeleton`).
- **Dashboard (`apps/web/src/Dashboard.tsx`)**: Compacted KPI cards and chart height (`146px` / `160px`) so `Recent tickets` sits higher on desktop viewports; linked KPI cards, Status breakdown rows, and Priority breakdown items to filtered ticket views; formatted UTC date labels (`Dec 5`) and added an accessible tabular daily-counts summary.
- **Ticket Workflows (`apps/web/src/TicketPages.tsx`)**: Added 200ms debounced search with clear (`×`) control, active filter count badge, list-state restoration on Back navigation (`location.state.from`), explicit `Unassigned` pills, humanized timeline keys, and a zero-eligible-technician guard in the assignment dialog.
- **Knowledge Base (`apps/web/src/Knowledge.tsx`, `apps/api/prisma/seed.ts`)**: Added content-derived card excerpts (`extractExcerpt`), URL-persisted search/filter/tab state, a safe React-element Markdown renderer (zero `dangerouslySetInnerHTML`, inert HTML handling), publication status chips, a contextual support ticket CTA, and structured troubleshooting content for all six seeded guides.
- **Administration, Notifications & Account Settings (`apps/web/src/Manage.tsx`, `apps/web/src/Auth.tsx`)**: Upgraded user rows with avatars and role chips, added meaningful seed category descriptions, improved audit log readability and empty state, added unread notification highlighting with live badge updates, and upgraded Account Settings with an identity banner, explicit read-only hints, and a live UTF-8 password byte counter.
- **Standardized Dialogs (`apps/web/src/TicketPages.tsx`)**: Added contextual descriptions, explicit `Cancel` + primary action footers, focus restoration on close, and an inline unsaved-changes discard confirmation guard.

## 3. Verification & Environment Limitations

- **Before screenshots**: Retained in `docs/screenshots/` from the v1.0 baseline (`login.png`, `overview-360.png`, `overview-390.png`, `overview-768.png`, `overview-1024.png`, `overview-1440.png`, `tickets.png`, `ticket-detail.png`, `knowledge.png`).
- **Static verification completed**: All 10 modified files verified for relative export/import alignment, zero `dangerouslySetInnerHTML`, zero `target="_blank"` on internal links, and 36/36 Playwright E2E selector anchors preserved.
- **Pending host-side verification**: Live runtime tests (`npm run typecheck`, `npm run lint`, `npm test`, `npm run test:integration`, `npm run test:e2e`, `npm run build`), after-screenshots (`node scripts/screenshots.mjs`), and post-edit timing measurements could not be executed in the offline sandbox VM (no `node_modules`, outbound internet disabled, Node 18.20.4 vs required `>=22.12.0`, no Docker/PostgreSQL daemon). Run the verification commands in `README.md` on the host machine to capture v2.0 runtime evidence and after-screenshots.
