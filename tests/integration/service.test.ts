import { beforeAll, afterAll, describe, it, expect } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { connectDatabase } from "../../apps/api/src/database";
import { type Role } from "@prisma/client";
import { app } from "../../apps/api/src/app";
import { db, pool } from "../../apps/api/src/core";
import { store } from "../../apps/api/src/auth";
const root = "/api/v1",
  run = randomUUID().slice(0, 8),
  pass = process.env.DEMO_PASSWORD!;
if (
  process.env.NODE_ENV !== "test" ||
  new URL(process.env.DATABASE_URL!).pathname !== "/resolveit_test"
)
  throw Error("Isolated test database required.");
function client() {
  const agent = request.agent(app);
  let token = "";
  return {
    agent,
    async csrf() {
      const r = await agent.get(root + "/auth/csrf").expect(200);
      token = r.body.data.token;
    },
    async login(email: string, p = pass) {
      await this.csrf();
      const r = await this.send("post", "/auth/login", { email, password: p });
      expect(r.status, r.text).toBe(200);
      token = r.body.data.csrf;
    },
    get: (path: string) => agent.get(root + path),
    async send(
      method: "post" | "patch" | "delete",
      path: string,
      body: object = {},
    ) {
      return agent[method](root + path)
        .set("X-CSRF-Token", token)
        .send(body);
    },
  };
}
const owner = client(),
  stranger = client(),
  tech = client(),
  otherTech = client(),
  admin = client();
const mail = (key: string) => key + "-" + run + "@checks.example";
let cat = "",
  techId = "",
  otherTechId = "",
  ownerId = "";
