# ResolveIT v1.0
BSIT-3C Web Development • Randy Jr. Morales Alonzo • Report. Resolve. Restore.

The supplied master specification sets the project scope. Professor submission rules, deadline and hosting requirements are unconfirmed. Local development uses synthetic records only.

| Requirement | Acceptance workflow |
|---|---|
| FR-01 | Register as requester, sign in/out, fetch session, change name/password |
| FR-02 | Enforce role and record scope at each protected API |
| FR-03 | Persist validated tickets with sequential references and computed priority |
| FR-04 | Search, filter, sort and paginate scoped lists; restricted claim queue |
| FR-05 | Assign eligible technicians, atomically claim, audit changes |
| FR-06 | Enforce lifecycle, reasons, summary, close and reopen |
| FR-07 | Restrict public replies and internal notes by record, role and status |
| FR-08 | Keep durable events and project safe public history |
| FR-09 | Query scoped metrics, seven-day volume and recent records |
| FR-10 | Search and publish knowledge; create/edit/delete authorized drafts |
| FR-11 | Administer users with self, last-admin, assignment and session guards |
| FR-12 | Manage unique categories and retain historical references |
| FR-13 | Show eligible in-app notifications, mark own read/all |
| FR-14 | Manage profile; verify current password and revoke other sessions |
| FR-15 | Responsive accessible feedback, recovery and confirmation |

## Implementation checkpoints
1. Capture requirements, pin Node-compatible dependencies, configure PostgreSQL and migrations.
2. Implement shared validation, session authentication and synthetic fixtures.
3. Implement guarded ticket transactions, conversation, timeline and notifications.
4. Implement database reporting, knowledge publishing and administration.
5. Connect responsive routes to the same-origin API.
6. Run static, unit, database and browser checks; capture local evidence.
7. Package source and record test results, deployment settings and demo steps.

Hosting assumptions: use loopback for the local release. Public deployment requires a selected target, authorized database and HTTPS origin. No external identity, messaging or attachments.
