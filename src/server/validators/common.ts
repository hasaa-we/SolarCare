import { z } from "zod";

// Validates the [id] segment of a URL like /api/customers/[id]
export const idParamSchema = z.object({
  id: z.string().min(1).max(100),
});
