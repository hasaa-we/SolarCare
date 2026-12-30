import { z } from "zod";
import { CHECKLIST_ITEM_KEYS, CHECKLIST_STATUSES } from "@/lib/checklist";

export const assignVisitSchema = z.object({
  technicianId: z.string().min(1, "Choose a technician").nullable(),
});
export type AssignVisitInput = z.infer<typeof assignVisitSchema>;

export const checklistAnswerSchema = z.object({
  itemKey: z.enum(CHECKLIST_ITEM_KEYS),
  status: z.enum(CHECKLIST_STATUSES),
  notes: z.string().trim().max(500, "Keep notes under 500 characters").optional(),
});

export const completeVisitSchema = z
  .object({
    results: z
      .array(checklistAnswerSchema)
      .length(CHECKLIST_ITEM_KEYS.length, "Answer every checklist item"),
    summary: z
      .string()
      .trim()
      .min(1, "Write a short summary of the visit")
      .max(1000, "Keep the summary under 1000 characters"),
    recommendations: z.string().trim().max(1000, "Keep it under 1000 characters").optional(),
  })
  .superRefine((value, ctx) => {
    // The server enforces the rules the phone screen also checks
    const seen = new Set<string>();
    value.results.forEach((result, index) => {
      if (seen.has(result.itemKey)) {
        ctx.addIssue({
          code: "custom",
          message: "Each checklist item can only be answered once",
          path: ["results", index, "itemKey"],
        });
      }
      seen.add(result.itemKey);
      if (result.status === "ISSUE" && !result.notes) {
        ctx.addIssue({
          code: "custom",
          message: "Add a note to every item marked Issue",
          path: ["results", index, "notes"],
        });
      }
    });
  });
export type CompleteVisitInput = z.infer<typeof completeVisitSchema>;
