import { Link } from "next-view-transitions";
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
          <CommandTrigger />
          <ThemeToggle />
          <MobileMenu />
        </div>
      </nav>
    </header>
  );
}
