import { describe, expect, it } from "vitest";
import { planEndDate, previewVisitDates } from "@/lib/schedule-preview";

// The server generates the visits with the SAME functions, so these tests protect the
// most important business rule: the dates of the recurring visits.
describe("previewVisitDates", () => {
  it("creates one visit per interval, the first one a full interval after the start", () => {
    expect(previewVisitDates("2026-01-15", 3, 12)).toEqual([
      "2026-04-15",
      "2026-07-15",
      "2026-10-15",
      "2027-01-15",
    ]);
  });

  it("does not drift at month end (every date comes from the ORIGINAL start date)", () => {
    expect(previewVisitDates("2026-11-30", 3, 12)).toEqual([
      "2027-02-28",
      "2027-05-30",
      "2027-08-30",
      "2027-11-30",
    ]);
  });

  it("uses February 29 in a leap year without shifting later visits", () => {
    expect(previewVisitDates("2027-11-30", 3, 12)).toEqual([
      "2028-02-29", "2028-05-30", "2028-08-30", "2028-11-30",
    ]);
  });

  it("keeps monthly visits anchored to the 31st when the month allows it", () => {
    expect(previewVisitDates("2027-01-31", 1, 3)).toEqual([
      "2027-02-28", "2027-03-31", "2027-04-30",
    ]);
  });

  it("creates only full intervals when the duration is not a multiple", () => {
    expect(previewVisitDates("2026-01-01", 5, 12)).toEqual(["2026-06-01", "2026-11-01"]);
  });

  it("creates no visits when the duration is shorter than the interval", () => {
    expect(previewVisitDates("2026-01-01", 12, 6)).toEqual([]);
  });
});

describe("planEndDate", () => {
  it("ends the plan durationMonths after the start", () => {
    expect(planEndDate("2026-11-30", 12)).toBe("2027-11-30");
  });

  it("ends an August 31 plan on February 28 after six months", () => {
    expect(planEndDate("2026-08-31", 6)).toBe("2027-02-28");
  });
});
