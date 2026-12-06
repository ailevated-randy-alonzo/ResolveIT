import { z } from "zod";

export const roles = ["REQUESTER", "TECHNICIAN", "ADMIN"] as const;
export const levels = ["LOW", "MEDIUM", "HIGH"] as const;
export const priorities = ["P1", "P2", "P3", "P4"] as const;
export const statuses = [
  "OPEN",
  "IN_PROGRESS",
  "PENDING",
  "RESOLVED",
  "CLOSED",
] as const;
export type Role = (typeof roles)[number];
export type Status = (typeof statuses)[number];

export const statusFilters = [
  ...statuses,
  "OPEN_WORK",
  "COMPLETED",
] as const;

export type StatusFilter = (typeof statusFilters)[number];

export const statusGroups: Record<"OPEN_WORK" | "COMPLETED", Status[]> = {
  OPEN_WORK: ["OPEN", "IN_PROGRESS"],
  COMPLETED: ["RESOLVED", "CLOSED"],
};
export type Level = (typeof levels)[number];
export type Priority = (typeof priorities)[number];
export const priorityNames = {
  P1: "Critical",
  P2: "High",
  P3: "Medium",
  P4: "Low",
};
export const statusNames = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  PENDING: "Pending",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};
export const userRoles = {
  ADMIN: "Administrator",
  REQUESTER: "Requester",
  TECHNICIAN: "Technician",
};
const matrix: Priority[][] = [
  ["P4", "P4", "P3"],
  ["P4", "P3", "P2"],
  ["P3", "P2", "P1"],
];
export function priority(impact: Level, urgency: Level) {
  return matrix[levels.indexOf(impact)][levels.indexOf(urgency)];
}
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
export type Actor = { id: string; role: Role };
export type TicketAccess = {
  requesterId: string;
  assigneeId: string | null;
  status: Status;
  archivedAt: Date | string | null;
};
export const staffOn = (a: Actor, t: TicketAccess) =>
  a.role === "ADMIN" || (a.role === "TECHNICIAN" && a.id === t.assigneeId);
export const mayRead = (a: Actor, t: TicketAccess) =>
  a.role === "ADMIN" ||
  (!t.archivedAt && (a.id === t.requesterId || staffOn(a, t)));
export const mayEdit = (a: Actor, t: TicketAccess) =>
  !t.archivedAt &&
  ((staffOn(a, t) && ["OPEN", "IN_PROGRESS"].includes(t.status)) ||
    (a.id === t.requesterId && t.status === "OPEN" && !t.assigneeId));
const forward: Record<Status, Status[]> = {
  OPEN: ["IN_PROGRESS"],
  IN_PROGRESS: ["PENDING", "RESOLVED"],
  PENDING: ["IN_PROGRESS", "RESOLVED"],
  RESOLVED: ["CLOSED", "IN_PROGRESS"],
  CLOSED: [],
};
export function transitions(a: Actor, t: TicketAccess) {
  if (t.archivedAt) return [];
  return forward[t.status].filter(
    (next) =>
      (staffOn(a, t) || (a.id === t.requesterId && t.status === "RESOLVED")) &&
      (next !== "IN_PROGRESS" || !!t.assigneeId),
  );
}
export const reference = (n: bigint | string) =>
  "RIT-" + String(n).padStart(6, "0");
