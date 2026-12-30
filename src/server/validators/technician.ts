import { z } from "zod";

export const createTechnicianSchema = z.object({
  name: z.string().trim().min(2, "Enter the technician's name").max(100),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters").max(128, "Use at most 128 characters"),
});

export type CreateTechnicianInput = z.infer<typeof createTechnicianSchema>;

export const updateTechnicianSchema = createTechnicianSchema.pick({ name: true, email: true });
export type UpdateTechnicianInput = z.infer<typeof updateTechnicianSchema>;
