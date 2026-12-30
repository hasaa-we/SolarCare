import { z } from "zod";

export const customerSchema = z.object({
  name: z.string().trim().min(2, "Enter the customer's name").max(100),
  phone: z
    .string()
    .trim()
    .min(6, "Enter a phone number")
    .max(30)
    .regex(/^[+0-9\s()-]+$/, "Use digits, spaces, + or -"),
  address: z.string().trim().max(200).optional(),
});

export type CustomerInput = z.infer<typeof customerSchema>;
