import "server-only";
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { RENEWAL_WINDOW_DAYS } from "@/lib/renewals";
import type { RenewalDto } from "@/lib/renewals-api";
import { assertOwner } from "@/server/auth/permissions";
import type { AuthUser } from "@/server/auth/session";
import { dayToDate, toDay } from "@/server/dates";
import { renewalRepo } from "@/server/repositories/renewal.repository";

// Plans that end within RENEWAL_WINDOW_DAYS ("due soon") or already ended ("expired"),
// except the ones that were already renewed (the system has a plan that ends later).
// Also used by the dashboard, so it takes a businessId and does no permission check itself.
export async function computeRenewals(businessId: string): Promise<RenewalDto[]> {
  // Calendar-day arithmetic on "YYYY-MM-DD" strings, so no time zone can shift a day
  const today = toDay(new Date());
  const windowEnd = format(addDays(parseISO(today), RENEWAL_WINDOW_DAYS), "yyyy-MM-dd");

  const candidates = await renewalRepo.listCandidates(businessId, dayToDate(windowEnd));
  if (candidates.length === 0) return [];

  const latest = await renewalRepo.latestEndDates(
    businessId,
    [...new Set(candidates.map((c) => c.solarSystemId))],
  );
  const latestBySystem = new Map(latest.map((l) => [l.solarSystemId, l._max.endDate]));

  const renewals = candidates
    .filter((c) => {
      const latestEnd = latestBySystem.get(c.solarSystemId);
      return !latestEnd || latestEnd.getTime() <= c.endDate.getTime(); // false = already renewed
    })
    .map((c): RenewalDto => {
      const endDate = toDay(c.endDate);
      const daysLeft = differenceInCalendarDays(parseISO(endDate), parseISO(today));
      return {
        subscriptionId: c.id,
        solarSystemId: c.solarSystemId,
        customerId: c.solarSystem.customerId,
        customerName: c.solarSystem.customer.name,
        customerPhone: c.solarSystem.customer.phone,
        planName: c.plan.name,
        endDate,
        daysLeft,
        priceSnapshot: c.priceSnapshot.toNumber(),
        currency: c.currency,
        state: daysLeft < 0 ? "EXPIRED" : "DUE_SOON",
      };
    });

  // Due soon: soonest first. Expired: most recently ended first.
  const dueSoon = renewals.filter((r) => r.state === "DUE_SOON");
  const expired = renewals.filter((r) => r.state === "EXPIRED").reverse();
  return [...dueSoon, ...expired];
}

export const renewalService = {
  async list(user: AuthUser): Promise<RenewalDto[]> {
    assertOwner(user);
    return computeRenewals(user.businessId);
  },
};
