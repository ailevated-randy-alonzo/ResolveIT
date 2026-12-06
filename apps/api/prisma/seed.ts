import { connectDatabase } from "../src/database.js";
import { type Status } from "@prisma/client";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import {
  priority,
  password,
  levels,
} from "../../../packages/shared/src/domain.js";
dotenv.config({ path: process.env.RESOLVEIT_ENV_FILE || ".env" });
const url = new URL(process.env.DATABASE_URL ?? "");
const isLocal =
  process.env.NODE_ENV !== "production" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
  ["/resolveit", "/resolveit_test"].includes(url.pathname);

const isCloudDemo =
  process.env.NODE_ENV === "production" &&
  process.env.ALLOW_CLOUD_DEMO_SEED === "true" &&
  url.hostname.endsWith(".neon.tech") &&
  url.hostname === process.env.DEMO_DB_HOST &&
  url.pathname === process.env.DEMO_DB_PATH &&
  url.searchParams.get("sslmode") === "require";

if (!isLocal && !isCloudDemo)
  throw Error("Seed requires a local database or an explicitly authorized Neon demo database.");

const hash = await bcrypt.hash(password.parse(process.env.DEMO_PASSWORD), 12);
const db = connectDatabase(url.href);
const uid = (group: number, n: number) =>
  "10000000-0000-4000-8000-" + String(group * 1000 + n).padStart(12, "0");

const categories: [string, string][] = [
  [
    "Account & Access",
    "Login issues, password resets, multi-factor authentication, and shared folder or role permissions.",
  ],
  [
    "Hardware",
    "Laptops, desktops, external monitors, docking stations, headsets, and office peripherals.",
  ],
  [
    "Software",
    "Application crashes, installation requests, licensing, updates, and document recovery.",
  ],
  [
    "Network & VPN",
    "Wi-Fi connectivity, wired network drops, remote VPN profiles, and DNS resolution issues.",
  ],
  [
    "Email & Collaboration",
    "Shared mailboxes, calendar invitations, conferencing tools, and team messaging workspaces.",
  ],
  [
    "Other",
    "General service desk inquiries, onboarding requests, and items outside standard categories.",
  ],
];

const subjects = [
  "Unable to open the shared planning folder",
  "External display flickers after docking",
  "Spreadsheet freezes during export",
  "VPN disconnects during a support call",
  "Calendar invitations arrive twice",
  "Meeting room tablet shows the wrong time",
  "New starter needs access to training files",
  "Headset microphone is too quiet",
  "PDF viewer closes on large documents",
  "Wireless connection drops at the study desk",
  "Shared mailbox stops refreshing",
  "Request for a second monitor",
  "Password reset link has expired",
  "Laptop battery drains during sleep",
  "Collaboration app will not start",
];
const states: Status[] = [
  "OPEN",
  "IN_PROGRESS",
  "PENDING",
  "RESOLVED",
  "CLOSED",
  "OPEN",
  "IN_PROGRESS",
  "PENDING",
  "RESOLVED",
  "OPEN",
  "IN_PROGRESS",
  "OPEN",
  "CLOSED",
  "OPEN",
  "IN_PROGRESS",
];

