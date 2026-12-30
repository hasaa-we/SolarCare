import Link from "next/link";
import { BrandLogo } from "@/components/brand-mark";
import { LandingAccountActions } from "@/components/landingPage/account-actions";

export default function Navbar() {
  return (
    <header className="landing-nav sticky top-0 z-50 w-full border-b backdrop-blur-md">
      <div className="flex h-18 w-full items-center justify-between px-4 sm:px-6 lg:px-24 xl:px-32">
        {/* Logo */}
        <Link
          href="/"
          aria-label="SolarCare home"
          className="flex min-h-11 shrink-0 items-center rounded-sm text-foreground transition-opacity duration-300 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <BrandLogo className="h-auto w-28 sm:w-36" />
        </Link>

        {/* Actions */}
        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Main navigation">
          <LandingAccountActions placement="navbar" />
        </nav>
      </div>
    </header>
  );
}
