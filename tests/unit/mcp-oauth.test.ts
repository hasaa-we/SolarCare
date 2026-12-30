import { createHash, randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "@/server/auth/session";
import { mcpRepo } from "@/server/repositories/mcp.repository";
import { dashboardService } from "@/server/services/dashboard.service";
import { renewalService } from "@/server/services/renewal.service";

const fixture = vi.hoisted(() => ({
  db: Object.fromEntries(["user", "session", "account", "verification", "jwks", "oauthClient", "oauthResource", "oauthClientResource", "oauthAccessToken", "oauthRefreshToken", "oauthConsent", "oauthClientAssertion"].map((key) => [key, []])) as Record<string, Record<string, unknown>[]>,
  actor: null as AuthUser | null,
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db/prisma", () => ({ prisma: {} }));
vi.mock("better-auth/adapters/prisma", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return { prismaAdapter: () => memoryAdapter(fixture.db) };
});
vi.mock("@better-auth/cimd/node", () => ({ fetchClientMetadataResource: vi.fn(async () => Response.json({
  client_id: "https://chatgpt.com/oauth/client.json", client_name: "ChatGPT test fixture",
  redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect"],
  token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"], response_types: ["code"],
})) }));
vi.mock("@/server/repositories/mcp.repository", () => ({ mcpRepo: {
  findActor: vi.fn(async () => fixture.actor), search: vi.fn(async () => []), get: vi.fn(async () => null),
} }));
vi.mock("@/server/services/dashboard.service", () => ({ dashboardService: { get: vi.fn() } }));
vi.mock("@/server/services/renewal.service", () => ({ renewalService: { list: vi.fn(async () => []) } }));

const origin = "http://localhost:3000";
const resource = `${origin}/api/mcp`;
const clientId = "https://chatgpt.com/oauth/client.json";
const redirectUri = "https://chatgpt.com/connector_platform_oauth_redirect";
const password = "OAuth-test-only-Password-2026";
let auth: typeof import("@/server/auth/auth")["auth"];
let handleMcp: typeof import("@/server/mcp/http")["handleMcpRequest"];
let verifyQuery: typeof import("@/server/mcp/oauth-query")["verifiedOAuthQuery"];

function pageParams(url: URL) {
  return Object.fromEntries([...new Set(url.searchParams.keys())].map((key) => {
    const values = url.searchParams.getAll(key);
    return [key, values.length === 1 ? values[0] : values];
  }));
}
function form(path: string, body: Record<string, string>) {
  return new Request(`${origin}/api/auth/${path}`, { method: "POST", headers: {
    "Content-Type": "application/x-www-form-urlencoded", "Origin": origin,
  }, body: new URLSearchParams(body) });
}
function rpc(method: string, params?: unknown, token?: string) {
  return new Request(resource, { method: "POST", headers: {
    "Content-Type": "application/json", "Accept": "application/json, text/event-stream",
    "MCP-Protocol-Version": "2025-06-18", ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, ...(params ? { params } : {}) }) });
}
async function rpcJson(response: Response) {
  const text = await response.text();
  if (response.headers.get("content-type")?.includes("text/event-stream")) {
    const data = text.split("\n").filter((line) => line.startsWith("data: ")).map((line) => line.slice(6));
    return JSON.parse(data.at(-1)!);
  }
  return JSON.parse(text);
}

beforeAll(async () => {
  vi.stubEnv("SOLARCARE_MCP_ENABLED", "true");
  vi.stubEnv("BETTER_AUTH_URL", origin);
  vi.stubEnv("BETTER_AUTH_SECRET", "test-only-mcp-auth-secret-with-more-than-32-characters");
  ({ auth } = await import("@/server/auth/auth"));
  ({ handleMcpRequest: handleMcp } = await import("@/server/mcp/http"));
  ({ verifiedOAuthQuery: verifyQuery } = await import("@/server/mcp/oauth-query"));
  // JWKS is the only network access the verifier needs; serve the REAL auth
  // endpoint in memory. No network, real database, or production secret is used.
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url !== `${origin}/api/auth/jwks`) throw new Error("Unexpected network access in OAuth test");
    return auth.handler(new Request(url));
  }));
  const result = await auth.api.signUpEmail({ body: { name: "MCP owner", email: "mcp-owner@example.test", password } });
  fixture.actor = { id: result.user.id, name: result.user.name, email: result.user.email, role: "OWNER", businessId: "test-company-a" };
  Object.assign(fixture.db.user.find((user) => user.id === result.user.id)!, { role: "OWNER", businessId: fixture.actor.businessId });
}, 30_000);
afterAll(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

async function authorize() {
  const verifier = randomBytes(32).toString("base64url");
  const params = new URLSearchParams({
    client_id: clientId, response_type: "code", redirect_uri: redirectUri,
    scope: "openid profile offline_access solarcare:read", resource, state: "test-state", prompt: "consent",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256",
  });
  const response = await auth.handler(new Request(`${origin}/api/auth/oauth2/authorize?${params}`));
  expect(response.status).toBe(302);
  const loginUrl = new URL(response.headers.get("location")!, origin);
  expect(loginUrl.pathname).toBe("/connect/chatgpt/sign-in");
  const query = await verifyQuery(pageParams(loginUrl));
  expect(query).not.toBeNull();
  const login = await auth.handler(new Request(`${origin}/api/auth/sign-in/email`, {
    method: "POST", headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ email: "mcp-owner@example.test", password, oauth_query: query!.query }),
  }));
  expect(login.status).toBe(200);
  const cookie = login.headers.getSetCookie().map((item) => item.split(";")[0]).join("; ");
  const loginData = await login.json();
  expect(loginData.redirect).toBe(true);
  const consentUrl = new URL(loginData.url, origin);
  expect(consentUrl.pathname).toBe("/connect/chatgpt/consent");
  const consentQuery = await verifyQuery(pageParams(consentUrl));
  expect(consentQuery).not.toBeNull();
  const consent = await auth.handler(new Request(`${origin}/api/auth/oauth2/consent`, {
    method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie, Origin: origin },
    body: JSON.stringify({ accept: true, oauth_query: consentQuery!.query }),
  }));
  expect(consent.status).toBe(200);
  const callback = new URL((await consent.json()).url);
  expect(callback.origin + callback.pathname).toBe(redirectUri);
  expect(callback.searchParams.get("state")).toBe("test-state");
  expect(callback.searchParams.get("iss")).toBe(`${origin}/api/auth`);
  return { code: callback.searchParams.get("code")!, verifier, loginUrl };
}

