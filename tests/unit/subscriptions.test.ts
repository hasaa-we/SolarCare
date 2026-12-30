import { describe, expect, it } from "vitest";
import { findActiveSubscription } from "@/lib/subscriptions";
import type { SubscriptionDto } from "@/lib/subscriptions-api";

function subscription(overrides: Partial<SubscriptionDto> = {}): SubscriptionDto {
  return {
    id: "subscription-1", solarSystemId: "system-1", customerName: "Hala Khoury",
    planId: "plan-1", planName: "Annual care", startDate: "2000-01-01",
    endDate: "2999-01-01", priceSnapshot: 120, currency: "USD", status: "ACTIVE",
    visitCount: 4, ...overrides,
  };
}

describe("findActiveSubscription", () => {
  it("finds an active subscription whose end date is in the future", () => {
    const active = subscription();
    expect(findActiveSubscription([active])).toBe(active);
  });

  it("does not find an active subscription whose end date is in the past", () => {
    expect(findActiveSubscription([subscription({ endDate: "2000-01-01" })])).toBeNull();
  });

  it.each(["EXPIRED", "CANCELED"] as const)("does not find an %s subscription even with a future end date", (status) => {
    expect(findActiveSubscription([subscription({ status })])).toBeNull();
  });

  it("returns null for an empty list", () => {
    expect(findActiveSubscription([])).toBeNull();
  });

  it("finds the active subscription after skipping ineligible subscriptions", () => {
    const active = subscription({ id: "active" });
    expect(findActiveSubscription([
      subscription({ status: "CANCELED" }),
      subscription({ endDate: "2000-01-01" }), active,
    ])).toBe(active);
  });
});
