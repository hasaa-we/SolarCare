import { describe, expect, it } from "vitest";
import { CHECKLIST_ITEM_KEYS } from "@/lib/checklist";
import { planSchema } from "@/server/validators/plan";
import { customerSchema } from "@/server/validators/customer";
import { assignVisitSchema, completeVisitSchema, type CompleteVisitInput } from "@/server/validators/visit";

const validPlan = { name: "Annual care", price: 120, currency: "USD", intervalMonths: 3, durationMonths: 12 };
const validCustomer = { name: "Hala Khoury", phone: "+961 (3) 123-456", address: "Beirut" };

function completion(): CompleteVisitInput {
  return {
    results: CHECKLIST_ITEM_KEYS.map((itemKey) => ({ itemKey, status: "OK" })),
    summary: "Panels cleaned and connections checked.",
    recommendations: "Clean again in spring.",
  };
}

describe("planSchema", () => {
  it("accepts a valid plan", () => {
    expect(planSchema.safeParse(validPlan).success).toBe(true);
  });

  it("trims the plan name", () => {
    const result = planSchema.safeParse({ ...validPlan, name: " Annual care " });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBe("Annual care");
  });

  it("rejects a duration shorter than the interval with the rule's message", () => {
    const result = planSchema.safeParse({ ...validPlan, durationMonths: 2 });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues).toContainEqual(expect.objectContaining({
      path: ["durationMonths"],
      message: "The plan must last at least as long as the interval between visits",
    }));
  });

  it.each([
    ["a missing name", { name: undefined }],
    ["a name shorter than two characters after trimming", { name: " a " }],
    ["a name longer than 100 characters", { name: "a".repeat(101) }],
    ["a non-string name", { name: 12 }],
    ["a missing price", { price: undefined }],
    ["a non-numeric price", { price: "120" }],
    ["a negative price", { price: -1 }],
    ["a price above 99999999", { price: 100_000_000 }],
    ["an unsupported currency", { currency: "EUR" }],
    ["a missing currency", { currency: undefined }],
    ["a non-numeric interval", { intervalMonths: "3" }],
    ["a missing interval", { intervalMonths: undefined }],
    ["a fractional interval", { intervalMonths: 1.5 }],
    ["an interval below one month", { intervalMonths: 0 }],
    ["an interval above twelve months", { intervalMonths: 13 }],
    ["a non-numeric duration", { durationMonths: "12" }],
    ["a missing duration", { durationMonths: undefined }],
    ["a fractional duration", { durationMonths: 12.5 }],
    ["a duration below one month", { durationMonths: 0 }],
    ["a duration above sixty months", { durationMonths: 61 }],
  ])("rejects %s", (_, overrides) => {
    expect(planSchema.safeParse({ ...validPlan, ...overrides }).success).toBe(false);
  });

  it("accepts inclusive limits and both supported currencies", () => {
    expect(planSchema.safeParse({ name: "ab", price: 0, currency: "LBP", intervalMonths: 1, durationMonths: 1 }).success).toBe(true);
    expect(planSchema.safeParse({ name: "a".repeat(100), price: 99_999_999, currency: "USD", intervalMonths: 12, durationMonths: 60 }).success).toBe(true);
  });
});

describe("customerSchema", () => {
  it("accepts a valid customer", () => {
    expect(customerSchema.safeParse(validCustomer).success).toBe(true);
  });

  it.each([
    ["a missing name", { name: undefined }],
    ["a non-string name", { name: 12 }],
    ["a name shorter than two characters after trimming", { name: " a " }],
    ["a name longer than 100 characters", { name: "a".repeat(101) }],
    ["a missing phone", { phone: undefined }],
    ["a non-string phone", { phone: 123456 }],
    ["a phone shorter than six characters after trimming", { phone: " 12345 " }],
    ["a phone longer than thirty characters", { phone: "1".repeat(31) }],
    ["a phone containing letters", { phone: "12345a" }],
    ["a phone containing unsupported punctuation", { phone: "123.456" }],
    ["an address longer than 200 characters", { address: "a".repeat(201) }],
    ["a non-string address", { address: 12 }],
  ])("rejects %s", (_, overrides) => {
    expect(customerSchema.safeParse({ ...validCustomer, ...overrides }).success).toBe(false);
  });

  it("accepts an omitted or empty address", () => {
    expect(customerSchema.safeParse({ name: "Hala", phone: "123456" }).success).toBe(true);
    expect(customerSchema.safeParse({ ...validCustomer, address: "" }).success).toBe(true);
  });

  it("accepts inclusive name phone and address limits", () => {
    expect(customerSchema.safeParse({ name: "ab", phone: "123456", address: "" }).success).toBe(true);
    expect(customerSchema.safeParse({ name: "a".repeat(100), phone: "1".repeat(30), address: "a".repeat(200) }).success).toBe(true);
  });

  it("trims the name phone and address", () => {
    const result = customerSchema.safeParse({ name: " Hala ", phone: " 123456 ", address: " Beirut " });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toEqual({ name: "Hala", phone: "123456", address: "Beirut" });
  });
});

