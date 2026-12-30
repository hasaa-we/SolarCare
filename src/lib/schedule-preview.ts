import { addMonths, format, parseISO } from "date-fns";

// PREVIEW ONLY: shows the owner what will be generated. The real generator on the
// server must follow the same rule (proposed in lib/plans.ts: the first visit is
// one interval after the start date). Dates are always computed from the ORIGINAL
// start date (start + interval x n), never by adding to the previous visit, so
// month-end days do not drift (31 Jan, 28 Feb, 31 Mar...).

const toDay = (date: Date) => format(date, "yyyy-MM-dd");

export function planEndDate(startDate: string, durationMonths: number): string {
  return toDay(addMonths(parseISO(startDate), durationMonths));
}

export function previewVisitDates(
  startDate: string,
  intervalMonths: number,
  durationMonths: number,
): string[] {
  const start = parseISO(startDate);
  const count = Math.floor(durationMonths / intervalMonths);
  return Array.from({ length: count }, (_, i) =>
    toDay(addMonths(start, intervalMonths * (i + 1))),
  );
}
