import dotenv from "dotenv";
import { connectDatabase } from "./database.js";
import { Prisma } from "@prisma/client";
import { Pool } from "pg";
import { z } from "zod";
import type { Request, Response, NextFunction } from "express";
import type { Role } from "../../../packages/shared/src/domain.js";
dotenv.config({ path: process.env.RESOLVEIT_ENV_FILE || ".env" });
export const env = z
  .object({
    DATABASE_URL: z
      .string()
      .url()
      .regex(/^postgres(ql)?:/),
    SESSION_SECRET: z.string().min(32),
    APP_ORIGIN: z.string().url(),
    PORT: z.coerce.number().int().min(1).max(65535).default(4178),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(2).default(0),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
  })
  .parse(process.env);
if (env.NODE_ENV === "production" && !env.APP_ORIGIN.startsWith("https://"))
  throw Error("Production requires HTTPS APP_ORIGIN.");
export const db = connectDatabase(env.DATABASE_URL);
export const pool = new Pool({ connectionString: env.DATABASE_URL });
export const publicUser = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
} as const;
export const person = { id: true, name: true } as const;
export type UserDTO = Prisma.UserGetPayload<{ select: typeof publicUser }>;
declare module "express-session" {
  interface SessionData {
    uid?: string;
    version?: number;
    issued?: number;
    csrf?: string;
  }
}
declare module "express-serve-static-core" {
  interface Locals {
    actor: UserDTO;
  }
}
export class Fault extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
export function fail(status: number, code: string, message: string): never {
  throw new Fault(status, code, message);
}
export function missing(): never {
  return fail(404, "NOT_FOUND", "This record is unavailable.");
}
export function denied(): never {
  return fail(403, "FORBIDDEN", "You do not have permission for this action.");
}
export function conflict(
  message = "The record changed. Refresh and try again.",
): never {
  return fail(409, "CONFLICT", message);
}
export function invalid(message: string): never {
  return fail(422, "VALIDATION", message);
}
export function allowed(...roles: Role[]) {
  return (_req: Request, res: Response, next: NextFunction) =>
    roles.includes(res.locals.actor.role) ? next() : denied();
}
export type Tx = Prisma.TransactionClient;
export async function atomic<T>(req: Request, fn: (tx: Tx) => Promise<T>) {
  return db.$transaction(
    async (tx) => {
      const account = await tx.user.findUnique({
        where: { id: req.session.uid },
      });
      if (!account?.isActive || account.sessionVersion !== req.session.version)
        fail(401, "SESSION_EXPIRED", "Please sign in again.");
      return fn(tx);
    },
    { isolationLevel: "Serializable" },
  );
}
export function page<T>(
  data: T[],
  total: number,
  q: { page: number; pageSize: number },
) {
  return {
    data,
    meta: {
      ...{ page: q.page, pageSize: q.pageSize },
      total,
      totalPages: Math.ceil(total / q.pageSize),
    },
  };
}
export const slice = (q: { page: number; pageSize: number }) => ({
  skip: (q.page - 1) * q.pageSize,
  take: q.pageSize,
});
export const audit = (
  tx: Tx,
  actorId: string,
  action: string,
  targetType: string,
  targetId: string,
  metadata?: Prisma.InputJsonObject,
) =>
  tx.auditLog.create({
    data: { actorId, action, targetType, targetId, metadata },
  });
export async function activeCategory(tx: Tx, id: string) {
  if (!(await tx.category.count({ where: { id, isActive: true } })))
    invalid("Choose an active category.");
}
