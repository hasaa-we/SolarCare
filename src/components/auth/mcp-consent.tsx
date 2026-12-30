"use client";

import { useState } from "react";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function McpConsent({ name, clientName, redirectHost, clientId, scopes, oauthQuery, isOwner }: {
  name: string; clientName: string; redirectHost: string; clientId: string;
  scopes: string[]; oauthQuery: string; isOwner: boolean;
}) {
  const [pending, setPending] = useState<"allow" | "deny" | null>(null);
  const [error, setError] = useState("");
  async function decide(accept: boolean) {
    if (pending) return;
    setPending(accept ? "allow" : "deny");
    setError("");
    try {
      const result = await authClient.oauth2.consent({ accept, scope: scopes.join(" "), oauth_query: oauthQuery });
      if (result.error) {
        setError("The connection could not continue. Restart it from ChatGPT and try again.");
        setPending(null);
      }
      // The auth client's redirect plugin follows only the provider's signed flow.
    } catch {
      setError("Unable to continue. Please try again.");
      setPending(null);
    }
  }
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--auth-muted)]/20 bg-[var(--auth-panel)] p-4">
        <ShieldCheck className="mt-0.5 size-6 shrink-0 text-[var(--auth-accent)]" aria-hidden="true" />
        <div className="min-w-0 space-y-1 break-words text-sm leading-6">
          <p className="font-semibold">Signed in as {name}</p>
          <p className="text-[var(--auth-muted)]">{isOwner ? "Read your company's customers, systems, plans, visits, reports, team, renewals and overview." : "Read only your assigned visits, including customer contact information, checklist and findings."}</p>
          <p className="text-[var(--auth-muted)]">This connection cannot create, edit, assign or delete records.</p>
        </div>
      </div>
      <dl className="space-y-3 break-all text-sm leading-6">
        <div><dt className="text-[var(--auth-muted)]">Requesting application</dt><dd className="font-medium">{clientName}</dd></div>
        <div><dt className="text-[var(--auth-muted)]">Client identifier</dt><dd>{clientId}</dd></div>
        <div><dt className="text-[var(--auth-muted)]">You will return to</dt><dd className="font-medium">{redirectHost}</dd></div>
      </dl>
      <p className="text-sm leading-6 text-[var(--auth-muted)]">Only approve if you started this connection and recognize the destination. Records returned to ChatGPT become part of your conversation. Disconnect from ChatGPT&apos;s plugin settings; an issued access token can remain valid for up to 5 minutes.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-busy={pending !== null}>
        <Button type="button" variant="outline" className="h-12 rounded-xl" disabled={pending !== null} onClick={() => decide(false)}>{pending === "deny" && <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />}Cancel</Button>
        <Button type="button" className="h-12 rounded-xl bg-[var(--auth-cta-to)] text-[var(--auth-cta-text)] hover:opacity-90" disabled={pending !== null} onClick={() => decide(true)}>{pending === "allow" && <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />}Allow read access</Button>
      </div>
    </div>
  );
}
