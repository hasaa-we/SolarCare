import { z } from "zod";
import { CURRENCIES } from "@/lib/plans";

export const planSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a plan name").max(100),
    price: z.number("Enter a price").min(0, "The price cannot be negative").max(99_999_999),
    currency: z.enum(CURRENCIES),
    intervalMonths: z.number("Choose the interval").int().min(1).max(12), // months between visits
    durationMonths: z.number("Choose the duration").int().min(1).max(60), // total length in months
  })
  .refine((plan) => plan.durationMonths >= plan.intervalMonths, {
    message: "The plan must last at least as long as the interval between visits",
    path: ["durationMonths"],
  });

export type PlanInput = z.infer<typeof planSchema>;
