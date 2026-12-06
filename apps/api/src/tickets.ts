import { Router } from "express";
import type { Prisma, Ticket, NoticeType } from "@prisma/client";
import { z } from "zod";
import {
  db,
  atomic,
  activeCategory,
  allowed,
  person,
  missing,
  denied,
  conflict,
  invalid,
  page,
  slice,
  audit,
  type Tx,
} from "./core.js";
import {
  ticketInput,
  priority,
  reference,
  mayRead,
  mayEdit,
  staffOn,
  transitions,
  version,
  id,
  pageQuery,
  statuses,
  statusFilters,
  statusGroups,
  priorities,
  textField,
  type Actor,
} from "../../../packages/shared/src/domain.js";

export const brief = {
  id: true,
  ticketNumber: true,
  subject: true,
  category: { select: { id: true, name: true } },
  impact: true,
  urgency: true,
  priority: true,
  createdAt: true,
} as const;
export const summary = {
  ...brief,
  status: true,
  assignee: { select: person },
  updatedAt: true,
  archivedAt: true,
} as const;
export function dto<T extends { ticketNumber: bigint }>(row: T) {
  const { ticketNumber, ...fields } = row;
  return { ...fields, reference: reference(ticketNumber) };
}
export function visible(a: Actor): Prisma.TicketWhereInput {
  if (a.role === "ADMIN") return {};
  return {
    archivedAt: null,
    OR: [
      { requesterId: a.id },
      ...(a.role === "TECHNICIAN" ? [{ assigneeId: a.id }] : []),
    ],
  };
}
export const queueWhere = (a: Actor): Prisma.TicketWhereInput => ({
  assigneeId: null,
  status: "OPEN",
  archivedAt: null,
  requesterId: { not: a.id },
});
async function read(tx: Tx, a: Actor, key: string) {
  const t = await tx.ticket.findUnique({ where: { id: key } });
  if (!t || !mayRead(a, t)) missing();
  return t;
}
async function update(
  tx: Tx,
  t: Ticket,
  data: Prisma.TicketUncheckedUpdateManyInput,
  expected: number,
) {
  const result = await tx.ticket.updateMany({
    where: { id: t.id, version: expected },
    data: { ...data, version: { increment: 1 } },
  });
  if (result.count !== 1) conflict();
}
function event(
  tx: Tx,
  ticketId: string,
  actorId: string,
  eventType: string,
  oldValue?: Prisma.InputJsonObject,
  newValue?: Prisma.InputJsonObject,
) {
  return tx.ticketEvent.create({
    data: { ticketId, actorId, eventType, oldValue, newValue },
  });
}
async function notify(
  tx: Tx,
  t: Ticket,
  a: Actor,
  type: NoticeType,
  message: string,
  recipients: (string | null)[],
) {
  const ids = [
    ...new Set(recipients.filter((u): u is string => !!u && u !== a.id)),
  ];
  if (ids.length)
    await tx.notification.createMany({
      data: ids.map((userId) => ({
        ticketId: t.id,
        userId,
        type,
        message: reference(t.ticketNumber) + " · " + message,
      })),
    });
}
async function eligible(tx: Tx, userId: string) {
  const u = await tx.user.findUnique({
    where: { id: userId },
    select: { role: true, isActive: true },
  });
  if (!u?.isActive || u.role !== "TECHNICIAN")
    invalid("Choose an active technician.");
}
export const tickets = Router();
const listQuery = pageQuery
  .extend({
    q: textField(0, 150).optional(),
    status: z.enum(statusFilters).optional(),
    priority: z.enum(priorities).optional(),
    categoryId: id.optional(),
    assigneeId: z.union([id, z.literal("none")]).optional(),
    scope: z
      .enum(["default", "mine", "assigned", "queue", "archived"])
      .default("default"),
    sort: z.enum(["newest", "oldest", "priority", "updated"]).default("newest"),
  })
  .strict();
