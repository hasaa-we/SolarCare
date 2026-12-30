"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

type Placement = "navbar" | "hero" | "cta";

export function LandingAccountActions({ placement }: { placement: Placement }) {
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const isTechnician = !!user && "role" in user && user.role === "TECHNICIAN";
  const workspaceHref = isTechnician ? "/technician" : "/dashboard";
  const workspaceLabel = isTechnician ? "My visits" : "Dashboard";

  // Render real links immediately, including before hydration or if the session
  // request stalls. Upgrade them to workspace links when a session is available.

  if (placement === "navbar") {
    return <>
      {!user && <Button asChild variant="outline" className="h-11 rounded-full border-input bg-transparent px-3 text-sm text-foreground transition-colors duration-300 hover:bg-muted hover:text-foreground sm:px-4"><Link href="/login">Log in</Link></Button>}
      <Button asChild className="scene-start h-11 rounded-full border-transparent px-4 text-sm transition-[background-color,box-shadow,translate] duration-300 ease-out hover:shadow-md motion-safe:hover:-translate-y-0.5">
        <Link href={user ? workspaceHref : "/register"}>{user ? workspaceLabel : "Get started"}{user && <ArrowRight className="size-4" aria-hidden="true" />}</Link>
      </Button>
    </>;
  }

  const primary = (
    <Button asChild size="lg" className={`group h-12 rounded-full border-0 bg-[#5dd62c] px-6 text-base font-semibold text-[#0f0f0f] transition-[background-color,box-shadow,transform] duration-300 ease-out hover:bg-[#76e34b] hover:shadow-lg hover:shadow-black/15 motion-safe:hover:-translate-y-0.5 ${placement === "cta" ? "mt-8 w-full sm:w-auto" : ""}`}>
      <Link href={user ? workspaceHref : "/register"}>{user ? `Back to ${isTechnician ? "my visits" : "dashboard"}` : "Get started"}<ArrowRight className="ml-1 size-4 transition-transform duration-300 ease-out motion-safe:group-hover:translate-x-1" aria-hidden="true" /></Link>
    </Button>
  );

  if (placement === "cta") return primary;

  return <>
    {primary}
    {!user && <Button asChild variant="outline" size="lg" className="h-12 rounded-full border-input bg-transparent px-6 text-base text-foreground transition-colors duration-300 hover:bg-muted hover:text-foreground"><Link href="/login">Log in</Link></Button>}
  </>;
}
