import { about, certifications, education, experiences, hasEducation, projects, site, toolkit } from "@/content/site";
import { SPOTS } from "./layout";
import type { ZoneId } from "./store";

export type TourStep = {
  /** Spot to frame, or null for the island overview. */
  id: ZoneId | null;
  title: string;
  caption: string;
};

const firstSentence = (s: string) => s.split(/(?<=\.)\s/)[0];

/** The "Show me around" script: every spot, with a line about each. Built from the same content as the panels. */
export const TOUR: TourStep[] = [
  { id: null, title: "Welcome to the island", caption: `${site.name}, ${site.role} in ${site.location}. Here's a quick look around, a few seconds per stop.` },
  { id: "about", title: "The stupa · About", caption: firstSentence(about.intro) },
  ...projects.map((p, i) => ({ id: `project-${i}` as ZoneId, title: `${p.name} · Project ${i + 1}`, caption: p.summary })),
  {
    id: "experience",
    title: "The road · Experience",
    caption: `${experiences.length} roles so far, most recently ${experiences[0].role} at ${experiences[0].company.replace(/\.$/, "")}. The milestones rise as you drive past.`,
  },
  {
    id: "toolkit",
    title: "The crates · Toolkit",
    caption: `Every crate is a tool: ${toolkit.flatMap((g) => g.items).slice(0, 5).join(", ")} and more. Drive through to knock them over.`,
  },
  ...(hasEducation()
    ? [{ id: "education" as ZoneId, title: "The library · Education", caption: education[0] ? `${education[0].degree}, ${education[0].school}.` : `${certifications.length} certifications.` }]
    : []),
  { id: "contact", title: "The mailbox · Contact", caption: "Have a project or a role in mind? Open the mailbox for email, GitHub and LinkedIn." },
  { id: "spider", title: "The web · Day and night", caption: "Bump the web, or hit it with a paint ball on foot, to watch the sun set. Ten prayer wheels are hidden around the island." },
];

/** Where the camera sits and looks for a step (world space). */
export function tourView(step: TourStep): { cam: [number, number, number]; look: [number, number, number] } {
  if (!step.id) return { cam: [62, 46, 62], look: [0, 0, 0] };
  const s = SPOTS[step.id];
  // stand behind the arrival point, looking past it at the spot
  const dx = s.arrive[0] - s.pos[0];
  const dz = s.arrive[2] - s.pos[2];
  const len = Math.hypot(dx, dz) || 1;
  const back = step.id === "about" ? 16 : 9;
  return {
    cam: [s.arrive[0] + (dx / len) * back, 7 + (step.id === "about" ? 4 : 0), s.arrive[2] + (dz / len) * back],
    look: [s.pos[0], step.id === "about" ? 6 : 3, s.pos[2]],
  };
}
