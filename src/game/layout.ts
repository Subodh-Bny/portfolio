import type { ZoneId } from "./store";
import { hasEducation } from "@/content/site";

/** World layout. The island is a flat disc; the car spawns south of the stupa facing north (-z). */
export const ISLAND_RADIUS = 64;
export const SPAWN: [number, number, number] = [0, 1, 20];

type Spot = { pos: [number, number, number]; label: string; /** where the car lands when fast-travelling */ arrive: [number, number, number]; yaw: number };

export const SPOTS: Record<ZoneId, Spot> = {
  // Fast travel lands inside each spot's zone so the "open" prompt shows at once
  // (except the web: entering it flips day/night, so you arrive in front of it).
  about: { pos: [0, 0, 0], label: "About · The Stupa", arrive: [0, 1, 9.4], yaw: 0 },
  "project-0": { pos: [30, 0, -20], label: "Project · Spend Mentor", arrive: [20, 1, -20], yaw: -Math.PI / 2 },
  "project-1": { pos: [34, 0, 0], label: "Project · BrushStroke", arrive: [24, 1, 0], yaw: -Math.PI / 2 },
  "project-2": { pos: [30, 0, 20], label: "Project · Personal Blog", arrive: [20, 1, 20], yaw: -Math.PI / 2 },
  experience: { pos: [-30, 0, 0], label: "Experience · The Road", arrive: [-22, 1, 22], yaw: 0 },
  toolkit: { pos: [0, 0, -36], label: "Toolkit · Knock it over", arrive: [0, 1, -26], yaw: 0 },
  contact: { pos: [-18, 0, 38], label: "Contact · Mailbox", arrive: [-14, 1, 34], yaw: (3 * Math.PI) / 4 },
  spider: { pos: [22, 0, 40], label: "The Web · Day / Night", arrive: [14, 1, 30], yaw: -2.47 },
  education: { pos: [-14, 0, -26], label: "Education · The Library", arrive: [-9, 1, -21], yaw: Math.PI / 4 },
};

/** Spots that exist right now: the library only appears once education/certifications are filled in. */
export const SPOT_IDS = (Object.keys(SPOTS) as ZoneId[]).filter((id) => id !== "education" || hasEducation());
export const ACTIVE_SPOTS = SPOT_IDS.map((id) => SPOTS[id]);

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

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

/** What the ground is made of at a point, for footstep sounds. */
export function surfaceAt(x: number, y: number, z: number): "grass" | "dirt" | "road" | "stone" {
  if (y > 0.3) return "stone"; // platforms, stupa tiers, terraces
  if (x > -27.5 && x < -20.5 && Math.abs(z) < 30) return "road";
  const onPath =
    distToSegment(x, z, 0, 0, 0, 26) < 2.6 ||
    distToSegment(x, z, 0, 0, -24, 0) < 2.4 ||
    SPOT_IDS.some((id) => id !== "about" && id !== "experience" && distToSegment(x, z, 0, 0, SPOTS[id].pos[0], SPOTS[id].pos[2]) < 2.4);
  return onPath ? "dirt" : "grass";
}

/** Milestones along the experience road, oldest → newest (south → north). */
export const MILESTONE_Z = [16, 0, -16];
