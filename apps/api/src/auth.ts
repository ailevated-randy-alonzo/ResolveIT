import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { randomBytes, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { db, env, pool, publicUser, fail, atomic } from "./core.js";
import {
  login,
  register,
  name,
  password,
} from "../../../packages/shared/src/domain.js";
const PgStore = connectPg(session);
export const store = new PgStore({
  pool,
  tableName: "sessions",
  createTableIfMissing: false,
});
const production = env.NODE_ENV === "production";
const cookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: production,
  path: "/",
};
export const sessions = session({
  name: "resolveit.sid",
  secret: env.SESSION_SECRET,
  store,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: { ...cookie, maxAge: 8 * 60 * 60 * 1000 },
});
const token = () => randomBytes(32).toString("hex");
const destroy = (req: Request) =>
  new Promise<void>((resolve, reject) =>
    req.session.destroy((e) => (e ? reject(e) : resolve())),
  );
async function start(req: Request, uid: string, version: number) {
  await new Promise<void>((resolve, reject) =>
    req.session.regenerate((e) => (e ? reject(e) : resolve())),
  );
  Object.assign(req.session, {
    uid,
    version,
    issued: Date.now(),
    csrf: token(),
  });
  await new Promise<void>((resolve, reject) =>
    req.session.save((e) => (e ? reject(e) : resolve())),
  );
}
export async function identity(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!req.session.uid) fail(401, "AUTH_REQUIRED", "Sign in to continue.");
  const user = await db.user.findUnique({
    where: { id: req.session.uid },
    select: { ...publicUser, sessionVersion: true },
  });
  if (
    !user?.isActive ||
    user.sessionVersion !== req.session.version ||
    Date.now() - (req.session.issued ?? 0) >= 86400000
  ) {
    await destroy(req);
    res.clearCookie("resolveit.sid", cookie);
    fail(401, "SESSION_EXPIRED", "Your session expired. Sign in again.");
  }
  res.locals.actor = {
    id: user.id,
    name: user.name,
    email: user.email,
    isActive: user.isActive,
    role: user.role,
  };
  next();
}
export function protect(req: Request, _res: Response, next: NextFunction) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("origin");
  const devOrigin =
    !production &&
    env.NODE_ENV === "development" &&
    origin === "http://127.0.0.1:5173";
  if (
    (origin && origin !== env.APP_ORIGIN && !devOrigin) ||
    req.get("sec-fetch-site") === "cross-site"
  )
    fail(403, "ORIGIN", "Request origin was rejected.");
  if (!req.is("application/json"))
    fail(400, "JSON_REQUIRED", "Send JSON with this request.");
  const actual = Buffer.from(req.get("x-csrf-token") ?? ""),
    expected = Buffer.from(req.session.csrf ?? "");
  if (
    !expected.length ||
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  )
    fail(403, "CSRF", "Refresh the page and try again.");
  next();
}
export const auth = Router();
auth.get("/csrf", (req, res) => {
  req.session.csrf ??= token();
  res.json({ data: { token: req.session.csrf } });
});
const throttle = rateLimit({
  windowMs: 900000,
  limit: 45,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMIT",
      message: "Too many attempts. Try again later.",
    },
  },
});
auth.post("/register", throttle, async (req, res) => {
  const input = register.parse(req.body);
  const user = await db.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, 12),
    },
    select: publicUser,
  });
  res.status(201).json({ data: user });
});
const dummyHash = bcrypt.hashSync(randomBytes(24).toString("hex"), 12);
auth.post("/login", throttle, async (req, res) => {
  const input = login.parse(req.body),
    user = await db.user.findUnique({ where: { email: input.email } });
  const ok = await bcrypt.compare(
    input.password,
    user?.passwordHash ?? dummyHash,
  );
  if (!ok || !user?.isActive)
    fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  await start(req, user.id, user.sessionVersion);
  res.json({
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
      csrf: req.session.csrf,
    },
  });
});
auth.use(identity);
auth.get("/me", (_req, res) => res.json({ data: res.locals.actor }));
auth.post("/logout", async (req, res) => {
  z.object({}).strict().parse(req.body);
  await destroy(req);
  res.clearCookie("resolveit.sid", cookie);
  res.status(204).end();
});
auth.patch("/profile", async (req, res) => {
  const data = z.object({ name }).strict().parse(req.body);
  res.json({
    data: await atomic(req, (tx) =>
      tx.user.update({
        where: { id: req.session.uid },
        data,
        select: publicUser,
      }),
    ),
  });
});
auth.post("/change-password", throttle, async (req, res) => {
  const input = z
    .object({ currentPassword: password, newPassword: password })
    .strict()
    .parse(req.body);
  const user = await db.user.findUniqueOrThrow({
    where: { id: req.session.uid },
  });
  if (!(await bcrypt.compare(input.currentPassword, user.passwordHash)))
    fail(422, "CURRENT_PASSWORD", "Current password is incorrect.");
  const hash = await bcrypt.hash(input.newPassword, 12);
  const updated = await atomic(req, (tx) =>
    tx.user.update({
      where: { id: user.id, sessionVersion: user.sessionVersion },
      data: { passwordHash: hash, sessionVersion: { increment: 1 } },
    }),
  );
  await start(req, user.id, updated.sessionVersion);
  res.json({ data: { csrf: req.session.csrf } });
});
