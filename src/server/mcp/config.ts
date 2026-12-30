import "server-only";

export const MCP_READ_SCOPE = "solarcare:read";
export const mcpEnabled = () => process.env.SOLARCARE_MCP_ENABLED === "true";

export function mcpConfig() {
  // A fixed configured URL, never the caller's Host / forwarded headers.
  const origin = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000");
  if (origin.username || origin.password || origin.search || origin.hash || origin.pathname !== "/") {
    throw new Error("BETTER_AUTH_URL must be the SolarCare origin without a path, query, or credentials.");
  }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if (origin.protocol !== "https:" && !(origin.protocol === "http:" && loopback)) {
    throw new Error("MCP requires HTTPS outside local development.");
  }
  return { origin: origin.origin, resource: `${origin.origin}/api/mcp` };
}