const guides: [string, string][] = [
  [
    "Restore access to a shared folder",
    `## Symptoms
You receive an "Access denied" message, a blank folder view, or a sign-in loop when opening a shared team folder.

## Before you start
- Confirm you are connected to the internet and signed in with your work account rather than a personal browser profile.
- Have the exact folder name or invitation link ready.

## Troubleshooting steps
1. Check the active account avatar in the top corner of the storage portal and confirm it matches your ResolveIT work email.
2. Open the folder using the original invitation link in a private or incognito browser window to rule out cached session conflicts.
3. If the folder appears read-only, check whether your browser has multiple accounts signed in simultaneously and sign out of secondary accounts.
4. Refresh the shared workspace directory and test opening a subfolder.

## Verify the fix
Confirm you can view the folder contents and perform the expected action (view, comment, or edit) without being prompted to request access again.

## When to escalate
> Never include your password or MFA recovery codes in a support ticket.

If access is still denied, submit a ticket under Account & Access with the exact folder name, the permission level required (Viewer or Editor), and a screenshot of the error message.`,
  ],
  [
    "Diagnose an external monitor connection",
    `## Symptoms
An external monitor shows "No signal", flickers intermittently after docking, or does not appear in your operating system display settings.

## Before you start
- Verify the monitor power indicator is lit and the power cable is seated firmly.
- Confirm your laptop or docking station is receiving power.

## Troubleshooting steps
1. Press the monitor input/source button and confirm it matches the connected cable (HDMI, DisplayPort, or USB-C).
2. Unplug and firmly reseat one video cable at a time at both the monitor and the laptop or dock.
3. Open your operating system Display Settings and select Detect to force a display scan.
4. Test connecting the monitor directly to the laptop (bypassing the dock) or try a known working cable to isolate the faulty component.
5. Restart the laptop while the display remains connected.

## Verify the fix
Confirm the external monitor displays a stable image at its recommended resolution and stays connected when moving windows across screens.

## When to escalate
Submit a Hardware ticket listing your laptop model, dock model, cable type, and whether the issue occurred with or without the docking station.`,
  ],
  [
    "Recover a document after an app closes",
    `## Symptoms
A word processor, spreadsheet, or PDF application closes unexpectedly before you manually save your latest edits.

## Before you start
- Avoid restarting your computer immediately if the application offers an in-app recovery dialog.
- Note the folder where the file was originally stored.

## Troubleshooting steps
1. Reopen the application normally and check the Document Recovery or AutoRecover sidebar if it appears.
2. Open the highest-timestamped recovered version and inspect your recent edits before closing the recovery pane.
3. Save the recovered file under a new filename (for example, \`report-recovered.xlsx\`) so you do not overwrite the previous clean copy.
4. If the document is stored in cloud sync, check the file's Version History in the web portal to restore an earlier snapshot.

## Verify the fix
Close and reopen the newly saved copy to confirm it opens cleanly without corruption warnings.

## When to escalate
If the application crashes repeatedly on the same file, open a Software ticket with the application name, version number, and approximate file size.`,
  ],
  [
    "Reconnect a dropped VPN session",
    `## Symptoms
The VPN client disconnects unexpectedly during calls or file transfers, or internal resources stop responding while the VPN status shows connected.

## Before you start
- Confirm that standard public websites load normally when disconnected from the VPN.
- Close any duplicate VPN clients running in the background.

## Troubleshooting steps
1. Disconnect the VPN client completely and wait 10 seconds for network routes to reset.
2. Confirm you have selected the approved workspace VPN profile rather than a legacy or test gateway.
3. Reconnect and complete any multi-factor authentication prompt on your device.
4. If on Wi-Fi, move closer to the access point or switch to a wired Ethernet connection to rule out local packet loss.
5. Record the exact timestamp and visible error code if the tunnel drops again.

## Verify the fix
Confirm the VPN status indicator shows Connected and test loading an internal workspace tool or shared drive.

## When to escalate
Submit a Network & VPN ticket including the time of the disconnect, your internet connection type (home Wi-Fi, office Wi-Fi, or mobile hotspot), and the exact error message.`,
  ],
  [
    "Resolve duplicate calendar invitations",
    `## Symptoms
The same meeting appears twice on your calendar, or attendees receive repeated invitation emails for a single event.

## Before you start
- Do not delete both copies before checking which calendar owns each entry.

## Troubleshooting steps
1. Open both calendar entries side by side and compare the organizer email, meeting ID, and calendar name.
2. Check your calendar sidebar to verify whether a shared team calendar and your personal calendar are both displaying the same invite.
3. If you accepted the event on both desktop and mobile mail clients, refresh your calendar view to allow sync reconciliation.
4. Remove or hide only the duplicate subscribed calendar layer rather than declining the organizer's primary invitation.

## Verify the fix
Confirm a single event remains on your primary calendar with the correct date, time, and conferencing link.

## When to escalate
If duplicates continue to regenerate automatically, open an Email & Collaboration ticket with the meeting subject, organizer name, and which calendar apps you use.`,
  ],
  [
    "Prepare a clear support request",
    `## Symptoms
You need help from the IT service desk and want your ticket triaged and resolved as quickly as possible.

## Before you start
- Identify the exact application, device, or shared resource affected.
- Note whether other teammates are experiencing the same problem.

## Troubleshooting steps
1. Write a concise subject line summarizing the core issue (for example, "External display flickers after docking").
2. In the description, state what you were trying to do, what you expected to happen, and what happened instead.
3. Include the exact time the issue occurred and copy any visible error text verbatim.
4. Choose Impact based on how many people are affected (Low = individual, Medium = team, High = organization-wide).
5. Choose Urgency based on how quickly work is blocked and whether a workaround exists.

## Verify the fix
> Keep passwords, personal identification numbers, and private keys out of ticket descriptions and replies.

Review your ticket summary before submitting to confirm the category, impact, and urgency accurately reflect the request.

## When to escalate
If a High-impact, High-urgency (P1 Critical) outage occurs, submit the ticket immediately and follow up through your team's emergency support contact.`,
  ],
];

