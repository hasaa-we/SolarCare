import { describe, expect, it } from "vitest";
import { canAssign, isOverdue, type VisitStatus } from "@/lib/visits";

const cases: [VisitStatus, boolean, boolean][] = [
  ["SCHEDULED", true, true],
  ["ASSIGNED", true, true],
  ["IN_PROGRESS", true, false],
  ["COMPLETED", false, false],
  ["CANCELED", false, false],
];

describe("isOverdue", () => {
  for (const [status, overdue] of cases) {
    it(`${overdue ? "marks" : "does not mark"} a past ${status} visit overdue`, () => {
      expect(isOverdue("2000-01-01", status)).toBe(overdue);
    });
  }

  it.each(cases)("does not mark a future %s visit overdue", (status) => {
    expect(isOverdue("2999-01-01", status)).toBe(false);
  });
});

describe("canAssign", () => {
  for (const [status, , assignable] of cases) {
    it(`${assignable ? "allows" : "does not allow"} assignment when a visit is ${status}`, () => {
      expect(canAssign(status)).toBe(assignable);
    });
  }
});
