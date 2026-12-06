import { z } from "zod";
import { levels } from "./workflow.js";
export * from "./workflow.js";

export const textField = (min: number, max: number) =>
  z.string().trim().min(min).max(max);
export const id = z.string().uuid();
export const name = textField(2, 100);
export const email = z.string().trim().toLowerCase().email().max(254);
export const password = z.string().refine((value) => {
  const bytes = new TextEncoder().encode(value).length;
  return bytes >= 12 && bytes <= 72;
}, "Use 12–72 UTF-8 bytes.");
export const register = z.object({ name, email, password }).strict();
export const login = register.omit({ name: true });
export const ticketInput = z
  .object({
    subject: textField(5, 150),
    description: textField(10, 5000),
    categoryId: id,
    impact: z.enum(levels),
    urgency: z.enum(levels),
  })
  .strict();
export const version = z.number().int().nonnegative();
export const articleInput = z
  .object({
    title: textField(5, 150),
    body: textField(20, 20000),
    categoryId: id,
  })
  .strict();
export const pageQuery = z.object({
  page: z.coerce.number().int().positive().max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
