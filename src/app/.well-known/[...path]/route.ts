import { oauthProviderAuthServerMetadata, oauthProviderOpenIdConfigMetadata } from "@better-auth/oauth-provider";
import { auth } from "@/server/auth/auth";
import { mcpEnabled } from "@/server/mcp/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const authorizationPaths = new Set(["/.well-known/oauth-authorization-server", "/.well-known/oauth-authorization-server/api/auth"]);
const oidcPaths = new Set(["/.well-known/openid-configuration", "/.well-known/openid-configuration/api/auth"]);
const resourcePaths = new Set(["/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/api/mcp"]);

export async function GET(request: Request) {
  if (!mcpEnabled()) return new Response(null, { status: 404 });
  const path = new URL(request.url).pathname;
  const options = { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } };
  if (authorizationPaths.has(path)) return oauthProviderAuthServerMetadata(auth, options)(request);
  if (oidcPaths.has(path)) return oauthProviderOpenIdConfigMetadata(auth, options)(request);
  if (resourcePaths.has(path)) {
    // Better Auth's MCP plugin owns the resource metadata, so issuer/scope
    // declarations cannot drift from its token verifier.
    const response = await auth.handler(request);
    const headers = new Headers(response.headers);
    headers.set("Access-Control-Allow-Origin", "*");
    headers.set("Cache-Control", "no-store");
    return new Response(response.body, { status: response.status, headers });
  }
  return new Response(null, { status: 404 });
}
