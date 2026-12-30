import Link from "next/link";
import { BrandLogo } from "@/components/brand-mark";

export default function Footer() {
  return (
    <footer className="scene-footer border-t border-border px-4 py-6 sm:px-6 sm:py-7 lg:px-24 xl:px-32">
      <div className="flex w-full flex-wrap items-center justify-between gap-4">
        <Link href="/" aria-label="SolarCare home" className="inline-flex min-h-11 shrink-0 items-center rounded-sm text-foreground transition-opacity duration-300 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          <BrandLogo className="h-auto w-28 sm:w-36" />
        </Link>
        <p className="shrink-0 text-xs text-muted-foreground sm:text-sm">© 2026 SolarCare</p>
      </div>
    </footer>
  );
}
