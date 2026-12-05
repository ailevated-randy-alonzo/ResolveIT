# Database design

```mermaid
erDiagram
  USERS ||--o{ TICKETS : requests
  USERS o|--o{ TICKETS : assigned
  CATEGORIES ||--o{ TICKETS : classifies
  TICKETS ||--o{ TICKET_COMMENTS : contains
  USERS ||--o{ TICKET_COMMENTS : writes
  TICKETS ||--o{ TICKET_EVENTS : records
  USERS ||--o{ TICKET_EVENTS : performs
  USERS ||--o{ KNOWLEDGE_ARTICLES : authors
  CATEGORIES ||--o{ KNOWLEDGE_ARTICLES : classifies
  USERS ||--o{ NOTIFICATIONS : receives
  TICKETS ||--o{ NOTIFICATIONS : concerns
  USERS ||--o{ AUDIT_LOGS : acts
```

| Table | Data and constraints |
|---|---|
| users | UUID, display name, normalized unique email, bcrypt hash, role, activation, session version and timestamps |
| categories | UUID, name with an additional unique lower(name) index, optional description, activation and timestamps |
| tickets | UUID, database-generated unique bigint sequence, requester, optional technician, category, subject, description, impact, urgency, computed priority, lifecycle, resolution, close/archive times, optimistic version |
| ticket_comments | Ticket and author foreign keys, plain-text body, public/internal visibility and creation time |
| ticket_events | Ticket and actor foreign keys, event type, before/after JSON, visibility and creation time |
| knowledge_articles | Author and category foreign keys, title, body, draft/publication state, publication time and row timestamps |
| notifications | Recipient and ticket foreign keys, assignment/reply/status type, safe message and read/creation times |
| audit_logs | Actor, action, target kind/UUID, minimal JSON metadata and creation time. A deleted draft retains an audit entry. |
| sessions | Store-managed text session ID, JSON session data and indexed expiration. Account ID and session version reside in the signed-in session. |

The Prisma schema specifies exact lengths, types, relations and indexes. The initial SQL migration adds checked email normalization, distinct requester and assignee, lifecycle/timestamp consistency, assignment requirements, publication consistency and case-insensitive category uniqueness. Durable relationships use RESTRICT. The queue number uses the database sequence and a string reference in JSON. Gaps in sequence values are valid.

## Lifecycle and priority

| From | To | Additional condition |
|---|---|---|
| Open | In progress | Active assigned technician |
| In progress | Pending | Nonblank reason |
| Pending | In progress | Active assigned technician |
| In progress or pending | Resolved | Nonblank resolution summary |
| Resolved | Closed | Owner, assigned technician or administrator |
| Resolved | In progress | Reopen reason and active assignee; old resolution retained in history |

Closed records can be archived and restored by administrators. Original fields may be edited only in the states and scopes defined in the access policy. Category deactivation preserves existing records.

| Impact / urgency | Low | Medium | High |
|---|---|---|---|
| Low | P4 | P4 | P3 |
| Medium | P4 | P3 | P2 |
| High | P3 | P2 | P1 |

The initial development seed uses deterministic UUIDs, fifteen fictional tickets, six published articles, six categories and five example users. Running the seed again preserves existing rows and modified passwords.
