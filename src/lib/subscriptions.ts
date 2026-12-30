import { format } from "date-fns";
import type { SubscriptionDto } from "@/lib/subscriptions-api";

// PROPOSED RULE: "active" is derived from endDate, with no background job.
export function isActiveSubscription(sub: SubscriptionDto): boolean {
  return sub.status === "ACTIVE" && sub.endDate >= format(new Date(), "yyyy-MM-dd");
}

export function findActiveSubscription(subs: SubscriptionDto[]): SubscriptionDto | null {
  return subs.find(isActiveSubscription) ?? null;
}
