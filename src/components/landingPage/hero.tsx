import { Sun } from "lucide-react";
import { LandingAccountActions } from "@/components/landingPage/account-actions";
import ExploreLink from "@/components/landingPage/explore-link";
import CareWorkflow from "@/components/landingPage/care-workflow";

export default function Hero() {
  return (
    <section className="scene-hero relative isolate overflow-hidden px-4 pb-14 pt-16 text-foreground sm:px-6 sm:pb-20 sm:pt-24 lg:px-8 lg:pb-20 lg:pt-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_30%,rgba(93,214,44,0.10),transparent_52%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-48 bottom-0 -z-10 h-96 w-96 rounded-full bg-[#337418]/30 blur-3xl" />
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1fr_0.9fr] lg:gap-20">
        <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
          <div className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.17em] text-primary">
            <span className="h-2 w-2 rounded-full bg-primary" /> Made for solar teams
          </div>
          <h1 className="mt-7 max-w-2xl text-[2.65rem] font-semibold leading-[1.07] tracking-[-0.045em] sm:text-6xl lg:text-[4.5rem] xl:text-[5rem]">
            Better care for every system <span className="text-primary">you install.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Turn installations into lasting customer relationships. Manage maintenance plans, organize visits, and keep homeowners informed — all in one place.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <LandingAccountActions placement="hero" />
          </div>
          <div className="mt-9 flex items-center gap-3 text-sm text-muted-foreground"><Sun className="h-4 w-4 text-primary" aria-hidden="true" /> Built for solar installers in Lebanon.</div>
        </div>

        <CareWorkflow />
      </div>
      <nav aria-label="Explore this page" className="mx-auto mt-16 flex max-w-7xl flex-wrap items-center justify-between gap-x-4 border-t border-border pt-6 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground sm:mt-24"><ExploreLink target="how-it-works" label="How it works" /><ExploreLink target="features" label="Explore features" /></nav>
    </section>
  );
}
