# Architecture and security boundaries

```mermaid
flowchart LR
  A[Browser / React Router] -->|same-origin JSON and HttpOnly cookie| B[Express API]
  B --> C[Session lookup and account version]
  C --> D[CSRF, rate limit, validation]
  D --> E[Role and record authorization]
  E --> F[Transactional services]
  F --> G[(PostgreSQL)]
  B -->|static assets and SPA fallback| A
```

Vite serves the frontend during development and proxies /api to Express. The built release serves HTML, CSS, JavaScript and the API from one origin. Client code imports shared schemas and permission predicates from packages/shared. The server independently validates every protected action. The repository groups related endpoints into auth, tickets, management and reporting modules. core.ts owns configuration, database access and transaction helpers.

## Identity and access

Passwords are hashed with bcrypt cost 12. Registration derives REQUESTER on the server. Login regenerates the session ID and synchronizer token. PostgreSQL stores session data, and the browser receives an HttpOnly SameSite=Lax session cookie. Rolling cookie and store expiration implement an eight-hour idle window. The server checks the 24-hour absolute limit, live account state and session version. Changing a password increments the version and regenerates the current session. Changing role or activation revokes existing sessions. Configure HTTPS and the trusted proxy hop count for hosting.

Unsafe requests require JSON and a session-bound token. An Origin header, when supplied, must match the configured application origin or the local Vite origin in development. Cross-site Fetch Metadata requests are rejected. React renders user text through ordinary text children. Rate limits are per process and suited to the single-instance deployment described here. PostgreSQL stores application state; the browser never stores session tokens in localStorage.

## Transaction boundaries

Serializable transactions couple ticket writes with audit history and eligible notifications. Ticket version preconditions prevent lost edits. Claims atomically advance the ticket version and return a conflict when two technicians compete. Read notifications are filtered by current ticket visibility, including reassignment and archiving. Requester conversations and event counts are filtered in the database. The unassigned queue has a separate projection that excludes the description, people and all conversation.

Admin role changes and eligible-assignee checks participate in serializable transactions. A technician with open, in-progress or pending assignments needs reassignment before removal. A resolved ticket assigned to a subsequently disabled technician must be reassigned before reopening. User and category records are retained. Draft article deletion removes the row and writes a minimal administrative audit entry.

## Operational assumptions

Loopback development uses synthetic records, one Node instance and a Docker volume. Daily activity groups seven calendar dates in UTC. Detail timestamps display in Asia/Manila. Database owners are application-specific login roles without cluster administration privileges. Production can provision separate migration and runtime database roles, use a managed PostgreSQL service and configure transport encryption according to that service.
