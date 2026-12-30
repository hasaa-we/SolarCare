import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { McpConsent } from "@/components/auth/mcp-consent";
import { auth } from "@/server/auth/auth";
import { requireUser } from "@/server/auth/session";
import { mcpEnabled } from "@/server/mcp/config";
import { verifiedOAuthQuery, type OAuthPageParams } from "@/server/mcp/oauth-query";

export const metadata = { title: "Approve SolarCare connection", robots: { index: false, follow: false } };

export default async function McpConsentPage({ searchParams }: { searchParams: Promise<OAuthPageParams> }) {
  const user = await requireUser();
  if (!mcpEnabled()) notFound();
  const request = await verifiedOAuthQuery(await searchParams);
  let details: { clientName: string; clientId: string; redirectHost: string } | null = null;
  if (request) {
    try {
      const clientId = request.params.get("client_id") ?? "";
      const client = await auth.api.getOAuthClientPublic({ query: { client_id: clientId }, headers: await headers() });
      details = { clientName: (client.client_name ?? "External application").slice(0, 120), clientId,
        redirectHost: new URL(request.params.get("redirect_uri") ?? "").host };
    } catch { /* Do not display unverified client details or raw provider errors. */ }
  }
  return (
    <Card className="rounded-3xl border-[var(--auth-muted)]/20 bg-[var(--auth-card)] text-[var(--auth-text)]">
      <CardHeader>
        <CardTitle><h1 className="text-2xl font-semibold tracking-tight">Approve connection</h1></CardTitle>
        <CardDescription className="leading-6 text-[var(--auth-muted)]">{details ? "Choose whether to share read-only SolarCare access." : "This request is invalid or has expired. Start the connection again from ChatGPT."}</CardDescription>
      </CardHeader>
      {details && request && <CardContent><McpConsent {...details} name={user.name} scopes={request.scopes} oauthQuery={request.query} isOwner={user.role === "OWNER"} /></CardContent>}
    </Card>
  );
}
