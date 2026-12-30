import "server-only";
import { jwt } from "better-auth/plugins";
import { APIError } from "better-auth/api";
import { mcp } from "@better-auth/mcp";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { MCP_READ_SCOPE, mcpConfig, mcpEnabled } from "@/server/mcp/config";
import { mcpRepo } from "@/server/repositories/mcp.repository";

export function mcpAuthPlugins() {
  if (!mcpEnabled()) return [];
  const { resource } = mcpConfig();
  return [
    jwt({ disableSettingJwtHeader: true }),
    mcp({
      resource,
      loginPage: "/connect/chatgpt/sign-in",
      consentPage: "/connect/chatgpt/consent",
      scopes: ["openid", "profile", "offline_access", MCP_READ_SCOPE],
      grantTypes: ["authorization_code", "refresh_token"],
      resources: [{ identifier: resource, name: "SolarCare records", allowedScopes: [MCP_READ_SCOPE], accessTokenTtl: 300 }],
      accessTokenExpiresIn: 300,
      codeExpiresIn: 600,
      refreshTokenExpiresIn: 60 * 60 * 24 * 30,
      refreshTokenReuseInterval: 0,
      // No anonymous dynamic registration or browser-based OAuth administration.
      // ChatGPT can discover its own HTTPS client metadata through CIMD instead.
      allowDynamicClientRegistration: false,
      clientPrivileges: () => false,
      resourcePrivileges: () => false,
      customAccessTokenClaims: async ({ user }) => {
        const actor = user?.id ? await mcpRepo.findActor(user.id) : null;
        if (!actor?.businessId) throw new APIError("FORBIDDEN", { message: "This account has no SolarCare workspace access." });
        return { solarcare_business_id: actor.businessId };
      },
    }),
    cimd({
      fetchClientMetadataResource,
      metadataProfile: "mcp-2026-07-28",
      isMetadataDocumentUrlAllowed: (value) => {
        const url = new URL(value);
        return url.origin === "https://chatgpt.com" && !url.search && !url.hash &&
          /^\/oauth\/(?:[A-Za-z0-9_-]+\/)?client\.json$/.test(url.pathname);
      },
    }),
  ];
}
