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
