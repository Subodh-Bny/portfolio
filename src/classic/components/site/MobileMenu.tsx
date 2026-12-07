"use client";

import { useState } from "react";
import { Link } from "next-view-transitions";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/classic/components/ui/sheet";
import { cn } from "@/classic/lib/utils";
import { navLinks } from "@/classic/lib/site";
import { isActive } from "./NavLinks";
import SocialLinks from "./SocialLinks";

export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the menu when the route changes (state adjusted during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className="grid h-10 w-10 place-items-center rounded-full text-ink-muted hover:bg-surface-raised hover:text-ink md:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden />
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-10 pt-16">
        <div>
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">
            Site navigation and contact links
          </SheetDescription>
          <ul className="space-y-1">
            {navLinks.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block rounded-md px-3 py-3 text-2xl font-semibold tracking-tight",
                      active ? "bg-surface-raised text-ink" : "text-ink-muted"
                    )}
                  >
                    {link.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <SocialLinks className="mt-auto" />
      </SheetContent>
    </Sheet>
  );
}
