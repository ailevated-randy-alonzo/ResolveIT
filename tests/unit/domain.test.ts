import { describe, it, expect } from "vitest";
import {
  priority,
  levels,
  reference,
  password,
  register,
  ticketInput,
  mayRead,
  mayEdit,
  staffOn,
  transitions,
  type TicketAccess,
} from "../../packages/shared/src/domain";
describe("Priority matrix", () => {
  const expected = [
    ["P4", "P4", "P3"],
    ["P4", "P3", "P2"],
    ["P3", "P2", "P1"],
  ];
  for (const [i, x] of levels.entries())
    for (const [j, y] of levels.entries())
      it(x + " impact / " + y + " urgency", () =>
        expect(priority(x, y)).toBe(expected[i][j]),
      );
});
it("Formats sequence values without losing precision", () =>
  expect(reference(9007199254740993n)).toBe("RIT-9007199254740993"));
it("Counts bcrypt UTF-8 bytes and preserves spaces", () => {
  expect(password.parse("   word with spaces  ")).toBe("   word with spaces  ");
  expect(password.safeParse("猫".repeat(24)).success).toBe(true);
  expect(password.safeParse("猫".repeat(25)).success).toBe(false);
  expect(password.safeParse("short").success).toBe(false);
});
it("Normalizes email and bounds registration and ticket fields", () => {
  expect(
    register.parse({
      name: "  Sam ",
      email: " S@X.EXAMPLE ",
      password: "a valid local password",
    }).email,
  ).toBe("s@x.example");
  expect(ticketInput.safeParse({ subject: "tiny" }).success).toBe(false);
});
const t: TicketAccess = {
    requesterId: "owner",
    assigneeId: null,
    status: "OPEN",
    archivedAt: null,
  },
  owner = { id: "owner", role: "TECHNICIAN" as const },
  staff = { id: "assigned", role: "TECHNICIAN" as const },
  admin = { id: "admin", role: "ADMIN" as const };
it("Gives a technician requester-only rights on their own request", () => {
  expect(mayRead(owner, t)).toBe(true);
  expect(staffOn(owner, t)).toBe(false);
  expect(mayEdit(owner, t)).toBe(true);
  expect(transitions(owner, t)).toEqual([]);
});
it("Restricts original field edits after assignment and resolution", () => {
  expect(mayEdit(owner, { ...t, assigneeId: staff.id })).toBe(false);
  expect(
    mayEdit(staff, { ...t, assigneeId: staff.id, status: "IN_PROGRESS" }),
  ).toBe(true);
  expect(mayEdit(admin, { ...t, status: "PENDING" })).toBe(false);
});
it("Requires assignment to start, and an owner may reopen or close resolved work", () => {
  expect(transitions(admin, t)).toEqual([]);
  expect(
    transitions(owner, { ...t, assigneeId: staff.id, status: "RESOLVED" }),
  ).toEqual(["CLOSED", "IN_PROGRESS"]);
});
it("Closed and archived tickets have no forward transitions", () => {
  expect(transitions(admin, { ...t, status: "CLOSED" })).toEqual([]);
  expect(transitions(admin, { ...t, archivedAt: new Date() })).toEqual([]);
  expect(mayRead(owner, { ...t, archivedAt: new Date() })).toBe(false);
});
