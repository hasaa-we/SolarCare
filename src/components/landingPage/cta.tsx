import { Sun } from "lucide-react";
import { LandingAccountActions } from "@/components/landingPage/account-actions";

export default function CTA() {
  return (
    <section className="scene-cta relative isolate overflow-hidden px-4 py-20 text-foreground sm:px-6 sm:py-24 lg:px-8 lg:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_100%,rgba(93,214,44,0.09),transparent_60%)]" />
      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-accent text-primary"><Sun className="h-5 w-5" aria-hidden="true" /></div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Keep the relationship going</p>
        <h2 className="mt-5 text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl">Make every installation a lasting relationship.</h2>
        <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">Stay organized, follow through on visits, and give customers a clear record of the care you provide.</p>
        <LandingAccountActions placement="cta" />
      </div>
    </section>
  );
}