const ticketBody = () => ({
  subject: "Training request " + run,
  description: "A synthetic workflow requires assistance.",
  categoryId: cat,
  impact: "HIGH",
  urgency: "MEDIUM",
});
async function create(c = owner) {
  const r = await c.send("post", "/tickets", ticketBody());
  expect(r.status, r.text).toBe(201);
  return r.body.data.id as string;
}
async function version(c: ReturnType<typeof client>, id: string) {
  return (await c.get("/tickets/" + id).expect(200)).body.data
    .version as number;
}
async function change(
  c: ReturnType<typeof client>,
  id: string,
  status: string,
  extra: object = {},
) {
  return c.send("post", "/tickets/" + id + "/transition", {
    version: await version(c, id),
    status,
    ...extra,
  });
}
beforeAll(async () => {
  const hash = await bcrypt.hash(pass, 12);
  for (const [key, role, c] of [
    ["owner", "REQUESTER", owner],
    ["stranger", "REQUESTER", stranger],
    ["tech", "TECHNICIAN", tech],
    ["other", "TECHNICIAN", otherTech],
    ["admin", "ADMIN", admin],
  ] as const) {
    const row = await db.user.create({
      data: {
        name: "Check " + key,
        email: mail(key),
        role,
        passwordHash: hash,
      },
    });
    if (key === "tech") techId = row.id;
    if (key === "owner") ownerId = row.id;
    if (key === "other") otherTechId = row.id;
    await c.login(row.email);
  }
  cat = (await db.category.findFirstOrThrow({ where: { isActive: true } })).id;
}, 60000);
afterAll(async () => {
  await store.close();
  await pool.end();
  await db.$disconnect();
});
describe("PostgreSQL service desk", () => {
  it("Requires session, CSRF, same origin and strict request bodies", async () => {
    await request(app)
      .get(root + "/tickets")
      .expect(401);
    await request(app)
      .post(root + "/auth/register")
      .send({})
      .expect(403);
    await admin.agent
      .post(root + "/tickets")
      .set("Origin", "https://unrelated.example")
      .send({})
      .expect(403);
    expect(
      (
        await owner.send("post", "/tickets", {
          ...ticketBody(),
          requesterId: techId,
        })
      ).status,
    ).toBe(422);
    await owner.get("/users").expect(403);
    expect(
      (
        await owner.send("patch", "/auth/profile", {
          name: "Valid name",
          role: "ADMIN",
        })
      ).status,
    ).toBe(422);
    const c = client();
    await c.csrf();
    expect(
      (
        await c.send("post", "/auth/login", {
          email: mail("owner"),
          password: "wrong local password",
        })
      ).status,
    ).toBe(401);
  });
  it("Registers only requesters, normalizes email and rejects duplicates and invalid email", async () => {
    const c = client();
    await c.csrf();
    const body = { name: "Test User", email: mail("new"), password: pass };
    expect(
      (await c.send("post", "/auth/register", { ...body, role: "ADMIN" }))
        .status,
    ).toBe(422);
    expect(
      (await c.send("post", "/auth/register", { ...body, email: "invalid" }))
        .status,
    ).toBe(422);
    const r = await c.send("post", "/auth/register", body);
    expect(r.status).toBe(201);
    expect(r.body.data.role).toBe("REQUESTER");
    expect(r.body.data).not.toHaveProperty("passwordHash");
    expect(
      (
        await c.send("post", "/auth/register", {
          ...body,
          email: body.email.toUpperCase(),
        })
      ).status,
    ).toBe(409);
  });
  it("Persists records across independent connections; scopes search, counts and pagination", async () => {
    const id = await create(),
      path = "/tickets/" + id;
    const second = connectDatabase(process.env.DATABASE_URL!);
    try {
      expect(
        (await second.ticket.findUniqueOrThrow({ where: { id } })).priority,
      ).toBe("P2");
    } finally {
      await second.$disconnect();
    }
    await stranger.get(path).expect(404);
    await tech.get(path).expect(404);
    const list = await owner
      .get("/tickets?q=" + run + "&pageSize=1&sort=oldest")
      .expect(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.meta.total).toBeGreaterThanOrEqual(1);
    expect((await stranger.get("/tickets?q=" + run)).body.meta.total).toBe(0);
    const metrics = (await owner.get("/dashboard").expect(200)).body.data;
    expect(metrics.activity).toHaveLength(7);
    expect(
      Object.values(metrics.status).reduce((a: number, b) => a + Number(b), 0),
    ).toBe(
      await db.ticket.count({
        where: { requesterId: ownerId, archivedAt: null },
      }),
    );
    expect(
      (await owner.send("patch", path, { version: 0, urgency: "HIGH" })).status,
    ).toBe(200);
    expect(
      (await owner.send("patch", path, { version: 0, subject: "Stale edit" }))
        .status,
    ).toBe(409);
    expect((await owner.get(path)).body.data.priority).toBe("P1");
  });
  it("Enforces queue projection and atomic claim with two simultaneous technicians", async () => {
    const id = await create(),
      queue = (
        await tech.get("/tickets?scope=queue&q=" + run + "&pageSize=100")
      ).body.data;
    const preview = queue.find((x: { id: string }) => x.id === id);
    expect(Object.keys(preview).sort()).toEqual(
      [
        "id",
        "subject",
        "reference",
        "category",
        "priority",
        "impact",
        "urgency",
        "createdAt",
      ].sort(),
    );
    const results = await Promise.all(
      [tech, otherTech].map((c) => c.send("post", "/tickets/" + id + "/claim")),
    );
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await db.ticket.findUniqueOrThrow({ where: { id } })).status).toBe(
      "OPEN",
    );
    expect(
      await db.ticketEvent.count({
        where: { ticketId: id, eventType: "Assigned" },
      }),
    ).toBe(1);
    const own = await create(tech);
    expect((await tech.send("post", "/tickets/" + own + "/claim")).status).toBe(
      403,
    );
  });
  it("Checks transitions, notes, assignment, notifications, reopen history and archived writes", async () => {
    const id = await create(),
      path = "/tickets/" + id;
    expect((await change(admin, id, "IN_PROGRESS")).status).toBe(422);
    expect(
      (
        await admin.send("patch", path + "/assignment", {
          assigneeId: ownerId,
          version: 0,
        })
      ).status,
    ).toBe(422);
    expect(
      (
        await admin.send("patch", path + "/assignment", {
          assigneeId: techId,
          version: 0,
        })
      ).status,
    ).toBe(200);
    expect((await change(tech, id, "IN_PROGRESS")).status).toBe(200);
    expect(
      (
        await admin.send("patch", path + "/assignment", {
          assigneeId: null,
          version: await version(admin, id),
        })
      ).status,
    ).toBe(422);
    expect((await change(tech, id, "PENDING")).status).toBe(422);
    expect(
      (await change(tech, id, "PENDING", { reason: "Waiting for owner" }))
        .status,
    ).toBe(200);
    expect(
      (
        await tech.send("post", path + "/comments", {
          body: "Private support detail",
          visibility: "INTERNAL",
        })
      ).status,
    ).toBe(201);
    expect(
      (await tech.send("post", path + "/comments", { body: "Public update" }))
        .status,
    ).toBe(201);
    const publicComments = (await owner.get(path + "/comments")).body;
    expect(publicComments.meta.total).toBe(1);
    expect(JSON.stringify(publicComments)).not.toContain(
      "Private support detail",
    );
    await owner.get(path + "/comments?visibility=INTERNAL").expect(403);
    expect(
      JSON.stringify((await owner.get(path + "/events")).body),
    ).not.toContain("Private support detail");
    expect(
      (
        await owner.send("post", path + "/comments", {
          body: "Note",
          visibility: "INTERNAL",
        })
      ).status,
    ).toBe(403);
    expect((await change(tech, id, "RESOLVED")).status).toBe(422);
    expect(
      (
        await change(tech, id, "RESOLVED", {
          resolutionSummary: "First verified resolution",
        })
      ).status,
    ).toBe(200);
    expect((await change(owner, id, "IN_PROGRESS")).status).toBe(422);
    expect(
      (await change(owner, id, "IN_PROGRESS", { reason: "Issue returned" }))
        .status,
    ).toBe(200);
    expect((await owner.get(path)).body.data.resolutionSummary).toBeNull();
    expect(JSON.stringify((await owner.get(path + "/events")).body)).toContain(
      "First verified resolution",
    );
    expect(
      (await admin.send("patch", "/users/" + techId, { isActive: false }))
        .status,
    ).toBe(409);
    expect(
      (
        await admin.send("patch", path + "/assignment", {
          assigneeId: otherTechId,
          version: await version(admin, id),
        })
      ).status,
    ).toBe(200);
    await tech.get(path).expect(404);
    expect(
      (await tech.get("/notifications")).body.data.some(
        (n: { ticketId: string }) => n.ticketId === id,
      ),
    ).toBe(false);
    expect(
      (
        await change(otherTech, id, "RESOLVED", {
          resolutionSummary: "Verified after restart",
        })
      ).status,
    ).toBe(200);
    expect((await change(owner, id, "CLOSED")).status).toBe(200);
    expect(
      (
        await admin.send("post", path + "/archive", {
          version: await version(admin, id),
        })
      ).status,
    ).toBe(200);
    await owner.get(path).expect(404);
    expect(
      (await admin.send("post", path + "/comments", { body: "Late reply" }))
        .status,
    ).toBe(409);
    expect(
      (
        await admin.send("post", path + "/restore", {
          version: await version(admin, id),
        })
      ).status,
    ).toBe(200);
    await owner.get(path).expect(200);
    const notices = (await owner.get("/notifications")).body;
    expect(notices.unread).toBeGreaterThan(0);
    const notice = notices.data[0].id;
    expect(
      (await stranger.send("patch", "/notifications/" + notice + "/read"))
        .status,
    ).toBe(404);
    expect(
      (await owner.send("patch", "/notifications/" + notice + "/read")).status,
    ).toBe(200);
    await owner.send("post", "/notifications/read-all");
    expect((await owner.get("/notifications")).body.unread).toBe(0);
  }, 30000);
  it("Supports grouped ticket filters while preserving access restrictions", async () => {
    const fixtures = [];

    for (const status of [
      "OPEN",
      "IN_PROGRESS",
      "PENDING",
      "RESOLVED",
      "CLOSED",
    ] as const) {
      const id = await create();

      const path = "/tickets/" + id;

      expect(
        (await admin.send("patch", path + "/assignment", {
          assigneeId: techId,
          version: await version(admin, id),
        })).status,
      ).toBe(200);

      if (status !== "OPEN") {
        expect(
          (await change(tech, id, "IN_PROGRESS")).status,
        ).toBe(200);
      }

      if (status === "PENDING") {
        expect(
          (await change(tech, id, "PENDING", {
            reason: "Waiting for grouped filter fixture",
          })).status,
        ).toBe(200);
      }

      if (status === "RESOLVED" || status === "CLOSED") {
        expect(
          (await change(tech, id, "RESOLVED", {
            resolutionSummary: "Verified grouped filter fixture",
          })).status,
        ).toBe(200);
      }

      if (status === "CLOSED") {
        expect(
          (await change(owner, id, "CLOSED")).status,
        ).toBe(200);
      }

      fixtures.push({ id, status });
    }

    const archived = await create();

    const archivedPath = "/tickets/" + archived;

    expect(
      (await admin.send("patch", archivedPath + "/assignment", {
        assigneeId: techId,
        version: await version(admin, archived),
      })).status,
    ).toBe(200);

    expect(
      (await change(tech, archived, "IN_PROGRESS")).status,
    ).toBe(200);

    expect(
      (await change(tech, archived, "RESOLVED", {
        resolutionSummary: "Verified archive fixture",
      })).status,
    ).toBe(200);

    expect(
      (await change(owner, archived, "CLOSED")).status,
    ).toBe(200);

    expect(
      (await admin.send("post", archivedPath + "/archive", {
        version: await version(admin, archived),
      })).status,
    ).toBe(200);

    const groups = [
      ["OPEN_WORK", ["OPEN", "IN_PROGRESS"]],
      ["COMPLETED", ["RESOLVED", "CLOSED"]],
    ] as const;

    for (const [filter, statuses] of groups) {
      for (const c of [admin, owner, tech]) {
        const response = await c
          .get("/tickets?status=" + filter + "&q=" + run + "&pageSize=100")
          .expect(200);

        const rows = response.body.data as {
          id: string;
          status: string;
        }[];

        expect(
          rows.every((row) =>
            (statuses as readonly string[]).includes(row.status),
          ),
        ).toBe(true);

        for (const fixture of fixtures) {
          expect(rows.some((row) => row.id === fixture.id)).toBe(
            (statuses as readonly string[]).includes(fixture.status),
          );
        }

        expect(rows.some((row) => row.id === archived)).toBe(false);
      }

      const restricted = await stranger
        .get("/tickets?status=" + filter + "&q=" + run)
        .expect(200);

      expect(restricted.body.meta.total).toBe(0);
    }

    const single = await owner
      .get("/tickets?status=OPEN&q=" + run + "&pageSize=100")
      .expect(200);

    expect(single.body.data.length).toBeGreaterThan(0);

    expect(
      single.body.data.every(
        (row: { status: string }) => row.status === "OPEN",
      ),
    ).toBe(true);

    await admin.get("/tickets?status=INVALID_STATUS").expect(422);
  }, 30000);

  it("Populates the technician picker and published library without search terms", async () => {
    const users = await admin
      .get("/users?role=TECHNICIAN&active=true&pageSize=100")
      .expect(200);
    expect(
      users.body.data.some(
        (u: { email: string }) => u.email === "tech1@resolveit.example",
      ),
    ).toBe(true);
    const articles = await owner.get("/articles").expect(200);
    expect(articles.body.meta.total).toBeGreaterThanOrEqual(6);
  });
  it("Retains inactive categories, rejects duplicate names and inactive technician assignment", async () => {
    const r = await admin.send("post", "/categories", { name: "Lab " + run }),
      id = r.body.data.id;
    expect(
      (await admin.send("post", "/categories", { name: "LAB " + run })).status,
    ).toBe(409);
    expect(
      (
        await admin.send("patch", "/categories/" + id, {
          name: "Lab renamed " + run,
          isActive: false,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await owner.send("post", "/tickets", {
          ...ticketBody(),
          categoryId: id,
        })
      ).status,
    ).toBe(422);
    const inactive = await db.user.create({
      data: {
        name: "Inactive tech",
        email: mail("inactive"),
        role: "TECHNICIAN",
        isActive: false,
        passwordHash: "disabled",
      },
    });
    expect(
      (
        await admin.send(
          "patch",
          "/tickets/" + (await create()) + "/assignment",
          { assigneeId: inactive.id, version: 0 },
        )
      ).status,
    ).toBe(422);
  });
  it("Returns bounded article excerpts without exposing full bodies or private drafts", async () => {
    const title = "Excerpt regression " + run;
    const body =
      "## Symptoms\n\n" +
      "The workstation cannot connect to the corporate network.\n\n" +
      "## Troubleshooting steps\n\n" +
      "1. Check the network adapter and verify connectivity.\n" +
      "2. Confirm the configured network settings.\n" +
      "3. Restart the affected application if necessary.\n" +
      "4. Escalate unresolved connectivity issues to the service desk.";

    const created = await tech.send("post", "/articles", {
      title,
      body,
      categoryId: cat,
    });

    expect(created.status).toBe(201);

    const articleId = created.body.data.id;
    const path = "/articles/" + articleId;
    const search = "?q=" + encodeURIComponent(title);

    const drafts = await tech
      .get("/articles" + search + "&scope=drafts")
      .expect(200);

    expect(drafts.body.data).toHaveLength(1);

    const summary = drafts.body.data[0];

    expect(summary.id).toBe(articleId);
    expect(summary.excerpt).toContain(
      "The workstation cannot connect to the corporate network.",
    );
    expect(Array.from(summary.excerpt).length).toBeLessThanOrEqual(180);
    expect(summary.excerpt).not.toContain("##");
    expect(summary.excerpt).not.toContain("1. Check");
    expect(summary).not.toHaveProperty("body");
    expect(summary).not.toHaveProperty("authorId");

    const privateDrafts = await otherTech
      .get("/articles" + search + "&scope=drafts")
      .expect(200);

    expect(privateDrafts.body.data).toHaveLength(0);

    const adminDrafts = await admin
      .get("/articles" + search + "&scope=drafts")
      .expect(200);

    expect(adminDrafts.body.data).toHaveLength(1);

    const hidden = await owner
      .get("/articles" + search)
      .expect(200);

    expect(hidden.body.data).toHaveLength(0);
    await owner.get(path).expect(404);

    expect(
      (await tech.send("post", path + "/publish")).status,
    ).toBe(200);

    const published = await owner
      .get("/articles" + search)
      .expect(200);

    expect(published.body.data).toHaveLength(1);
    expect(published.body.data[0].excerpt).toBe(summary.excerpt);
    expect(published.body.data[0]).not.toHaveProperty("body");

    const detail = await owner.get(path).expect(200);
    expect(detail.body.data.body).toBe(body);

    expect(
      (await tech.send("post", path + "/unpublish")).status,
    ).toBe(200);

    const unpublished = await owner
      .get("/articles" + search)
      .expect(200);

    expect(unpublished.body.data).toHaveLength(0);
    await owner.get(path).expect(404);

    expect(
      (await tech.send("delete", path)).status,
    ).toBe(204);
  });

  it("Persists draft CRUD, publication and authorship boundaries", async () => {
    const data = {
      title: "Training guide " + run,
      body: "A sufficiently detailed plain text help article.",
      categoryId: cat,
    };
    const c = await tech.send("post", "/articles", data);
    expect(c.status).toBe(201);
    const path = "/articles/" + c.body.data.id;
    await owner.get(path).expect(404);
    expect((await otherTech.send("delete", path)).status).toBe(404);
    expect(
      (await tech.send("patch", path, { title: "Updated training guide" }))
        .status,
    ).toBe(200);
    expect((await tech.send("post", path + "/publish")).status).toBe(200);
    await owner.get(path).expect(200);
    expect((await tech.send("delete", path)).status).toBe(409);
    expect((await admin.send("post", path + "/unpublish")).status).toBe(200);
    expect((await tech.send("delete", path)).status).toBe(204);
    await tech.get(path).expect(404);
    expect(
      await db.auditLog.count({
        where: { targetId: c.body.data.id, action: "Article delete" },
      }),
    ).toBe(1);
  });
  it("Validates audit enrichment and administrator-only access", async () => {
    await request(app).get(root + "/audit-logs").expect(401);
    await owner.get("/audit-logs").expect(403);
    await tech.get("/audit-logs").expect(403);

    const id = await create();
    const path = "/tickets/" + id;

    const assigned = await admin.send("patch", path + "/assignment", {
      assigneeId: techId,
      version: await version(admin, id),
    });

    expect(assigned.status).toBe(200);

    const ticket = (await admin.get(path).expect(200)).body.data;

    const response = await admin
      .get("/audit-logs?targetType=Ticket&q=Assignment&pageSize=100")
      .expect(200);

    const rows = response.body.data as {
      targetId: string;
      targetType: string;
      targetLabel: string | null;
      action: string;
    }[];

    const event = rows.find((row) => row.targetId === id);

    expect(event).toBeDefined();
    expect(event?.targetLabel).toBe(ticket.reference);
    expect(event?.action).toBe("Assignment changed");
    expect(rows.every((row) => row.targetType === "Ticket")).toBe(true);

    const actor = (await admin.get("/auth/me").expect(200)).body.data;

    const byActor = await admin
      .get("/audit-logs?targetType=Ticket&pageSize=100&q=" +
        encodeURIComponent(actor.name))
      .expect(200);

    expect(byActor.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          targetId: id,
          targetLabel: ticket.reference,
        }),
      ]),
    );

    const empty = await admin
      .get("/audit-logs?targetType=User&q=" +
        encodeURIComponent("No matching event " + run))
      .expect(200);

    expect(empty.body.meta.total).toBe(0);

    await admin.get("/audit-logs?targetType=INVALID").expect(422);
  });

  it("Filters active and inactive user accounts securely", async () => {
    const name = "Account filter " + run;

    const activeUser = await db.user.create({
      data: {
        name,
        email: mail("filter-active"),
        role: "REQUESTER",
        passwordHash: "disabled-test-fixture",
        isActive: true,
      },
    });

    const inactiveUser = await db.user.create({
      data: {
        name,
        email: mail("filter-inactive"),
        role: "REQUESTER",
        passwordHash: "disabled-test-fixture",
        isActive: false,
      },
    });

    const query = "/users?role=REQUESTER&q=" + encodeURIComponent(name);

    const active = await admin.get(query + "&active=true").expect(200);
    const inactive = await admin.get(query + "&active=false").expect(200);

    expect(active.body.data).toHaveLength(1);
    expect(active.body.data[0].id).toBe(activeUser.id);
    expect(inactive.body.data).toHaveLength(1);
    expect(inactive.body.data[0].id).toBe(inactiveUser.id);

    expect(active.body.data[0]).not.toHaveProperty("passwordHash");
    expect(inactive.body.data[0]).not.toHaveProperty("passwordHash");

    await owner.get(query).expect(403);
    await admin.get("/users?active=invalid").expect(422);
  });

  it("Filters category availability and protects inactive records", async () => {
    const name = "Category filter " + run;

    const active = await db.category.create({
      data: { name: name + " active", isActive: true },
    });

    const inactive = await db.category.create({
      data: { name: name + " inactive", isActive: false },
    });

    const query = "/categories?q=" + encodeURIComponent(name);

    const available = await admin.get(query + "&active=true").expect(200);
    const disabled = await admin.get(query + "&active=false").expect(200);
    const all = await admin.get(query + "&inactive=true").expect(200);

    expect(available.body.data).toHaveLength(1);
    expect(available.body.data[0].id).toBe(active.id);
    expect(disabled.body.data).toHaveLength(1);
    expect(disabled.body.data[0].id).toBe(inactive.id);
    expect(all.body.data).toHaveLength(2);

    const publicCategories = await owner.get(query).expect(200);

    expect(publicCategories.body.data).toHaveLength(1);
    expect(publicCategories.body.data[0].id).toBe(active.id);

    await owner.get(query + "&active=false").expect(403);
    await tech.get(query + "&inactive=true").expect(403);
    await admin.get("/categories?active=invalid").expect(422);
  });

  it("Revokes stale sessions on password, role and account changes and guards administrator self-management", async () => {
    const second = client();
    await second.login(mail("stranger"));
    expect(
      (
        await second.send("post", "/auth/change-password", {
          currentPassword: "unrelated password",
          newPassword: "new testing password",
        })
      ).status,
    ).toBe(422);
    expect(
      (
        await second.send("post", "/auth/change-password", {
          currentPassword: pass,
          newPassword: "new testing password",
        })
      ).status,
    ).toBe(200);
    await stranger.get("/auth/me").expect(401);
    await second.get("/auth/me").expect(200);
    const id = (await second.get("/auth/me")).body.data.id;
    expect(
      (
        await admin.send("patch", "/users/" + id, {
          role: "TECHNICIAN" satisfies Role,
        })
      ).status,
    ).toBe(200);
    await second.get("/auth/me").expect(401);
    await second.login(mail("stranger"), "new testing password");
    expect(
      (await admin.send("patch", "/users/" + id, { isActive: false })).status,
    ).toBe(200);
    await second.get("/auth/me").expect(401);
    const me = (await admin.get("/auth/me")).body.data.id;
    expect(
      (await admin.send("patch", "/users/" + me, { role: "REQUESTER" })).status,
    ).toBe(409);
    expect(
      (await admin.send("patch", "/users/" + me, { isActive: false })).status,
    ).toBe(409);
  });
});
