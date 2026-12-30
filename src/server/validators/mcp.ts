import { z } from "zod";

export const mcpEntitySchema = z.enum([
  "customers", "systems", "plans", "subscriptions", "visits", "reports", "technicians",
]);
const id = z.string().trim().min(1).max(128);
const day = z.iso.date();

export const mcpSearchSchema = z.strictObject({
  entity: mcpEntitySchema,
  query: z.string().trim().max(100).default(""),
  customerId: id.optional(),
  systemId: id.optional(),
  technicianId: id.optional(),
  status: z.enum(["SCHEDULED", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "CANCELED"]).optional(),
  from: day.optional(),
  to: day.optional(),
  page: z.number().int().min(1).max(1000).default(1),
  pageSize: z.number().int().min(1).max(25).default(10),
}).refine((input) => !input.from || !input.to || input.from <= input.to, {
  message: "The from date must be on or before the to date.", path: ["to"],
}).superRefine((input, context) => {
  const allowed = {
    customerId: ["customers", "systems", "subscriptions", "visits", "reports"],
    systemId: ["systems", "subscriptions", "visits", "reports"],
    technicianId: ["technicians", "visits", "reports"],
    status: ["visits", "reports"], from: ["visits", "reports"], to: ["visits", "reports"],
  };
  for (const [field, entities] of Object.entries(allowed)) {
    if (input[field as keyof typeof input] !== undefined && !entities.includes(input.entity)) {
      context.addIssue({ code: "custom", path: [field], message: `${field} is not a filter for ${input.entity}.` });
    }
  }
});

export const mcpFetchSchema = z.strictObject({ entity: mcpEntitySchema, id });
export const mcpPageSchema = z.strictObject({
  page: z.number().int().min(1).max(1000).default(1),
  pageSize: z.number().int().min(1).max(25).default(10),
});
export type McpEntity = z.infer<typeof mcpEntitySchema>;
export type McpSearch = z.infer<typeof mcpSearchSchema>;
