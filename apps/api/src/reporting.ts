import { z } from "zod";
import { Router } from "express";
import { Prisma } from "@prisma/client";
import { db, atomic, missing, page, slice } from "./core.js";
import { dto, summary, queueWhere, visible } from "./tickets.js";
import {
  id,
  pageQuery,
  priorities,
  statuses,
} from "../../../packages/shared/src/domain.js";
export const reporting = Router();
reporting.get("/dashboard", async (_req, res) => {
  const a = res.locals.actor;
  const scope =
    a.role === "ADMIN"
      ? {}
      : a.role === "TECHNICIAN"
        ? { assigneeId: a.id }
        : { requesterId: a.id };
  const where = { ...scope, archivedAt: null };
  const guard =
    a.role === "ADMIN"
      ? Prisma.empty
      : a.role === "TECHNICIAN"
        ? Prisma.sql`AND "assigneeId" = ${a.id}::uuid`
        : Prisma.sql`AND "requesterId" = ${a.id}::uuid`;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const start = new Date(today.getTime() - 6 * 86400000);
  const [status, byPriority, recent, queue, days] = await db.$transaction(
    [
      db.ticket.groupBy({
        by: ["status"],
        where,
        orderBy: { status: "asc" },
        _count: true,
      }),
      db.ticket.groupBy({
        by: ["priority"],
        where,
        orderBy: { priority: "asc" },
        _count: true,
      }),
      db.ticket.findMany({
        where,
        select: summary,
        orderBy: [{ createdAt: "desc" }, { ticketNumber: "desc" }],
        take: 6,
      }),
      db.ticket.count({ where: queueWhere(a) }),
      db.$queryRaw<
        { day: string; count: number }[]
      >`SELECT to_char("createdAt" AT TIME ZONE 'UTC','YYYY-MM-DD') AS day,count(*)::int AS count FROM tickets WHERE "archivedAt" IS NULL AND "createdAt">=${start} ${guard} GROUP BY 1`,
    ],
    { isolationLevel: "RepeatableRead" },
  );
  res.json({
    data: {
      status: Object.fromEntries(
        statuses.map((s) => [
          s,
          status.find((x) => x.status === s)?._count ?? 0,
        ]),
      ),
      priority: Object.fromEntries(
        priorities.map((s) => [
          s,
          byPriority.find((x) => x.priority === s)?._count ?? 0,
        ]),
      ),
      recent: recent.map(dto),
      activity: Array.from({ length: 7 }, (_, i) => {
        const day = new Date(start.getTime() + i * 86400000)
          .toISOString()
          .slice(0, 10);
        return { day, count: days.find((x) => x.day === day)?.count ?? 0 };
      }),
      ...(a.role === "TECHNICIAN" ? { unassigned: queue } : {}),
    },
  });
});
reporting.get("/notifications", async (req, res) => {
  const q = pageQuery.strict().parse(req.query),
    a = res.locals.actor,
    where = { userId: a.id, ticket: visible(a) };
  const [rows, total, unread] = await db.$transaction([
    db.notification.findMany({
      where,
      ...slice(q),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        ticketId: true,
        message: true,
        readAt: true,
        createdAt: true,
      },
    }),
    db.notification.count({ where }),
    db.notification.count({ where: { ...where, readAt: null } }),
  ]);
  res.json({ ...page(rows, total, q), unread });
});
reporting.patch("/notifications/:id/read", async (req, res) => {
  z.object({}).strict().parse(req.body);
  const a = res.locals.actor;
  const result = await atomic(req, (tx) =>
    tx.notification.updateMany({
      where: { id: id.parse(req.params.id), userId: a.id, ticket: visible(a) },
      data: { readAt: new Date() },
    }),
  );
  if (!result.count) missing();
  res.json({ data: { read: true } });
});
reporting.post("/notifications/read-all", async (req, res) => {
  z.object({}).strict().parse(req.body);
  const a = res.locals.actor;
  const result = await atomic(req, (tx) =>
    tx.notification.updateMany({
      where: { userId: a.id, ticket: visible(a), readAt: null },
      data: { readAt: new Date() },
    }),
  );
  res.json({ data: { count: result.count } });
});