describe("SolarCare OAuth and MCP HTTP contract", () => {
  it("publishes consistent public resource and issuer discovery without requiring a cookie", async () => {
    const { GET } = await import("@/app/.well-known/[...path]/route");
    const protectedResource = await GET(new Request(`${origin}/.well-known/oauth-protected-resource/api/mcp`));
    expect(protectedResource.status).toBe(200);
    const metadata = await protectedResource.json();
    expect(metadata).toMatchObject({ resource, authorization_servers: [`${origin}/api/auth`], scopes_supported: ["solarcare:read"] });
    const server = await GET(new Request(`${origin}/.well-known/oauth-authorization-server/api/auth`));
    const configuration = await server.json();
    expect(configuration).toMatchObject({ issuer: metadata.authorization_servers[0], authorization_response_iss_parameter_supported: true,
      client_id_metadata_document_supported: true, code_challenge_methods_supported: ["S256"] });
    expect(configuration.registration_endpoint).toBeUndefined();
    expect((await GET(new Request(`${origin}/.well-known/not-an-endpoint`))).status).toBe(404);
  });
  it("allows public initialization and tool discovery, with the required OAuth and profile declarations", async () => {
    const initialization = await rpcJson(await handleMcp(rpc("initialize", {
      protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "ChatGPT fixture", version: "1.0.0" },
    })));
    expect(initialization.result.serverInfo.name).toBe("SolarCare");
    const response = await handleMcp(rpc("tools/list"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const list = await rpcJson(response);
    expect(list.result.tools).toHaveLength(5);
    for (const tool of list.result.tools) {
      expect(tool._meta.securitySchemes).toEqual([{ type: "oauth2", scopes: ["solarcare:read"] }]);
    }
    const profile = list.result.tools.find((tool: { name: string }) => tool.name === "solarcare_profile");
    expect(profile._meta["openai/profile"]).toBe(true);
    expect(profile.outputSchema).toMatchObject({ type: "object", required: ["id", "name", "nickname"], additionalProperties: false });
    expect(profile.outputSchema.properties.id).toMatchObject({ type: "string", minLength: 1, pattern: "\\S" });
  });
  it("prompts for sign-in on every anonymous tool call without reading any account or business records", async () => {
    const readers = [mcpRepo.findActor, mcpRepo.search, mcpRepo.get, dashboardService.get, renewalService.list];
    const callsBefore = readers.map((reader) => vi.mocked(reader).mock.calls.length);
    for (const [name, args] of [
      ["solarcare_profile", {}], ["solarcare_search", { entity: "reports" }],
      ["solarcare_get_record", { entity: "customers", id: "not-authorized" }],
      ["solarcare_overview", {}], ["solarcare_renewals", {}],
    ] as const) {
      const request = rpc("tools/call", { name, arguments: args });
      // Browser cookies are not a substitute for MCP OAuth credentials.
      request.headers.set("Cookie", "better-auth.session_token=not-an-oauth-credential");
      const result = (await rpcJson(await handleMcp(request))).result;
      expect(result.isError, name).toBe(true);
      expect(result.structuredContent, name).toBeUndefined();
      expect(result._meta["mcp/www_authenticate"]).toEqual([
        expect.stringContaining(`resource_metadata="${origin}/.well-known/oauth-protected-resource/api/mcp"`),
      ]);
      expect(result._meta["mcp/www_authenticate"][0]).toContain('error="insufficient_scope"');
      expect(result._meta["mcp/www_authenticate"][0]).toContain("error_description=");
    }
    expect(readers.map((reader) => vi.mocked(reader).mock.calls.length)).toEqual(callsBefore);
    const get = await handleMcp(new Request(resource));
    expect(get.status).toBe(401);
    expect(get.headers.get("www-authenticate")).toContain("oauth-protected-resource");
    const invalid = rpc("tools/list");
    invalid.headers.set("Authorization", "Bearer invalid-token");
    expect((await handleMcp(invalid)).status).toBe(401);
    const proofWithoutToken = rpc("tools/list");
    proofWithoutToken.headers.set("DPoP", "invalid-proof");
    expect((await handleMcp(proofWithoutToken)).status).toBe(401);
  });
  it("performs CIMD, login, explicit consent, PKCE exchange and a read-only tool call", async () => {
    const { code, verifier, loginUrl } = await authorize();
    const changed = new URL(loginUrl);
    changed.searchParams.set("redirect_uri", "https://attacker.example/callback");
    expect(await verifyQuery(pageParams(changed))).toBeNull();
    const response = await auth.handler(form("oauth2/token", {
      grant_type: "authorization_code", client_id: clientId, code, code_verifier: verifier, redirect_uri: redirectUri, resource,
    }));
    expect(response.status).toBe(200);
    const tokens = await response.json();
    expect(tokens.access_token).toBeTruthy();
    expect(tokens.refresh_token).toBeTruthy();
    const tools = await handleMcp(rpc("tools/list", undefined, tokens.access_token));
    expect(tools.status).toBe(200);
    const list = await rpcJson(tools);
    expect(list.result.tools).toHaveLength(5);
    expect(list.result.tools.every((tool: { annotations: { readOnlyHint: boolean } }) => tool.annotations.readOnlyHint)).toBe(true);
    const profile = await handleMcp(rpc("tools/call", { name: "solarcare_profile", arguments: {} }, tokens.access_token));
    expect(profile.status).toBe(200);
    const identity = (await rpcJson(profile)).result.structuredContent;
    expect(identity).toEqual({ id: fixture.actor!.id, name: "MCP owner", nickname: "SolarCare owner" });
    const originalActor = fixture.actor!;
    try {
      fixture.actor = { ...originalActor, name: "Renamed owner" };
      const reconnect = await authorize();
      const reconnectTokens = await (await auth.handler(form("oauth2/token", {
        grant_type: "authorization_code", client_id: clientId, code: reconnect.code,
        code_verifier: reconnect.verifier, redirect_uri: redirectUri, resource,
      }))).json();
      const reconnected = await rpcJson(await handleMcp(rpc("tools/call", {
        name: "solarcare_profile", arguments: {},
      }, reconnectTokens.access_token)));
      expect(reconnected.result.structuredContent).toEqual({ ...identity, name: "Renamed owner" });
    } finally {
      fixture.actor = originalActor;
    }
    const tampered = `${tokens.access_token.slice(0, -5)}XXXXX`;
    expect((await handleMcp(rpc("tools/list", undefined, tampered))).status).toBe(401);
    const replay = await auth.handler(form("oauth2/token", {
      grant_type: "authorization_code", client_id: clientId, code, code_verifier: verifier, redirect_uri: redirectUri, resource,
    }));
    expect(replay.status).toBe(400);
  });
  it("enforces read scope, audience, issuer, expiration and current account membership", async () => {
    const payload = { sub: fixture.actor!.id, azp: clientId, scope: "solarcare:read", solarcare_business_id: fixture.actor!.businessId };
    async function mint(extra: Record<string, unknown> = {}, options = {}) {
      return (await auth.api.signJWT({ body: { payload: { ...payload, ...extra }, overrideOptions: {
        jwt: { issuer: `${origin}/api/auth`, audience: resource, ...options },
      } } })).token;
    }
    const missingScope = await handleMcp(rpc("tools/list", undefined, await mint({ scope: "openid" })));
    expect(missingScope.status).toBe(403);
    expect(missingScope.headers.get("www-authenticate")).toContain("insufficient_scope");
    for (const options of [{ audience: "https://different.example/mcp" }, { issuer: "https://different.example" }, { expirationTime: new Date(Date.now() - 60_000) }]) {
      expect((await handleMcp(rpc("tools/list", undefined, await mint({}, options)))).status).toBe(401);
    }
    const token = await mint();
    const savedActor = fixture.actor;
    fixture.actor = { ...savedActor!, role: "TECHNICIAN" };
    const technicianTools = await rpcJson(await handleMcp(rpc("tools/list", undefined, token)));
    expect(technicianTools.result.tools).toHaveLength(3);
    const visitSearch = technicianTools.result.tools.find((tool: { name: string }) => tool.name === "solarcare_search");
    expect(visitSearch.inputSchema.properties.entity).toMatchObject({ const: "visits" });
    fixture.actor = null;
    expect((await handleMcp(rpc("tools/list", undefined, token))).status).toBe(401);
    fixture.actor = savedActor;
  });
  it("does not expose the feature before activation, or accept a hostile browser origin", async () => {
    vi.stubEnv("SOLARCARE_MCP_ENABLED", "false");
    expect((await handleMcp(rpc("tools/list"))).status).toBe(404);
    vi.stubEnv("SOLARCARE_MCP_ENABLED", "true");
    const request = rpc("tools/list");
    request.headers.set("Origin", "https://attacker.example");
    expect((await handleMcp(request)).status).toBe(403);
  });
});
