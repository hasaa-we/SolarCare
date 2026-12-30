import "server-only";
import { planEndDate, previewVisitDates } from "@/lib/schedule-preview";
import type { SubscriptionDto } from "@/lib/subscriptions-api";
import type { VisitDto } from "@/lib/visits-api";
import { assertOwner } from "@/server/auth/permissions";
import type { AuthUser } from "@/server/auth/session";
import { dayToDate, toDay } from "@/server/dates";
import { AppError } from "@/server/errors";
import { planRepo } from "@/server/repositories/plan.repository";
import { subscriptionRepo } from "@/server/repositories/subscription.repository";
import { systemRepo } from "@/server/repositories/system.repository";
import { visitRepo } from "@/server/repositories/visit.repository";
import { toVisitDto } from "@/server/services/visit.dto";
import type { SellPlanInput } from "@/server/validators/subscription";

type SubscriptionRow = NonNullable<Awaited<ReturnType<typeof subscriptionRepo.findById>>>;

function toDto(row: SubscriptionRow): SubscriptionDto {
  return {
    id: row.id,
    solarSystemId: row.solarSystemId,
    customerName: row.solarSystem.customer.name,
    planId: row.planId,
    planName: row.plan.name,
    startDate: toDay(row.startDate),
    endDate: toDay(row.endDate),
    priceSnapshot: row.priceSnapshot.toNumber(),
    currency: row.currency,
    status: row.status,
    visitCount: row._count.visits,
  };
}

export const subscriptionService = {
  async list(user: AuthUser, solarSystemId?: string): Promise<SubscriptionDto[]> {
    assertOwner(user);
    const rows = await subscriptionRepo.listByBusiness(user.businessId, solarSystemId);
    return rows.map(toDto);
  },

  async remove(user: AuthUser, id: string): Promise<void> {
    assertOwner(user);
    const removed = await subscriptionRepo.deleteUnassigned(user.businessId, id);
    if (!removed) throw new AppError("NOT_FOUND", "Plan sale not found", 404);
  },

  // Sells a plan to ONE system and generates its visits.
  async sell(
    user: AuthUser,
    input: SellPlanInput,
  ): Promise<{ subscription: SubscriptionDto; visits: VisitDto[] }> {
    assertOwner(user);
    const { businessId } = user;

    // Both the system and the plan must belong to THIS business. A guessed id from another
    // business gets the same answer as an id that does not exist.
    const system = await systemRepo.findById(businessId, input.solarSystemId);
    if (!system) throw new AppError("NOT_FOUND", "System not found", 404);
    const plan = await planRepo.findById(businessId, input.planId);
    if (!plan) throw new AppError("NOT_FOUND", "Plan not found", 404);

    // Same functions as the preview in the sell-plan dialog, so what the owner saw is
    // exactly what is created. Rule: the first visit is one interval after the start date,
    // and every date is computed from the ORIGINAL start date (month-end days do not drift).
    const dueDays = previewVisitDates(input.startDate, plan.intervalMonths, plan.durationMonths);
    const endDay = planEndDate(input.startDate, plan.durationMonths);

    // No two plans for the same dates. A renewal may start on the day the old plan ends.
    const overlapping = await subscriptionRepo.findOverlapping(
      businessId,
      system.id,
      dayToDate(input.startDate),
      dayToDate(endDay),
    );
    if (overlapping) {
      throw new AppError("ALREADY_SUBSCRIBED", "This system already has a plan for those dates", 409);
    }

    const subscriptionId = await subscriptionRepo.createWithVisits(
      businessId,
      {
        solarSystemId: system.id,
        planId: plan.id,
        startDate: dayToDate(input.startDate),
        endDate: dayToDate(endDay),
        priceSnapshot: plan.price, // the price at the time of the sale; later price changes never touch it
        currency: plan.currency,
      },
      dueDays.map((day, index) => ({ sequenceNumber: index + 1, dueDate: dayToDate(day) })),
    );

    const [subscription, visits] = await Promise.all([
      subscriptionRepo.findById(businessId, subscriptionId),
      visitRepo.listBySubscription(businessId, subscriptionId),
    ]);
    if (!subscription) throw new AppError("INTERNAL_ERROR", "Could not load the new subscription", 500);

    return { subscription: toDto(subscription), visits: visits.map(toVisitDto) };
  },
};