describe("assignVisitSchema", () => {
  it("accepts a technician identifier", () => {
    expect(assignVisitSchema.safeParse({ technicianId: "technician-1" }).success).toBe(true);
  });

  it.each([undefined, "", 12])("rejects a missing empty or non-string technician identifier (%s)", (technicianId) => {
    expect(assignVisitSchema.safeParse({ technicianId }).success).toBe(false);
  });
});

describe("completeVisitSchema", () => {
  it("accepts all eight checklist answers and a valid summary", () => {
    expect(completion().results).toHaveLength(8);
    expect(completeVisitSchema.safeParse(completion()).success).toBe(true);
  });

  it.each([7, 9])("rejects a checklist with %s answers", (count) => {
    const input = completion();
    input.results = count === 7 ? input.results.slice(0, 7) : [...input.results, input.results[0]];
    expect(completeVisitSchema.safeParse(input).success).toBe(false);
  });

  it("rejects the same item answered twice", () => {
    const input = completion();
    input.results[1] = { ...input.results[0] };
    expect(completeVisitSchema.safeParse(input).success).toBe(false);
  });

  it.each([undefined, "", "   "])("rejects an issue without a nonblank note (%s)", (notes) => {
    const input = completion();
    input.results[0] = { ...input.results[0], status: "ISSUE", notes };
    expect(completeVisitSchema.safeParse(input).success).toBe(false);
  });

  it("accepts an issue with a note and an item marked not applicable", () => {
    const input = completion();
    input.results[0] = { ...input.results[0], status: "ISSUE", notes: "Corrosion needs attention" };
    input.results[1].status = "NOT_APPLICABLE";
    expect(completeVisitSchema.safeParse(input).success).toBe(true);
  });

  it.each([
    ["missing results", { results: undefined }],
    ["non-array results", { results: "answers" }],
    ["a missing summary", { summary: undefined }],
    ["a non-string summary", { summary: 12 }],
    ["an empty summary", { summary: "" }],
    ["a whitespace-only summary", { summary: "   " }],
    ["a summary over 1000 characters", { summary: "a".repeat(1001) }],
    ["recommendations over 1000 characters", { recommendations: "a".repeat(1001) }],
    ["non-string recommendations", { recommendations: 12 }],
  ])("rejects %s", (_, overrides) => {
    expect(completeVisitSchema.safeParse({ ...completion(), ...overrides }).success).toBe(false);
  });

  it.each([
    ["an unknown item key", { itemKey: "unknown" }],
    ["a missing item key", { itemKey: undefined }],
    ["an unknown status", { status: "UNKNOWN" }],
    ["a missing status", { status: undefined }],
    ["notes over 500 characters", { notes: "a".repeat(501) }],
    ["non-string notes", { notes: 12 }],
  ])("rejects %s in an answer", (_, overrides) => {
    const input = completion();
    const results = input.results.map((answer, index) => index === 0 ? { ...answer, ...overrides } : answer);
    expect(completeVisitSchema.safeParse({ ...input, results }).success).toBe(false);
  });

  it("accepts omitted recommendations and notes on items without issues", () => {
    const input = completion();
    delete input.recommendations;
    expect(completeVisitSchema.safeParse(input).success).toBe(true);
  });

  it("trims summary recommendations and notes", () => {
    const input = completion();
    input.summary = " Cleaned ";
    input.recommendations = " Check next month ";
    input.results[0].notes = " All clear ";
    const result = completeVisitSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.summary).toBe("Cleaned");
      expect(result.data.recommendations).toBe("Check next month");
      expect(result.data.results[0].notes).toBe("All clear");
    }
  });

  it("accepts the inclusive summary recommendations and notes limits", () => {
    const input = completion();
    input.summary = "a".repeat(1000);
    input.recommendations = "a".repeat(1000);
    input.results[0].notes = "a".repeat(500);
    expect(completeVisitSchema.safeParse(input).success).toBe(true);
  });
});
