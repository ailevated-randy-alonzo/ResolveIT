import express from "express";
import type { ErrorRequestHandler } from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import path from "node:path";
import { access } from "node:fs/promises";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { env, Fault, missing, db, fail } from "./core.js";
import { auth, sessions, identity, protect } from "./auth.js";
import { tickets } from "./tickets.js";
import { management } from "./management.js";
import { reporting } from "./reporting.js";
export const app = express();
app.disable("x-powered-by");
app.set("trust proxy", env.TRUST_PROXY_HOPS);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "upgrade-insecure-requests": env.NODE_ENV === "production" ? [] : null,
      },
    },
  }),
);
if (env.NODE_ENV === "production")
  app.use((req, _res, next) => {
    if (!req.secure) fail(400, "HTTPS_REQUIRED", "HTTPS is required.");
    next();
  });
const api = express.Router();
app.use("/api/v1", api);
api.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
api.get("/health", async (_req, res) => {
  await db.$queryRaw`SELECT 1`;
  res.json({ data: { status: "ok" } });
});
api.use(express.json({ limit: "96kb" }), sessions);
api.use(
  rateLimit({
    windowMs: 60000,
    limit: 160,
    skip: (req) => ["GET", "HEAD"].includes(req.method),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      error: {
        code: "RATE_LIMIT",
        message: "Too many changes. Try again shortly.",
      },
    },
  }),
  protect,
);
api.use("/auth", auth);
api.use(identity);
api.use("/tickets", tickets);
api.use(management, reporting);
app.use("/api", missing);
// Negotiate precompressed public JS/CSS only. API responses, session
// handling, security headers and the SPA document remain unchanged.
const assetRoot = path.resolve("dist/web/assets");
app.get("/assets/:asset", async (req, res, next) => {
  const name = req.params.asset;
  if (!/^[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.(?:js|css)$/.test(name)) {
    next();
    return;
  }
  res.vary("Accept-Encoding");
  // Preserve ordinary static byte-range and identity behavior.
  if (req.get("Range")) {
    next();
    return;
  }
  const encoding = req.acceptsEncodings("br", "gzip", "identity");
  if (encoding !== "br" && encoding !== "gzip") {
    next();
    return;
  }
  const compressed = name + (encoding === "br" ? ".br" : ".gz");
  try {
    await access(path.join(assetRoot, compressed));
  } catch {
    next();
    return;
  }
  res.type(name.endsWith(".css") ? "css" : "js");
  res.set("Content-Encoding", encoding);
  res.sendFile(compressed, {
    root: assetRoot,
    acceptRanges: false,
    maxAge: "1y",
    immutable: true,
  });
});
app.use(express.static(path.resolve("dist/web"), { index: false }));
app.get("/{*path}", (_req, res) =>
  res.sendFile(path.resolve("dist/web/index.html")),
);
const errors: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res
      .status(422)
      .json({
        error: {
          code: "VALIDATION",
          message: err.issues
            .map((i) => (i.path.join(".") || "Input") + ": " + i.message)
            .join(" · "),
          fieldErrors: err.flatten().fieldErrors,
        },
      });
    return;
  }
  let error =
    err instanceof Fault
      ? err
      : new Fault(500, "INTERNAL", "The request could not be completed.");
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002")
      error = new Fault(
        409,
        "DUPLICATE",
        "This email or name is already in use.",
      );
    if (err.code === "P2025")
      error = new Fault(404, "NOT_FOUND", "This record is unavailable.");
    if (err.code === "P2034")
      error = new Fault(
        409,
        "CONFLICT",
        "The record changed. Refresh and try again.",
      );
  }
  if (err?.type === "entity.parse.failed")
    error = new Fault(400, "INVALID_JSON", "Invalid JSON document.");
  if (err?.type === "entity.too.large")
    error = new Fault(413, "TOO_LARGE", "Request is too large.");
  if (error.status === 500)
    console.error(
      JSON.stringify({
        event: "request_error",
        type: err?.constructor?.name,
        code:
          err instanceof Prisma.PrismaClientKnownRequestError
            ? err.code
            : undefined,
      }),
    );
  res
    .status(error.status)
    .json({ error: { code: error.code, message: error.message } });
};
app.use(errors);
