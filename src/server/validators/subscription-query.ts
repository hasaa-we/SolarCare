import { z } from "zod";

// Query string of GET /api/subscriptions: /api/subscriptions?solarSystemId=...
export const subscriptionListQuerySchema = z.object({
  solarSystemId: z.string().min(1).max(100).optional(),
});
