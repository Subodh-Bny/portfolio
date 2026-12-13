"use client";

import { useSyncExternalStore } from "react";
import { detectTier, lowerTier, type QualitySetting, type Tier } from "./quality";
import { SPOTS } from "./layout";

export type ZoneId =
  | "about"
  | "project-0"
  | "project-1"
  | "project-2"
  | "experience"
  | "toolkit"
  | "contact"
  | "spider"
  | "education";

/** Panels: every zone, plus the recruiter "facts" summary. */
export type PanelId = ZoneId | "facts";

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
  /** Panel that is open. */
  panel: PanelId | null;
  night: boolean;
  /** Bumped to ask the car (or walker) to teleport to `to`, facing `yaw`. */
  teleport: { n: number; to: [number, number, number]; yaw: number } | null;
  /** Bumped each time the web is hit, so the spider/web can react. */
  webHits: number;
  /** Indices of collected prayer wheels. */
  collected: number[];
  /** The WebGL context was lost: show the fallback. */
  contextLost: boolean;
  /** 0..1 master volume (separate from the on/off toggle). */
  volume: number;
  /** User's quality choice. */
  quality: QualitySetting;
  /** Quality actually in use (auto-detected, then stepped down if FPS sags). */
  tier: Tier;
  /** Persisted settings have been read (client only). */
  hydrated: boolean;
  /** Skip the camera swoop, screen shake, wind sway and speed zoom. Defaults to the OS setting. */
  reduceMotion: boolean;
  /** Guided tour step, or null when not touring. */
  tour: number | null;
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
  contextLost: false,
  volume: 0.8,
  quality: "auto",
  tier: "high",
  hydrated: false,
  reduceMotion: false,
  tour: null,
};

const listeners = new Set<() => void>();

/* ------------------------------------------------------------------ */
/* Persistence: progress and settings survive a reload.                */
/* ------------------------------------------------------------------ */
const STORAGE_KEY = "subodh-portfolio:v1";
const PERSISTED = ["collected", "night", "sound", "volume", "quality", "reduceMotion"] as const;
type Persisted = Pick<State, (typeof PERSISTED)[number]>;

function readSaved(): Partial<Persisted> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const d = JSON.parse(raw) as Partial<Persisted>;
    const out: Partial<Persisted> = {};
    if (Array.isArray(d.collected)) out.collected = d.collected.filter((n) => Number.isInteger(n) && n >= 0 && n < 64);
    if (typeof d.night === "boolean") out.night = d.night;
    if (typeof d.sound === "boolean") out.sound = d.sound;
    if (typeof d.volume === "number" && d.volume >= 0 && d.volume <= 1) out.volume = d.volume;
    if (d.quality && ["auto", "low", "medium", "high"].includes(d.quality)) out.quality = d.quality;
    if (typeof d.reduceMotion === "boolean") out.reduceMotion = d.reduceMotion;
    return out;
  } catch {
    return {};
  }
}

/** Written synchronously: changes are rare and tiny, and a timer could be lost to a quick reload. */
function save() {
  if (!state.hydrated) return;
  try {
    const d = Object.fromEntries(PERSISTED.map((k) => [k, state[k]]));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    /* private mode / storage full: progress just isn't remembered */
  }
}

export const game = {
  get: () => state,
  set(patch: Partial<State> | ((s: State) => Partial<State>)) {
    const next = typeof patch === "function" ? patch(state) : patch;
    const prev = state;
    state = { ...state, ...next };
    if (PERSISTED.some((k) => prev[k] !== state[k])) save();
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
  open: (id: PanelId | null = state.zone) => id && game.set({ panel: id }),
  close: () => game.set({ panel: null }),
  toggleNight: () => game.set((s) => ({ night: !s.night })),
  teleport: (id: ZoneId) =>
    game.set((s) => ({ teleport: { n: (s.teleport?.n ?? 0) + 1, to: SPOTS[id].arrive, yaw: SPOTS[id].yaw }, panel: null })),
  /** Teleport to any point on the island (used by tests and the debug console). */
  moveTo: (x: number, z: number, yaw = 0) =>
    game.set((s) => ({ teleport: { n: (s.teleport?.n ?? 0) + 1, to: [x, 1, z], yaw }, panel: null })),
  hitWeb: () => game.set((s) => ({ webHits: s.webHits + 1, night: !s.night })),
  setMode: (mode: Mode) => game.set({ mode }),
  toggleSound: () => game.set((s) => ({ sound: !s.sound })),
  setAiming: (aiming: boolean) => game.set({ aiming }),
  /** Read saved progress/settings and pick a quality tier. Call once on the client after mount. */
  hydrate: () => {
    if (state.hydrated) return;
    const saved = readSaved();
    const quality = saved.quality ?? state.quality;
    const reduceMotion = saved.reduceMotion ?? window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    game.set({ ...saved, quality, reduceMotion, tier: quality === "auto" ? detectTier() : quality, hydrated: true });
  },
  setQuality: (quality: QualitySetting) => game.set({ quality, tier: quality === "auto" ? detectTier() : quality }),
  /** Runtime FPS is too low: step down one tier (auto mode only). */
  degrade: () => game.set((s) => (s.quality === "auto" && s.tier !== "low" ? { tier: lowerTier(s.tier) } : {})),
  setVolume: (volume: number) => game.set({ volume: Math.max(0, Math.min(1, volume)), sound: volume > 0 ? true : state.sound }),
  resetProgress: () => game.set({ collected: [] }),
  setReduceMotion: (reduceMotion: boolean) => game.set({ reduceMotion }),
  /** "Show me around": starts the drive if needed, then the camera visits every spot. */
  startTour: () => game.set({ phase: "playing", tour: 0, panel: null }),
  tourGo: (step: number) => game.set({ tour: step }),
  endTour: () => game.set({ tour: null }),
  collect: (i: number) => game.set((s) => (s.collected.includes(i) ? {} : { collected: [...s.collected, i] })),
};

/* Test/debug hook: `?debug` (or any dev build) exposes the store so Playwright and the console can drive it. */
declare global {
  interface Window {
    __game?: { game: typeof game; actions: typeof actions } & Record<string, unknown>;
  }
}
if (typeof window !== "undefined" && (process.env.NODE_ENV !== "production" || /[?&]debug\b/.test(window.location.search))) {
  window.__game = { game, actions };
}
