// Run on the customer's network. Only the selected Home Assistant entities are read.
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const groups = ["inverter", "panels", "battery", "wiring", "other"];

function required(env, name) {
  if (!env[name]) throw new Error(`Set ${name} in the local monitoring configuration.`);
  return env[name];
}

function entityId(value) {
  if (!/^[a-z_]+\.[a-z0-9_]+$/.test(value)) throw new Error("Invalid Home Assistant entity ID.");
  return value;
}

function baseUrl(value, allowLan = false) {
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash) throw new Error("Use a base URL without credentials or query parameters.");
  if (url.protocol !== "https:" && !(url.protocol === "http:" && (allowLan || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))) {
    throw new Error("Use HTTPS for the SolarCare destination.");
  }
  return url.origin;
}

export function bridgeConfig(env) {
  const alarms = JSON.parse(env.HA_ALARMS || "[]");
  if (!Array.isArray(alarms) || alarms.length > 64) throw new Error("HA_ALARMS must be a list of up to 64 binary sensors.");
  for (const alarm of alarms) {
    entityId(alarm.entity);
    if (!alarm.entity.startsWith("binary_sensor.") || !groups.includes(alarm.component) ||
      !["fault", "warning"].includes(alarm.severity) || typeof alarm.message !== "string" ||
      !alarm.message.trim() || alarm.message.length > 240) throw new Error("Check the alarm sensor mapping.");
  }
  const measurements = [
    ["pvWatts", env.HA_PV_ENTITY], ["loadWatts", env.HA_LOAD_ENTITY], ["batteryPercent", env.HA_BATTERY_ENTITY],
  ].filter(([, id]) => id).map(([field, id]) => [field, entityId(id)]);
  if (!measurements.length && !alarms.length) throw new Error("Configure at least one measurement or alarm entity.");
  const destination = env.SOLARCARE_URL && baseUrl(env.SOLARCARE_URL);
  return {
    ha: baseUrl(required(env, "HA_URL"), true), haToken: required(env, "HA_TOKEN"),
    timestamp: entityId(required(env, "HA_TIMESTAMP_ENTITY")), measurements, alarms,
    destination, gatewayToken: destination && required(env, "SOLARCARE_GATEWAY_TOKEN"),
  };
}

export async function collectSnapshot(config, read) {
  // Use the collector's own sample time. Re-reading cached entities must not create fresh data.
  const first = (await read(config.timestamp)).state;
  if (!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(first) || !Number.isFinite(Date.parse(first))) {
    throw new Error("No timestamped device sample available.");
  }
  const snapshot = { observedAt: new Date(first).toISOString(), status: "unknown" };
  let hasMeasurement = false;
  for (const [field, id] of config.measurements) {
    const { state, attributes } = await read(id);
    if (["unknown", "unavailable", ""].includes(state)) continue;
    const unit = attributes?.unit_of_measurement;
    const value = Number(state);
    if (!Number.isFinite(value) || value < 0) throw new Error(`Invalid reading from ${id}.`);
    if (field === "batteryPercent" ? unit !== "%" || value > 100 : !["W", "kW"].includes(unit)) {
      throw new Error(`Unexpected unit or range for ${id}.`);
    }
    snapshot[field] = unit === "kW" ? value * 1000 : value;
    hasMeasurement = true;
  }
  const active = [];
  let allKnown = config.alarms.length > 0;
  for (const { entity, component, severity, message } of config.alarms) {
    const { state } = await read(entity);
    if (state === "on") active.push({ component, severity, message });
    else if (state !== "off") allKnown = false;
  }
  if (active.length || allKnown) snapshot.alarms = active;
  if (active.length) snapshot.status = active.some(a => a.severity === "fault") ? "fault" : "warning";
  else if (allKnown || (hasMeasurement && !config.alarms.length)) snapshot.status = "online";
  if ((await read(config.timestamp)).state !== first) throw new Error("Device updated during collection; retry the reading.");
  return snapshot;
}

async function main() {
  const config = bridgeConfig(process.env);
  const once = process.argv.includes("--once");
  const read = async id => {
    const response = await fetch(`${config.ha}/api/states/${id}`, {
      headers: { Authorization: `Bearer ${config.haToken}` }, redirect: "error", signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Home Assistant returned ${response.status} for ${id}.`);
    return response.json();
  };
  do {
    try {
      const snapshot = await collectSnapshot(config, read);
      if (config.destination) {
        const response = await fetch(`${config.destination}/api/monitoring/readings`, {
          method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
          headers: { Authorization: `Bearer ${config.gatewayToken}`, "Content-Type": "application/json" },
          body: JSON.stringify(snapshot),
        });
        if (!response.ok) throw new Error(`SolarCare returned ${response.status}.`);
      }
      console.log(JSON.stringify(snapshot));
    } catch (error) {
      if (once) throw error;
      console.error(error.message);
    }
    if (!once) await delay(60_000);
  } while (!once);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
