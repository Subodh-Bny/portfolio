"use client";

import { Link } from "next-view-transitions";
import { usePathname } from "next/navigation";
import { cn } from "@/classic/lib/utils";
import { navLinks } from "@/classic/lib/site";

export function isActive(pathname: string, href: string) {
  return href === "/classic" ? pathname === "/classic" : pathname.startsWith(href);
}

export default function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="hidden items-center gap-1 md:flex">
      {navLinks.map((link) => {
        const active = isActive(pathname, link.href);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative isolate block rounded-full px-4 py-2 text-[0.95rem] font-medium transition-colors",
                active ? "text-ink" : "text-ink-muted hover:text-ink"
              )}
            >
              {active && (
                <span
                  aria-hidden
                  data-vt
                  className="absolute inset-0 -z-10 rounded-full bg-surface-raised [view-transition-name:nav-pill]"
                />
              )}
              {link.name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
