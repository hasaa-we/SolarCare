import { z } from "zod";

// Query string of GET /api/systems: /api/systems?customerId=...
export const systemListQuerySchema = z.object({
  customerId: z.string().min(1).max(100).optional(),
});
