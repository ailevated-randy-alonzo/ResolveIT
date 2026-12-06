import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import {
  db,
  atomic,
  allowed,
  person,
  publicUser,
  missing,
  denied,
  conflict,
  page,
  slice,
  audit,
  activeCategory,
} from "./core.js";
import {
  id,
  pageQuery,
  roles,
  textField,
  articleInput,
  type Actor,
} from "../../../packages/shared/src/domain.js";

export const management = Router();
const search = textField(0, 150).optional();
const changed = (data: object) => Object.keys(data).length > 0;
management.get("/categories", async (req, res) => {
  const q = pageQuery
    .extend({
      inactive: z.enum(["true", "false"]).optional(),
      active: z.enum(["true", "false"]).optional(),
      q: search,
    })
    .strict()
    .parse(req.query);
  if (
    (q.inactive === "true" || q.active === "false") &&
    res.locals.actor.role !== "ADMIN"
  )
    denied();
  const where = {
    isActive:
      q.active !== undefined
        ? q.active === "true"
        : q.inactive === "true"
          ? undefined
          : true,
    name: { contains: q.q, mode: "insensitive" as const },
  };
  res.json(
    page(
      await db.category.findMany({
        where,
        orderBy: { name: "asc" },
        ...slice(q),
      }),
      await db.category.count({ where }),
      q,
    ),
  );
});
management.post("/categories", allowed("ADMIN"), async (req, res) => {
  const data = z
    .object({
      name: textField(2, 80),
      description: textField(0, 500).optional(),
    })
    .strict()
    .parse(req.body);
  const result = await atomic(req, async (tx) => {
    const row = await tx.category.create({ data });
    await audit(
      tx,
      res.locals.actor.id,
      "Category created",
      "Category",
      row.id,
    );
    return row;
  });
  res.status(201).json({ data: result });
});
management.patch("/categories/:id", allowed("ADMIN"), async (req, res) => {
  const key = id.parse(req.params.id),
    data = z
      .object({
        name: textField(2, 80).optional(),
        description: textField(0, 500).optional(),
        isActive: z.boolean().optional(),
      })
      .strict()
      .refine(changed)
      .parse(req.body);
  const result = await atomic(req, async (tx) => {
    const row = await tx.category.update({ where: { id: key }, data });
    await audit(
      tx,
      res.locals.actor.id,
      "Category updated",
      "Category",
      key,
      data,
    );
    return row;
  });
  res.json({ data: result });
});
management.get("/users", allowed("ADMIN"), async (req, res) => {
  const q = pageQuery
    .extend({
      q: search,
      role: z.enum(roles).optional(),
      active: z.enum(["true", "false"]).optional(),
    })
    .strict()
    .parse(req.query);
  const contains = { contains: q.q, mode: "insensitive" as const };
  const where = {
    role: q.role,
    isActive: q.active === undefined ? undefined : q.active === "true",
    ...(q.q ? { OR: [{ email: contains }, { name: contains }] } : {}),
  };
  res.json(
    page(
      await db.user.findMany({
        where,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        ...slice(q),
        select: publicUser,
      }),
      await db.user.count({ where }),
      q,
    ),
  );
});
management.patch("/users/:id", allowed("ADMIN"), async (req, res) => {
  const key = id.parse(req.params.id),
    a = res.locals.actor,
    data = z
      .object({
        role: z.enum(roles).optional(),
        isActive: z.boolean().optional(),
      })
      .strict()
      .refine(changed)
      .parse(req.body);
  const result = await atomic(req, async (tx) => {
    const user = await tx.user.findUnique({ where: { id: key } });
    if (!user) missing();
    const removes =
      data.isActive === false ||
      (data.role !== undefined && data.role !== user.role);
    if (removes && a.id === key)
      conflict("You cannot disable or demote your own administrator account.");
    if (
      user.isActive &&
      user.role === "ADMIN" &&
      removes &&
      (await tx.user.count({ where: { isActive: true, role: "ADMIN" } })) <= 1
    )
      conflict("Keep at least one active administrator.");
    if (
      user.role === "TECHNICIAN" &&
      removes &&
      (await tx.ticket.count({
        where: {
          assigneeId: key,
          status: { in: ["OPEN", "IN_PROGRESS", "PENDING"] },
        },
      }))
    )
      conflict("Reassign unresolved tickets before changing this technician.");
    if (
      user.role === (data.role ?? user.role) &&
      user.isActive === (data.isActive ?? user.isActive)
    )
      return tx.user.findUniqueOrThrow({
        where: { id: key },
        select: publicUser,
      });
    const row = await tx.user.update({
      where: { id: key },
      data: { ...data, sessionVersion: { increment: 1 } },
      select: publicUser,
    });
    await audit(tx, a.id, "User access updated", "User", key, {
      previousRole: user.role,
      previousActive: user.isActive,
      ...data,
    });
    return row;
  });
  res.json({ data: result });
});
management.get("/audit-logs", allowed("ADMIN"), async (req, res) => {
  const q = pageQuery
    .extend({
      q: search,
      targetType: z.enum(["Ticket", "User", "Category", "Article"]).optional(),
    })
    .strict()
    .parse(req.query);

  const where = {
    targetType: q.targetType,
    OR: q.q
      ? [
          { action: { contains: q.q, mode: "insensitive" as const } },
          { actor: { name: { contains: q.q, mode: "insensitive" as const } } },
        ]
      : undefined,
  };

  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      ...slice(q),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        actor: { select: person },
        action: true,
        targetType: true,
        targetId: true,
        metadata: true,
        createdAt: true,
      },
    }),
    db.auditLog.count({ where }),
  ]);

  const ids = (type: string) =>
    [...new Set(rows.filter((row) => row.targetType === type)
      .map((row) => row.targetId))];

  const [tickets, users, categories, articles] = await Promise.all([
    db.ticket.findMany({
      where: { id: { in: ids("Ticket") } },
      select: { id: true, ticketNumber: true },
    }),
    db.user.findMany({
      where: { id: { in: ids("User") } },
      select: { id: true, name: true },
    }),
    db.category.findMany({
      where: { id: { in: ids("Category") } },
      select: { id: true, name: true },
    }),
    db.knowledgeArticle.findMany({
      where: { id: { in: ids("Article") } },
      select: { id: true, title: true },
    }),
  ]);

  const labels = new Map<string, string>();

  for (const row of tickets)
    labels.set("Ticket:" + row.id,
      "RIT-" + String(row.ticketNumber).padStart(6, "0"));

  for (const row of users)
    labels.set("User:" + row.id, row.name);

  for (const row of categories)
    labels.set("Category:" + row.id, row.name);

  for (const row of articles)
    labels.set("Article:" + row.id, row.title);

  res.json(page(
    rows.map((row) => ({
      ...row,
      targetLabel:
        labels.get(row.targetType + ":" + row.targetId) ?? null,
    })),
    total,
    q,
  ));
});

