import { describe, expect, it } from "vitest";
import { monitoringStatus, snapshotSchema } from "@/lib/monitoring";
import { bridgeConfig, collectSnapshot } from "../../scripts/monitor-home.mjs";

const captured = "2026-11-19T12:06:00Z";
const config = bridgeConfig({
  HA_URL: "http://localhost:8123", HA_TOKEN: "test", HA_TIMESTAMP_ENTITY: "sensor.sample_time",
  HA_PV_ENTITY: "sensor.pv", HA_ALARMS: JSON.stringify([
    { entity: "binary_sensor.fan", component: "inverter", severity: "fault", message: "Fan fault" },
  ]),
});
function read(fan: string, watts = "0.354") {
  return async (id: string) => {
    if (id === "sensor.sample_time") return { state: captured };
    if (id === "binary_sensor.fan") return { state: fan };
    return { state: watts, attributes: { unit_of_measurement: "kW" } };
  };
}

describe("equipment monitoring", () => {
  it("uses the device time, normalizes power units and includes only signaled alarms", async () => {
    const snapshot = snapshotSchema.parse(await collectSnapshot(config, read("on")));
    expect(snapshot.pvWatts).toBe(354);
    expect(Date.parse(snapshot.observedAt)).toBe(Date.parse(captured));
    expect(snapshot.alarms).toEqual([{ component: "inverter", severity: "fault", message: "Fan fault" }]);
    expect(monitoringStatus(snapshot, Date.parse(captured))).toBe("Fault reported");
    expect(monitoringStatus(snapshot, Date.parse(captured) + 16 * 60_000)).toBe("Reading overdue");
  });
  it("distinguishes an empty alarm list, a missing sensor, and real zero power", async () => {
    expect(await collectSnapshot(config, read("off", "0"))).toMatchObject({ pvWatts: 0, alarms: [], status: "online" });
    const missing = await collectSnapshot(config, read("unavailable", "unknown"));
    expect(missing.status).toBe("unknown");
    expect(missing).not.toHaveProperty("alarms");
    expect(missing).not.toHaveProperty("pvWatts");
  });
  it("refuses to publish an observation without an acquisition time", async () => {
    await expect(collectSnapshot(config, async () => ({ state: "unknown" }))).rejects.toThrow("timestamp");
  });
});
