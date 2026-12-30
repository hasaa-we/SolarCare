import { z } from "zod";
import { BATTERY_TYPES, INVERTER_TYPES, PANEL_TYPES } from "@/lib/equipment";

const text = z.string().trim().max(100).optional();

export const systemSchema = z.object({
  customerId: z.string().min(1, "Choose a customer"),

  panelBrand: text,
  panelModel: text,
  panelType: z.enum(PANEL_TYPES).optional(),
  panelCount: z.number().int().min(1).max(2000).optional(),
  panelWattage: z.number().int().min(50).max(1000).optional(), // watts per panel

  inverterBrand: text,
  inverterModel: text,
  inverterType: z.enum(INVERTER_TYPES).optional(),
  inverterPowerWatts: z.number().int().min(300).max(100000).optional(),
  inverterCount: z.number().int().min(1).max(20),

  batteryBrand: text,
  batteryModel: text,
  batteryType: z.enum(BATTERY_TYPES).optional(),
  batteryCount: z.number().int().min(0).max(100),
  batteryVoltage: z.number().int().min(2).max(1000).optional(), // volts per battery
  batteryCapacityAh: z.number().int().min(1).max(20000).optional(), // Ah per battery

  installedAt: z.iso.date("Enter the installation date"), // "YYYY-MM-DD"
  notes: z.string().trim().max(1000).optional(),
});

export type SystemInput = z.infer<typeof systemSchema>;
