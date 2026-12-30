import { z } from "zod";

// Rules for selling a plan to one solar system. Shared by the dialog and the API.
export const sellPlanSchema = z.object({
  solarSystemId: z.string().min(1, "Choose a system"),
  planId: z.string().min(1, "Choose a plan"),
  startDate: z
    .string()
    .min(1, "Choose a start date")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date"),
});

export type SellPlanInput = z.infer<typeof sellPlanSchema>;