try {
  await db.$transaction(
    async (tx) => {
      for (const [i, key] of [
        "admin",
        "tech1",
        "tech2",
        "requester1",
        "requester2",
      ].entries())
        await tx.user.upsert({
          where: { email: key + "@resolveit.example" },
          update: {},
          create: {
            id: uid(1, i),
            name: [
              "Avery Vale",
              "Rowan Finch",
              "Casey Reed",
              "Morgan Lane",
              "Jules Park",
            ][i],
            email: key + "@resolveit.example",
            passwordHash: hash,
            role: i === 0 ? "ADMIN" : i < 3 ? "TECHNICIAN" : "REQUESTER",
          },
        });
      for (const [i, [name, description]] of categories.entries())
        await tx.category.upsert({
          where: { id: uid(2, i) },
          update: {},
          create: { id: uid(2, i), name, description },
        });
      for (const [i, subject] of subjects.entries()) {
        if (await tx.ticket.count({ where: { id: uid(3, i) } })) continue;
        const status = states[i],
          impact = levels[i % 3],
          urgency = levels[Math.floor(i / 3) % 3],
          done = ["RESOLVED", "CLOSED"].includes(status);
        const createdAt = new Date(Date.now() - (14 - i) * 43200000 - 1800000);
        const assigned = status !== "OPEN" || i === 11;
        const ticket = await tx.ticket.create({
          data: {
            id: uid(3, i),
            subject,
            description:
              "In the training workspace, this issue interrupts the usual workflow: " +
              subject.toLowerCase() +
              ". Please help identify the next step.",
            status,
            impact,
            urgency,
            priority: priority(impact, urgency),
            categoryId: uid(2, i % 6),
            requesterId: uid(1, 3 + (i % 2)),
            assigneeId: assigned ? uid(1, 1 + (i % 2)) : null,
            createdAt,
            updatedAt: new Date(createdAt.getTime() + 900000),
            resolutionSummary: done
              ? "The technician corrected the configuration and verified normal operation with the requester."
              : null,
            resolvedAt: done ? new Date(createdAt.getTime() + 600000) : null,
            closedAt:
              status === "CLOSED"
                ? new Date(createdAt.getTime() + 900000)
                : null,
          },
        });
        await tx.ticketEvent.create({
          data: {
            ticketId: ticket.id,
            actorId: ticket.requesterId,
            eventType: "Created",
            createdAt,
          },
        });
        if (assigned) {
          await tx.ticketEvent.create({
            data: {
              ticketId: ticket.id,
              actorId: uid(1, 0),
              eventType: "Assigned",
              newValue: { assigneeId: ticket.assigneeId },
              createdAt: new Date(createdAt.getTime() + 1000),
            },
          });
          const steps: Status[] =
            status === "OPEN"
              ? []
              : status === "IN_PROGRESS"
                ? ["IN_PROGRESS"]
                : status === "PENDING"
                  ? ["IN_PROGRESS", "PENDING"]
                  : status === "RESOLVED"
                    ? ["IN_PROGRESS", "RESOLVED"]
                    : ["IN_PROGRESS", "RESOLVED", "CLOSED"];
          let prev: Status = "OPEN";
          for (const [j, next] of steps.entries()) {
            await tx.ticketEvent.create({
              data: {
                ticketId: ticket.id,
                actorId: ticket.assigneeId!,
                eventType: "Status changed",
                oldValue: { status: prev },
                newValue: {
                  status: next,
                  ...(next === "RESOLVED"
                    ? { resolutionSummary: ticket.resolutionSummary }
                    : next === "PENDING"
                      ? {
                          reason:
                            "Waiting for a suitable time to verify the issue.",
                        }
                      : {}),
                },
                createdAt: new Date(createdAt.getTime() + (j + 1) * 300000),
              },
            });
            prev = next;
          }
          await tx.ticketComment.create({
            data: {
              ticketId: ticket.id,
              authorId: ticket.assigneeId!,
              visibility: "PUBLIC",
              body: "I have reviewed your request and will follow up here.",
              createdAt: new Date(createdAt.getTime() + 120000),
            },
          });
          if (i % 3 === 1)
            await tx.ticketComment.create({
              data: {
                ticketId: ticket.id,
                authorId: ticket.assigneeId!,
                visibility: "INTERNAL",
                body: "Compare the training device configuration with the support baseline.",
                createdAt: new Date(createdAt.getTime() + 180000),
              },
            });
        }
      }
      for (const [i, [title, body]] of guides.entries())
        await tx.knowledgeArticle.upsert({
          where: { id: uid(4, i) },
          update: {},
          create: {
            id: uid(4, i),
            authorId: uid(1, 1 + (i % 2)),
            categoryId: uid(2, i),
            title,
            body,
            status: "PUBLISHED",
            publishedAt: new Date(),
          },
        });
    },
    { timeout: 60000 },
  );
  console.log("ResolveIT synthetic fixtures ready.");
} finally {
  await db.$disconnect();
}