tickets.get("/", async (req, res) => {
  const a = res.locals.actor,
    q = listQuery.parse(req.query);
  if (
    (q.scope === "archived" && a.role !== "ADMIN") ||
    (["assigned", "queue"].includes(q.scope) && a.role === "REQUESTER") ||
    (q.assigneeId && a.role === "REQUESTER")
  )
    denied();
  const scope: Prisma.TicketWhereInput =
    q.scope === "queue"
      ? queueWhere(a)
      : q.scope === "mine"
        ? { requesterId: a.id }
        : q.scope === "assigned" ||
            (q.scope === "default" && a.role === "TECHNICIAN")
          ? { assigneeId: a.id }
          : visible(a);
  const digits = q.q?.match(/^(?:RIT-)?(\d{1,18})$/i)?.[1];
  const where: Prisma.TicketWhereInput = {
    AND: [
      scope,
      {
        archivedAt: q.scope === "archived" ? { not: null } : null,
        status:
          q.status === "OPEN_WORK" || q.status === "COMPLETED"
            ? { in: statusGroups[q.status] }
            : q.status,
        priority: q.priority,
        categoryId: q.categoryId,
        assigneeId: q.assigneeId === "none" ? null : q.assigneeId,
      },
      q.q
        ? {
            OR: [
              { subject: { contains: q.q, mode: "insensitive" } },
              ...(digits ? [{ ticketNumber: BigInt(digits) }] : []),
            ],
          }
        : {},
    ],
  };
  const orderBy: Prisma.TicketOrderByWithRelationInput =
    q.sort === "priority"
      ? { priority: "asc" }
      : q.sort === "updated"
        ? { updatedAt: "desc" }
        : { createdAt: q.sort === "oldest" ? "asc" : "desc" };
  const [rows, total] = await db.$transaction([
    db.ticket.findMany({
      where,
      select: q.scope === "queue" ? brief : summary,
      orderBy: [orderBy, { ticketNumber: "desc" }],
      ...slice(q),
    }),
    db.ticket.count({ where }),
  ]);
  res.json(page(rows.map(dto), total, q));
});
tickets.post("/", async (req, res) => {
  const data = ticketInput.parse(req.body),
    a = res.locals.actor;
  const created = await atomic(req, async (tx) => {
    await activeCategory(tx, data.categoryId);
    const row = await tx.ticket.create({
      data: {
        ...data,
        priority: priority(data.impact, data.urgency),
        requesterId: a.id,
      },
      select: summary,
    });
    await event(tx, row.id, a.id, "Created");
    return dto(row);
  });
  res.status(201).json({ data: created });
});
tickets.param("id", (_req, _res, next, value) => {
  id.parse(value);
  next();
});
tickets.get("/:id", async (req, res) => {
  const a = res.locals.actor;
  const row = await db.ticket.findFirst({
    where: { id: req.params.id, ...visible(a) },
    select: {
      ...summary,
      description: true,
      requesterId: true,
      assigneeId: true,
      categoryId: true,
      requester: { select: person },
      version: true,
      resolutionSummary: true,
      resolvedAt: true,
      closedAt: true,
    },
  });
  if (!row) missing();
  res.json({
    data: {
      ...dto(row),
      permissions: {
        edit: mayEdit(a, row),
        internal: staffOn(a, row),
        transitions: transitions(a, row),
      },
    },
  });
});
tickets.patch("/:id", async (req, res) => {
  const { version: v, ...changes } = ticketInput
    .partial()
    .extend({ version })
    .strict()
    .parse(req.body);
  if (!Object.keys(changes).length) invalid("Choose fields to edit.");
  const a = res.locals.actor;
  await atomic(req, async (tx) => {
    const t = await read(tx, a, req.params.id as string);
    if (!mayEdit(a, t)) denied();
    if (changes.categoryId && changes.categoryId !== t.categoryId)
      await activeCategory(tx, changes.categoryId);
    const next = priority(
      changes.impact ?? t.impact,
      changes.urgency ?? t.urgency,
    );
    await update(tx, t, { ...changes, priority: next }, v);
    const before = Object.fromEntries(
      Object.keys(changes).map((k) => [k, t[k as keyof typeof changes]]),
    );
    await event(tx, t.id, a.id, "Fields updated", before, changes);
    if (next !== t.priority)
      await event(
        tx,
        t.id,
        a.id,
        "Priority changed",
        { priority: t.priority },
        { priority: next },
      );
  });
  res.json({ data: { updated: true } });
});
tickets.post("/:id/claim", allowed("TECHNICIAN"), async (req, res) => {
  z.object({}).strict().parse(req.body);
  const a = res.locals.actor;
  await atomic(req, async (tx) => {
    const t = await tx.ticket.findUnique({
      where: { id: req.params.id as string },
    });
    if (!t) missing();
    if (t.requesterId === a.id) denied();
    if (t.status !== "OPEN" || t.assigneeId || t.archivedAt)
      conflict("The ticket is no longer available to claim.");
    await update(tx, t, { assigneeId: a.id }, t.version);
    await event(tx, t.id, a.id, "Assigned", undefined, { assignee: a.name });
    await notify(tx, t, a, "ASSIGNMENT", "A technician claimed your ticket.", [
      t.requesterId,
    ]);
  });
  res.json({ data: { claimed: true } });
});
tickets.patch("/:id/assignment", allowed("ADMIN"), async (req, res) => {
  const data = z
      .object({ assigneeId: id.nullable(), version })
      .strict()
      .parse(req.body),
    a = res.locals.actor;
  await atomic(req, async (tx) => {
    const t = await read(tx, a, req.params.id as string);
    if (t.archivedAt || t.status === "CLOSED")
      conflict("Closed tickets are read-only.");
    if (!data.assigneeId && t.status !== "OPEN")
      invalid("Only open tickets may be unassigned.");
    if (data.assigneeId === t.requesterId)
      invalid("The requester cannot be the assigned technician.");
    if (data.assigneeId) await eligible(tx, data.assigneeId);
    if (t.assigneeId === data.assigneeId)
      conflict("Assignment is already up to date.");
    await update(tx, t, { assigneeId: data.assigneeId }, data.version);
    await event(
      tx,
      t.id,
      a.id,
      "Assignment changed",
      { assigneeId: t.assigneeId },
      { assigneeId: data.assigneeId },
    );
    await audit(tx, a.id, "Assignment changed", "Ticket", t.id);
    await notify(tx, t, a, "ASSIGNMENT", "Ticket assignment changed.", [
      data.assigneeId,
      t.requesterId,
    ]);
  });
  res.json({ data: { updated: true } });
});
tickets.post("/:id/transition", async (req, res) => {
  const data = z
      .object({
        status: z.enum(statuses),
        reason: textField(1, 3000).optional(),
        resolutionSummary: textField(1, 3000).optional(),
        version,
      })
      .strict()
      .parse(req.body),
    a = res.locals.actor;
  await atomic(req, async (tx) => {
    const t = await read(tx, a, req.params.id as string);
    if (!staffOn(a, t) && !(a.id === t.requesterId && t.status === "RESOLVED"))
      denied();
    if (!transitions(a, t).includes(data.status))
      invalid("This transition is unavailable.");
    if (data.status === "IN_PROGRESS") await eligible(tx, t.assigneeId!);
    if (
      (data.status === "PENDING" ||
        (t.status === "RESOLVED" && data.status === "IN_PROGRESS")) &&
      !data.reason
    )
      invalid("Enter a reason for this transition.");
    if (data.status === "RESOLVED" && !data.resolutionSummary)
      invalid("Enter a resolution summary.");
    await update(
      tx,
      t,
      {
        status: data.status,
        resolvedAt:
          data.status === "RESOLVED"
            ? new Date()
            : data.status === "IN_PROGRESS"
              ? null
              : t.resolvedAt,
        resolutionSummary:
          data.status === "RESOLVED"
            ? data.resolutionSummary
            : data.status === "IN_PROGRESS"
              ? null
              : t.resolutionSummary,
        closedAt: data.status === "CLOSED" ? new Date() : null,
      },
      data.version,
    );
    await event(
      tx,
      t.id,
      a.id,
      "Status changed",
      { status: t.status, resolutionSummary: t.resolutionSummary },
      {
        status: data.status,
        ...(data.reason ? { reason: data.reason } : {}),
        ...(data.resolutionSummary
          ? { resolutionSummary: data.resolutionSummary }
          : {}),
      },
    );
    await notify(
      tx,
      t,
      a,
      "STATUS",
      "Status changed to " + data.status.toLowerCase().replace("_", " ") + ".",
      [t.assigneeId, t.requesterId],
    );
  });
  res.json({ data: { updated: true } });
});
for (const action of ["archive", "restore"] as const)
  tickets.post("/:id/" + action, allowed("ADMIN"), async (req, res) => {
    const data = z.object({ version }).strict().parse(req.body),
      a = res.locals.actor;
    await atomic(req, async (tx) => {
      const t = await read(tx, a, req.params.id as string);
      if (
        t.status !== "CLOSED" ||
        Boolean(t.archivedAt) !== (action === "restore")
      )
        conflict("This archive action is unavailable.");
      await update(
        tx,
        t,
        { archivedAt: action === "archive" ? new Date() : null },
        data.version,
      );
      await event(
        tx,
        t.id,
        a.id,
        action === "archive" ? "Archived" : "Restored",
      );
      await audit(tx, a.id, action, "Ticket", t.id);
    });
    res.json({ data: { updated: true } });
  });
