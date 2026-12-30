import { describe, expect, it } from "vitest";
import { mcp } from "@better-auth/mcp";
import { jwt } from "better-auth/plugins";
import { Prisma } from "@/generated/prisma/client";

describe("OAuth migration matches the installed Better Auth schema", () => {
  it("provides every official plugin model and scalar field", () => {
    const provider = mcp({ resource: "http://localhost:3000/api/mcp", loginPage: "/login", consentPage: "/consent" });
    const official = { ...provider.schema, ...jwt().schema };
    const fieldsByModel: Record<string, Record<string, string>> = {
      jwks: Prisma.JwksScalarFieldEnum,
      oauthClient: Prisma.OauthClientScalarFieldEnum,
      oauthResource: Prisma.OauthResourceScalarFieldEnum,
      oauthClientResource: Prisma.OauthClientResourceScalarFieldEnum,
      oauthRefreshToken: Prisma.OauthRefreshTokenScalarFieldEnum,
      oauthAccessToken: Prisma.OauthAccessTokenScalarFieldEnum,
      oauthConsent: Prisma.OauthConsentScalarFieldEnum,
      oauthClientAssertion: Prisma.OauthClientAssertionScalarFieldEnum,
    };
    for (const [name, table] of Object.entries(official)) {
      expect(fieldsByModel[name], name).toBeDefined();
      for (const fieldName of Object.keys(table.fields)) {
        expect(fieldsByModel[name][fieldName], `${name}.${fieldName}`).toBe(fieldName);
      }
    }
  });
});
