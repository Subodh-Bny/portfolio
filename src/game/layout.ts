import type { ZoneId } from "./store";

/** World layout. The island is a flat disc; the car spawns south of the stupa facing north (-z). */
export const ISLAND_RADIUS = 64;
export const SPAWN: [number, number, number] = [0, 1, 20];

type Spot = { pos: [number, number, number]; label: string; /** where the car lands when fast-travelling */ arrive: [number, number, number]; yaw: number };

export const SPOTS: Record<ZoneId, Spot> = {
  about: { pos: [0, 0, 0], label: "About · The Stupa", arrive: [0, 1, 14], yaw: 0 },
  "project-0": { pos: [30, 0, -20], label: "Project · Spend Mentor", arrive: [20, 1, -20], yaw: -Math.PI / 2 },
  "project-1": { pos: [34, 0, 0], label: "Project · BrushStroke", arrive: [24, 1, 0], yaw: -Math.PI / 2 },
  "project-2": { pos: [30, 0, 20], label: "Project · Personal Blog", arrive: [20, 1, 20], yaw: -Math.PI / 2 },
  experience: { pos: [-30, 0, 0], label: "Experience · The Road", arrive: [-22, 1, 22], yaw: 0 },
  toolkit: { pos: [0, 0, -36], label: "Toolkit · Knock it over", arrive: [0, 1, -22], yaw: 0 },
  contact: { pos: [-18, 0, 38], label: "Contact · Mailbox", arrive: [-12, 1, 32], yaw: (3 * Math.PI) / 4 },
  spider: { pos: [22, 0, 40], label: "The Web · Day / Night", arrive: [14, 1, 30], yaw: -2.47 },
};

/** Hidden prayer wheels to collect. One sits on top of a terrace — only reachable on foot. */
export const PICKUPS: [number, number, number][] = [
  [-44, 6.6, -40],
  [-10, 1.4, -48],
  [18, 1.4, -44],
  [46, 1.4, -20],
  [52, 1.4, 8],
  [40, 1.4, 34],
  [4, 1.4, 52],
  [-36, 1.4, 28],
  [-48, 1.4, 2],
  [12, 1.4, 12],
];

/** Milestones along the experience road, oldest → newest (south → north). */
export const MILESTONE_Z = [16, 0, -16];
