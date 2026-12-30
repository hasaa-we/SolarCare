import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/server/db/prisma";
import { mcpAuthPlugins } from "@/server/auth/mcp-plugins";

export const auth = betterAuth({
  // Session JWTs must never be confused with OAuth access tokens.
  disabledPaths: ["/token"],
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    autoSignIn: false, // registration creates the account; the client signs in afterwards
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },

  user: {
    additionalFields: {
      // input: false means a client can never send these values
      role: {
        type: "string",
        required: false,
        defaultValue: "TECHNICIAN", // least privilege; registration sets OWNER on the server
        input: false,
      },
      businessId: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },

  plugins: [...mcpAuthPlugins(), nextCookies()], // nextCookies must stay last
});
