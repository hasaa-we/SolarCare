import "server-only";
import { differenceInCalendarMonths, parseISO } from "date-fns";
import type { DashboardStatsDto } from "@/lib/dashboard-api";
import { assertOwner } from "@/server/auth/permissions";
import type { AuthUser } from "@/server/auth/session";
import { dayToDate, toDay } from "@/server/dates";
import { dashboardRepo } from "@/server/repositories/dashboard.repository";
import { computeRenewals } from "@/server/services/renewal.service";

export const dashboardService = {
  async get(user: AuthUser): Promise<DashboardStatsDto> {
    assertOwner(user);
    const { businessId } = user;

    const today = toDay(new Date());
    const monthStart = `${today.slice(0, 7)}-01`;

    const [counts, running, renewals] = await Promise.all([
      dashboardRepo.counts(businessId, dayToDate(today), dayToDate(monthStart)),
      dashboardRepo.runningSubscriptions(businessId, dayToDate(today)),
      computeRenewals(businessId),
    ]);

    // Monthly recurring revenue equivalent: what each running plan was sold for (priceSnapshot,
    // never the plan's current price) divided by the length of THAT SALE in months (from its own start
    // and end dates, so editing the plan later cannot rewrite old revenue). One total PER CURRENCY:
    // USD and LBP are never added together.
    const perCurrency = new Map<string, number>();
    for (const sub of running) {
      // Calendar-day strings keep this free of time-zone shifts (endDate = startDate + durationMonths)
      const months = Math.max(1, differenceInCalendarMonths(parseISO(toDay(sub.endDate)), parseISO(toDay(sub.startDate))));
      const monthly = sub.priceSnapshot.toNumber() / months;
      perCurrency.set(sub.currency, (perCurrency.get(sub.currency) ?? 0) + monthly);
    }
    const monthlyRecurringRevenue = [...perCurrency.entries()]
      .map(([currency, amount]) => ({ currency, amount: Math.round(amount * 100) / 100 }))
      .sort((a, b) => a.currency.localeCompare(b.currency));

    return {
      ...counts,
      renewalsDueSoon: renewals.filter((r) => r.state === "DUE_SOON").length,
      renewalsExpired: renewals.filter((r) => r.state === "EXPIRED").length,
      monthlyRecurringRevenue,
    };
  },
};
