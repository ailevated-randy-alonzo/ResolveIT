# Four-minute demonstration

Use separate browser profiles for the requester, technician and administrator. Provision the synthetic seed locally and obtain credentials from the private terminal command described in README. Keep the field containing the password outside the recording.

| Time | Screen and action | Evidence |
|---|---|---|
| 0:00–0:35 | Requester dashboard → New ticket. Enter “Training room display loses signal”, select Hardware, medium impact and high urgency. Submit. | Database reference, computed P2 and persisted detail after refresh |
| 0:35–1:05 | Administrator searches the reference in All tickets and assigns Rowan Finch. | Open status stays unchanged; timeline records assignment |
| 1:05–1:50 | Technician opens My work, starts the request, adds an internal diagnostic note and a public update, then resolves with the verified outcome. | Server-enforced transitions and two conversation audiences |
| 1:50–2:30 | Requester reads the public reply and resolution, inspects the timeline, closes ticket. Administrator archives it, opens the Archived tab and restores it. | Owner confirmation, preserved history and reversible archive |
| 2:30–3:05 | Technician creates a knowledge draft, edits it, opens its detail and confirms deletion. | Actual draft CRUD; audit remains |
| 3:05–3:35 | Open the saved ticket URL in a different requester profile. Then open the original requester dashboard at phone width and navigate through the drawer. | Inaccessible record returns 404; responsive menu and cards |
| 3:35–4:00 | Show database migration, isolated PostgreSQL test results and screenshots. | Distinguish automated checks, visual inspection and any outstanding checks |

Use a fresh ticket during the demonstration. Dashboard totals reflect current database state. Do not reset a populated database to reproduce a specific count. If demonstrating atomic claims, use two eligible technicians and a separate unassigned ticket.
