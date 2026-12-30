import "server-only";
import { requireMcpAuth } from "@better-auth/mcp";
import { auth } from "@/server/auth/auth";
import { AppError } from "@/server/errors";
import { MCP_READ_SCOPE, mcpConfig, mcpEnabled } from "@/server/mcp/config";
import { createSolarCareHandler } from "@/server/mcp/server";
import { mcpService } from "@/server/services/mcp.service";

export async function handleMcpRequest(request: Request): Promise<Response> {
  if (!mcpEnabled()) return new Response(null, { status: 404 });
  const { origin, resource } = mcpConfig();
  const requestOrigin = request.headers.get("origin");
  if (requestOrigin && requestOrigin !== origin && requestOrigin !== "https://chatgpt.com") {
    return new Response(null, { status: 403 });
  }
  const protectedHandler = requireMcpAuth(auth, async (req, claims) => {
    try {
      const user = await mcpService.resolveActor(claims);
      const handler = createSolarCareHandler(user);
      return await handler.fetch(req);
    } catch (error) {
      if (error instanceof AppError && error.status === 401) {
        return Response.json({ error: "invalid_token", error_description: error.message }, {
          status: 401,
          headers: { "WWW-Authenticate": `Bearer error="invalid_token", resource_metadata="${origin}/.well-known/oauth-protected-resource/api/mcp"` },
        });
      }
      // No raw errors or request details: these may contain private data or tokens.
      return Response.json({ error: "server_error", error_description: "SolarCare is temporarily unavailable." }, { status: 503 });
    }
  }, { resource, requiredScopes: [MCP_READ_SCOPE] });

  // Let hosts discover tool definitions before connecting an account. The SDK
  // handles protocol validation; anonymous tool calls return an OAuth challenge
  // without invoking services. Never downgrade supplied invalid credentials.
  const anonymousDiscovery = request.method === "POST" && !request.headers.has("authorization") && !request.headers.has("dpop");
  const response = anonymousDiscovery
    ? await createSolarCareHandler().fetch(request)
    : await protectedHandler(request);
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("Vary", "Origin, Authorization");
  if (requestOrigin) {
    headers.set("Access-Control-Allow-Origin", requestOrigin);
    headers.set("Access-Control-Expose-Headers", "WWW-Authenticate");
  }
  return new Response(response.body, { status: response.status, headers });
}

export function mcpOptions(request: Request) {
  if (!mcpEnabled()) return new Response(null, { status: 404 });
  const allowed = [mcpConfig().origin, "https://chatgpt.com"];
  const origin = request.headers.get("origin");
  if (origin && !allowed.includes(origin)) return new Response(null, { status: 403 });
  return new Response(null, { status: 204, headers: {
    ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept, MCP-Protocol-Version, MCP-Session-Id, DPoP",
    "Access-Control-Expose-Headers": "WWW-Authenticate", "Vary": "Origin", "Cache-Control": "no-store",
  } });
}
