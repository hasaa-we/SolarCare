import { z } from "zod";

// The [token] segment of /api/public/reports/[token]. The real format check is in the service.
export const tokenParamSchema = z.object({
  token: z.string().min(1).max(200),
});