tickets.post("/:id/comments", async (req, res) => {
  const input = z
      .object({
        body: textField(1, 3000),
        visibility: z.enum(["PUBLIC", "INTERNAL"]).default("PUBLIC"),
      })
      .strict()
      .parse(req.body),
    a = res.locals.actor;
  const row = await atomic(req, async (tx) => {
    const t = await read(tx, a, req.params.id as string);
    if (t.archivedAt || t.status === "CLOSED")
      conflict("This ticket is read-only.");
    if (input.visibility === "INTERNAL" && !staffOn(a, t)) denied();
    const result = await tx.ticketComment.create({
      data: { ...input, ticketId: t.id, authorId: a.id },
      select: { id: true },
    });
    if (input.visibility === "PUBLIC")
      await notify(tx, t, a, "REPLY", "A public reply was added.", [
        t.requesterId,
        t.assigneeId,
      ]);
    return result;
  });
  res.status(201).json({ data: row });
});
for (const resource of ["comments", "events"] as const)
  tickets.get("/:id/" + resource, async (req, res) => {
    const q = pageQuery
        .extend({ visibility: z.enum(["PUBLIC", "INTERNAL"]).optional() })
        .strict()
        .parse(req.query),
      a = res.locals.actor;
    const result = await atomic(req, async (tx) => {
      const t = await read(tx, a, req.params.id as string);
      if (q.visibility === "INTERNAL" && !staffOn(a, t)) denied();
      const where = {
          ticketId: t.id,
          visibility: staffOn(a, t) ? q.visibility : ("PUBLIC" as const),
        },
        orderBy = { createdAt: "desc" as const };
      if (resource === "comments")
        return page(
          await tx.ticketComment.findMany({
            where,
            orderBy: [orderBy, { id: "desc" }],
            ...slice(q),
            select: {
              id: true,
              body: true,
              visibility: true,
              author: { select: person },
              createdAt: true,
            },
          }),
          await tx.ticketComment.count({ where }),
          q,
        );
      return page(
        await tx.ticketEvent.findMany({
          where,
          orderBy: [orderBy, { id: "desc" }],
          ...slice(q),
          select: {
            id: true,
            eventType: true,
            actor: { select: person },
            oldValue: true,
            newValue: true,
            createdAt: true,
          },
        }),
        await tx.ticketEvent.count({ where }),
        q,
      );
    });
    res.json(result);
  });
