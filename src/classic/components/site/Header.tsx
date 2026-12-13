import { Link } from "next-view-transitions";
import NextLink from "next/link";
import { Gamepad2 } from "lucide-react";
import NavLinks from "./NavLinks";
import MobileMenu from "./MobileMenu";
import ThemeToggle from "./ThemeToggle";
import CommandTrigger from "./CommandTrigger";

export default function Header() {
  return (
    <header data-vt className="sticky top-0 z-40 bg-canvas/75 backdrop-blur-md [view-transition-name:site-header]">
      <nav aria-label="Main" className="container flex h-[var(--header-h)] items-center justify-between gap-4">
        <Link href="/classic" aria-label="Subodh Adhikari, home" className="text-2xl font-bold tracking-tight text-accent">
          Subodh<span className="text-signal">.</span>
        </Link>
        <NavLinks />
        <div className="flex items-center gap-0.5">
          {/* The 3D world has its own root layout, so this triggers a full page load (plain next/link, no view transition). */}
          <NextLink
            href="/"
            title="Explore the interactive 3D version of this site"
            className="press mr-1 hidden items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink sm:inline-flex"
          >
            <Gamepad2 className="h-4 w-4" aria-hidden /> 3D world
          </NextLink>
          <CommandTrigger />
          <ThemeToggle />
          <MobileMenu />
        </div>
      </nav>
    </header>
  );
}
