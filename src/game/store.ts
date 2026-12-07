"use client";

import { useSyncExternalStore } from "react";

export type ZoneId =
  | "about"
  | "project-0"
  | "project-1"
  | "project-2"
  | "experience"
  | "toolkit"
  | "contact"
  | "spider";

export type Phase = "intro" | "playing";
export type Mode = "car" | "foot";

type State = {
  phase: Phase;
  mode: Mode;
  sound: boolean;
  /** Mouse is captured and aiming the on-foot camera. */
  aiming: boolean;
  /** Mouse is captured by the game (pointer lock). */
  locked: boolean;
  /** Option/Alt is held: the cursor is free. */
  altHeld: boolean;
  /** Zone the car is currently inside (shows the prompt). */
  zone: ZoneId | null;
  /** Zone whose panel is open. */
  panel: ZoneId | null;
  night: boolean;
  /** Bumped to ask the car to teleport. */
  teleport: { id: ZoneId; n: number } | null;
  /** Bumped each time the web is hit, so the spider/web can react. */
  webHits: number;
  /** Indices of collected prayer wheels. */
  collected: number[];
};

let state: State = {
  phase: "intro",
  mode: "car",
  sound: true,
  aiming: false,
  locked: false,
  altHeld: false,
  zone: null,
  panel: null,
  night: false,
  teleport: null,
  webHits: 0,
  collected: [],
};

const listeners = new Set<() => void>();

export const game = {
  get: () => state,
  set(patch: Partial<State> | ((s: State) => Partial<State>)) {
    const next = typeof patch === "function" ? patch(state) : patch;
    state = { ...state, ...next };
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export function useGame<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    game.subscribe,
    () => select(state),
    () => select(state),
  );
}

export const actions = {
  start: () => game.set({ phase: "playing" }),
  enterZone: (id: ZoneId) => game.set({ zone: id }),
  leaveZone: (id: ZoneId) => game.set((s) => (s.zone === id ? { zone: null } : {})),
  open: (id: ZoneId | null = state.zone) => id && game.set({ panel: id }),
  close: () => game.set({ panel: null }),
  toggleNight: () => game.set((s) => ({ night: !s.night })),
  teleport: (id: ZoneId) =>
    game.set((s) => ({ teleport: { id, n: (s.teleport?.n ?? 0) + 1 }, panel: null })),
  hitWeb: () => game.set((s) => ({ webHits: s.webHits + 1, night: !s.night })),
  setMode: (mode: Mode) => game.set({ mode }),
  toggleSound: () => game.set((s) => ({ sound: !s.sound })),
  setAiming: (aiming: boolean) => game.set({ aiming }),
  collect: (i: number) => game.set((s) => (s.collected.includes(i) ? {} : { collected: [...s.collected, i] })),
};