function articleExcerpt(body: string, maxLength = 180): string {
  const clean = body
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^#{1,6}\s+/, "")
        .replace(/^>\s+/, "")
        .replace(/^[-*]\s+/, "")
        .replace(/^\d+\.\s+/, "")
        .replace(/`([^`]+)`/g, "$1")
        .trim(),
    )
    .filter(
      (line) =>
        line.length > 0 &&
        !/^(symptoms|before you start|prerequisites|troubleshooting steps|verify the fix|when to escalate)$/i.test(
          line,
        ),
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  const characters = Array.from(clean);

  if (characters.length <= maxLength) return clean;

  const prefix = characters.slice(0, maxLength - 1).join("");
  const boundary = prefix.lastIndexOf(" ");
  const shortened =
    boundary >= prefix.length * 0.7
      ? prefix.slice(0, boundary)
      : prefix;

  return shortened.trimEnd() + "\u2026";
}

const articleBrief = {
  id: true,
  title: true,
  category: { select: person },
  author: { select: person },
  status: true,
  publishedAt: true,
  updatedAt: true,
} as const;
const articleSelect = {
  ...articleBrief,
  body: true,
  categoryId: true,
  authorId: true,
} as const;
const draftScope = (a: Actor): Prisma.KnowledgeArticleWhereInput =>
  a.role === "ADMIN" ? {} : { authorId: a.id };
const readable = (a: Actor): Prisma.KnowledgeArticleWhereInput => ({
  OR: [
    { status: "PUBLISHED" },
    ...(a.role === "REQUESTER" ? [] : [draftScope(a)]),
  ],
});
management.get("/articles", async (req, res) => {
  const a = res.locals.actor,
    q = pageQuery
      .extend({
        q: search,
        categoryId: id.optional(),
        scope: z.enum(["published", "drafts"]).default("published"),
      })
      .strict()
      .parse(req.query);
  if (q.scope === "drafts" && a.role === "REQUESTER") denied();
  const where: Prisma.KnowledgeArticleWhereInput = {
    ...(q.scope === "drafts" ? draftScope(a) : {}),
    status: q.scope === "drafts" ? "DRAFT" : "PUBLISHED",
    categoryId: q.categoryId,
    ...(q.q
      ? {
          OR: [
            { title: { contains: q.q, mode: "insensitive" } },
            { body: { contains: q.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  res.json(
    page(
      (
        await db.knowledgeArticle.findMany({
          where,
          select: { ...articleBrief, body: true },
          ...slice(q),
          orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        })
      ).map(({ body, ...article }) => ({
        ...article,
        excerpt: articleExcerpt(body),
      })),
      await db.knowledgeArticle.count({ where }),
      q,
    ),
  );
});
management.get("/articles/:id", async (req, res) => {
  const row = await db.knowledgeArticle.findFirst({
    where: { id: id.parse(req.params.id), ...readable(res.locals.actor) },
    select: articleSelect,
  });
  if (!row) missing();
  res.json({ data: row });
});
management.post(
  "/articles",
  allowed("ADMIN", "TECHNICIAN"),
  async (req, res) => {
    const data = articleInput.parse(req.body),
      a = res.locals.actor;
    const row = await atomic(req, async (tx) => {
      await activeCategory(tx, data.categoryId);
      const row = await tx.knowledgeArticle.create({
        data: { ...data, authorId: a.id },
        select: articleSelect,
      });
      await audit(tx, a.id, "Draft created", "Article", row.id);
      return row;
    });
    res.status(201).json({ data: row });
  },
);
for (const action of ["edit", "publish", "unpublish", "delete"] as const) {
  const method =
    action === "edit" ? "patch" : action === "delete" ? "delete" : "post";
  management[method](
    "/articles/:id" +
      (["publish", "unpublish"].includes(action) ? "/" + action : ""),
    allowed("TECHNICIAN", "ADMIN"),
    async (req, res) => {
      const key = id.parse(req.params.id),
        a = res.locals.actor;
      const input =
        action === "edit"
          ? articleInput.partial().refine(changed).parse(req.body)
          : z.object({}).strict().parse(req.body);
      await atomic(req, async (tx) => {
        const row = await tx.knowledgeArticle.findFirst({
          where: { id: key, ...draftScope(a) },
        });
        if (!row) missing();
        if (
          action === "unpublish"
            ? row.status !== "PUBLISHED"
            : row.status !== "DRAFT"
        )
          conflict(
            "Unpublish an article before editing or deleting it. Only drafts can be published.",
          );
        if (action === "delete")
          await tx.knowledgeArticle.delete({ where: { id: key } });
        else if (action === "edit") {
          const changes = articleInput.partial().parse(input);
          if (changes.categoryId && changes.categoryId !== row.categoryId)
            await activeCategory(tx, changes.categoryId);
          await tx.knowledgeArticle.update({
            where: { id: key },
            data: changes,
          });
        } else
          await tx.knowledgeArticle.update({
            where: { id: key },
            data: {
              status: action === "publish" ? "PUBLISHED" : "DRAFT",
              publishedAt: action === "publish" ? new Date() : null,
            },
          });
        await audit(tx, a.id, "Article " + action, "Article", key);
      });
      if (action === "delete") res.status(204).end();
      else res.json({ data: { updated: true } });
    },
  );
}
