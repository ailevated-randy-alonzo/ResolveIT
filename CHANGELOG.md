# Changelog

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


## v2.0.0 — 2026-12-05

### Added
- Collapsible desktop sidebar with persisted preference (`localStorage`) and collapsed tooltips.
- Clickable topbar breadcrumbs and an accessible Account dropdown menu.
- Live unread notification badge in the topbar and sidebar synchronized across read actions.
- In-flight GET request deduplication and user-scoped short-lived read cache (cleared on mutations, logout, and session expiry).
- Page-specific skeleton loaders (`ShellSkeleton`, `DashboardSkeleton`, `TableSkeleton`, `KnowledgeSkeleton`, `ArticleSkeleton`, `DetailSkeleton`).
- Standardized deduplicated Toast notification provider.
- Safe structured article renderer (`ArticleContent`) supporting headings, lists, callouts, and inline code without `dangerouslySetInnerHTML`.
- Unsaved-changes discard guard and focus restoration in the shared `Dialog` component.
- Live UTF-8 byte-length indicator in Account Settings password change form.
- Meaningful synthetic descriptions for seeded categories and structured troubleshooting guides for seeded knowledge articles.
- Extended v2.0 Playwright E2E regression spec (`tests/e2e/v2-ux.spec.ts`).
- UI/UX Quality Assurance Report (`docs/ui-ux-qa-report.md`).

### Changed
- Centralized design tokens and spacing scale in `apps/web/src/styles.css`.
- Compacted Dashboard KPI cards and Ticket Activity chart height to bring `Recent tickets` higher on desktop viewports; linked KPIs, status bars, and priority cards to filtered ticket views.
- Added 200ms debounced search with clear (`×`) controls across Ticket List, Knowledge Base, and Administration pages.
- Preserved list filter/search/page state when navigating into a ticket or knowledge article and returning.
- Upgraded Knowledge Base cards with 2-line content excerpts and reading affordances.
- Guarded ticket assignment dialog against invalid submissions when zero eligible technicians exist.
- Refined Administration tables (User avatars/role chips, Category description fallbacks, Audit log details placement) and Account Settings identity header.

### Preserved
- All existing API routes, PostgreSQL schema, migrations, authentication, CSRF/origin protections, role/object authorization rules, and pinned lockfile (`package.json` / `package-lock.json`).
