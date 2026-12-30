import { z } from "zod";

// Query string of GET /api/visits: /api/visits?assignedToMe=true
export const visitListQuerySchema = z.object({
  assignedToMe: z.enum(["true", "false"]).optional(),
});
