import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";
import { mcpEnabled } from "@/server/mcp/config";
import { verifiedOAuthQuery, type OAuthPageParams } from "@/server/mcp/oauth-query";

export const metadata = { title: "Connect SolarCare", robots: { index: false, follow: false } };

export default async function ConnectSignInPage({ searchParams }: { searchParams: Promise<OAuthPageParams> }) {
  // Public login, like /login: it cannot require an existing session.
  if (!mcpEnabled()) notFound();
  const request = await verifiedOAuthQuery(await searchParams);
  return (
    <Card className="rounded-3xl border-[var(--auth-muted)]/20 bg-[var(--auth-card)] text-[var(--auth-text)]">
      <CardHeader>
        <CardTitle><h1 className="text-2xl font-semibold tracking-tight">Connect SolarCare</h1></CardTitle>
        <CardDescription className="leading-6 text-[var(--auth-muted)]">
          {request ? "Sign in to approve read-only access to your SolarCare workspace. Your password stays with SolarCare." : "This connection request is invalid or has expired. Start the connection again from ChatGPT."}
        </CardDescription>
      </CardHeader>
      <CardContent>{request ? <LoginForm connecting /> : <Link href="/login" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">Go to normal login</Link>}</CardContent>
    </Card>
  );
}
