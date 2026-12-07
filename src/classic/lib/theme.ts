import type { MouseEvent } from "react";
import { prefersReducedMotion } from "./useReducedMotion";

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

const STORAGE_KEY = "theme";

/** Runs before first paint to restore a saved choice. Without JS the OS setting applies. */
export const themeInitScript = `try{var t=localStorage.getItem("${STORAGE_KEY}");if(${JSON.stringify(
  THEMES
)}.indexOf(t)>-1)document.documentElement.classList.add(t)}catch(e){}`;

export function getActiveTheme(): Theme {
  const root = document.documentElement;
  const explicit = THEMES.find((t) => root.classList.contains(t));
  if (explicit) return explicit;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.remove(...THEMES);
  root.classList.add(theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {}
  window.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
}

type Origin = { x: number; y: number };

/**
 * Switches theme. Where View Transitions are supported, the new theme spreads
 * out as a circle from `origin` (e.g. the click point); otherwise it swaps instantly.
 */
export function toggleTheme(origin?: Origin) {
  const next: Theme = getActiveTheme() === "dark" ? "light" : "dark";
  const root = document.documentElement;

  if (!document.startViewTransition || prefersReducedMotion()) {
    applyTheme(next);
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  root.classList.add("theme-transition");
  const transition = document.startViewTransition(() => applyTheme(next));

  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: 650,
          easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    })
    .catch(() => {});
  transition.finished.finally(() => root.classList.remove("theme-transition"));
}

export const originFromEvent = (e: MouseEvent): Origin | undefined =>
  e.clientX || e.clientY
    ? { x: e.clientX, y: e.clientY }
    : (() => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })();
