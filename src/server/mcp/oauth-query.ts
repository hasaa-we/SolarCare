import "server-only";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { auth } from "@/server/auth/auth";
import { MCP_READ_SCOPE, mcpConfig } from "@/server/mcp/config";

export type OAuthPageParams = Record<string, string | string[] | undefined>;

export async function verifiedOAuthQuery(input: OAuthPageParams) {
  const all = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) all.append(key, item);
  }
  const keys = new Set(["sig", "ba_param", ...all.getAll("ba_param")]);
  const query = new URLSearchParams([...all].filter(([key]) => keys.has(key))).toString();
  if (!query || query.length > 16_384) return null;
  const { secret } = await auth.$context;
  if (!await verifyOAuthQueryParams(query, secret)) return null;
  const params = new URLSearchParams(query);
  const scopes = (params.get("scope") ?? "").split(" ").filter(Boolean);
  const allowedScopes = new Set(["openid", "profile", "offline_access", MCP_READ_SCOPE]);
  if (!scopes.includes(MCP_READ_SCOPE) || scopes.some((scope) => !allowedScopes.has(scope))) return null;
  const resources = params.getAll("resource");
  if (resources.length !== 1 || resources[0] !== mcpConfig().resource) return null;
  return { query, params, scopes };
}
