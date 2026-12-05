# HTTP API

Base path `/api/v1`. Success uses `{"data":...}`. Paginated lists add `meta` with page, pageSize, total and totalPages. Pages start at 1, default to 20 rows and allow up to 100. Errors use `{"error":{"code":"...","message":"..."}}`. Validation can include fieldErrors. IDs in URLs are UUIDs, while displayed ticket references use the RIT sequence.

| Method | Endpoint | Access and behavior |
|---|---|---|
| GET | /health | Minimal database-backed status |
| GET | /auth/csrf | Initializes anonymous session and returns data.token |
| POST | /auth/register | Name, email, password; returns a requester |
| POST | /auth/login | Email, password; returns data.user and rotated data.csrf |
| GET, PATCH | /auth/me, /auth/profile respectively | Current user; update own name |
| POST | /auth/logout, /auth/change-password | Destroy session or verify currentPassword and set newPassword |
| GET | /dashboard | Scoped status, priority, seven UTC days and recent work; technician queue count |
| GET, POST | /tickets | Authorized list or create own ticket |
| GET, PATCH | /tickets/:id | Authorized detail or allowed original field edits |
| POST | /tickets/:id/claim | Technician claim, empty JSON body |
| PATCH | /tickets/:id/assignment | Admin sets assigneeId to eligible UUID or null, with version |
| POST | /tickets/:id/transition | Target status, version, required reason or resolutionSummary |
| POST | /tickets/:id/archive, /tickets/:id/restore | Admin, closed record, version |
| GET, POST | /tickets/:id/comments | Paginated visible conversation, or add body and visibility |
| GET | /tickets/:id/events | Paginated visible timeline with actor and before/after values |
| GET, POST | /categories | Authenticated active list or admin creation |
| PATCH | /categories/:id | Admin edits name, description or isActive |
| GET, POST | /articles | Search published articles or authorized drafts; staff create a draft |
| GET, PATCH, DELETE | /articles/:id | Read, edit an authorized draft or permanently delete draft |
| POST | /articles/:id/publish, /articles/:id/unpublish | Author or admin changes publication state |
| GET | /notifications | Current eligible notifications, paginated, with unread total |
| PATCH, POST | /notifications/:id/read, /notifications/read-all respectively | Mark eligible own notification(s) |
| GET, PATCH | /users, /users/:id respectively | Admin directory or change role/isActive |
| GET | /audit-logs | Admin-only administrative history; q filters action |

## Requests

Fetch the CSRF token with cookies enabled, then include `Content-Type: application/json` and `X-CSRF-Token` on every unsafe request. Use an empty JSON object for commands without payload fields. Retain the new token after login or password change.

Example POST /tickets payload, substituting a real active category UUID obtained from GET /categories:

```json
{"subject":"External display is blank","description":"The training display has power but shows no video.","categoryId":"10000000-0000-4000-8000-000000002001","impact":"MEDIUM","urgency":"HIGH"}
```

Example POST /tickets/:id/transition for a ticket currently in progress. Use the version from the latest detail response:

```json
{"status":"RESOLVED","resolutionSummary":"Reseated the cable and confirmed the display output.","version":2}
```

Tickets accept q (subject or full numeric reference), categoryId, priority, status, assigneeId (eligible roles), sort (newest, oldest, priority, updated), and scope (default, mine, assigned, queue, archived). Technician default lists assigned work. Queue rows are restricted previews. Categories accept inactive=true for admins. Articles accept q, categoryId and scope=published or drafts. Users accept q, role and active. Comments accept a visibility filter; requesting internal comments requires operational access.

HTTP 201 indicates creation and 204 indicates a successful logout or deletion. Malformed JSON returns 400, missing sessions 401, forbidden role/action 403, inaccessible records 404, duplicates or concurrent edits 409, excessive request size 413, validation 422 and rate limits 429. Unexpected failures return a generic 500. The UI may retry after refreshing the displayed record on a conflict.
