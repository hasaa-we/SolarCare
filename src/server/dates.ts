import "server-only";

// Calendar dates ("YYYY-MM-DD") are stored in @db.Date columns. We always convert with
// UTC midnight, so a day can never shift with the server's time zone or daylight saving.
export const toDay = (date: Date): string => date.toISOString().slice(0, 10);
export const dayToDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
export const todayDate = (): Date => dayToDate(toDay(new Date()));