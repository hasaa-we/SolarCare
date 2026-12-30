export const CURRENCIES = ["USD", "LBP"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const INTERVAL_OPTIONS = [1, 2, 3, 4, 6, 12] as const; // months between visits
export const DURATION_OPTIONS = [2, 3, 6, 12, 24, 36] as const; // total length in months

// PROPOSED RULE (the backend developer confirms it when building the scheduler):
// the first visit is one interval after the start date, so
// "every 3 months for 12 months" gives 4 visits.
export function visitsInPlan(intervalMonths: number, durationMonths: number): number {
  if (!intervalMonths || !durationMonths || intervalMonths <= 0) return 0;
  return Math.floor(durationMonths / intervalMonths);
}

export function describeInterval(months: number): string {
  return months === 1 ? "Every month" : `Every ${months} months`;
}

export function describeDuration(months: number): string {
  if (months % 12 === 0) {
    const years = months / 12;
    return years === 1 ? "1 year" : `${years} years`;
  }
  return `${months} months`;
}

// "Every 3 months for 1 year"
export function describePlan(intervalMonths: number, durationMonths: number): string {
  return `${describeInterval(intervalMonths)} for ${describeDuration(durationMonths)}`;
}

// "$120.00" or "LBP 5,000,000"
export function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "LBP" ? 0 : 2,
  }).format(price);
}
