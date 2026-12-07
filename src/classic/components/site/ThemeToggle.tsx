"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/classic/lib/utils";
import { originFromEvent, toggleTheme } from "@/classic/lib/theme";

export default function ThemeToggle({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(originFromEvent(e))}
      aria-label="Toggle light and dark theme"
      title="Toggle theme"
      className={cn(
        "press relative grid h-10 w-10 place-items-center rounded-full text-ink-muted hover:bg-surface-raised hover:text-ink",
        className
      )}
    >
      <Sun
        aria-hidden
        className="h-5 w-5 rotate-0 scale-100 transition-transform duration-300 dark:-rotate-90 dark:scale-0"
      />
      <Moon
        aria-hidden
        className="absolute h-5 w-5 rotate-90 scale-0 transition-transform duration-300 dark:rotate-0 dark:scale-100"
      />
    </button>
  );
}
