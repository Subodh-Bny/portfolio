"use client";

export type Tier = "low" | "medium" | "high";
export type QualitySetting = "auto" | Tier;

export type QualityConfig = {
  /** Device-pixel-ratio range handed to the canvas. */
  dpr: [number, number];
  shadowMap: number;
  /** Fraction of decorative scatter (grass, flowers, bushes) drawn. */
  scatter: number;
  /** Multiplier on particle counts per emit. */
  particles: number;
  stars: number;
};

export const QUALITY: Record<Tier, QualityConfig> = {
  high: { dpr: [1, 1.75], shadowMap: 2048, scatter: 1, particles: 1, stars: 2500 },
  medium: { dpr: [1, 1.5], shadowMap: 1024, scatter: 0.6, particles: 0.7, stars: 1400 },
  low: { dpr: [0.8, 1], shadowMap: 512, scatter: 0.3, particles: 0.4, stars: 700 },
};

export const TIERS: Tier[] = ["low", "medium", "high"];

/**
 * A first guess at what the device can handle, before any frame is drawn.
 * Runtime FPS (PerformanceMonitor in World) steps it down further if needed.
 * Deliberately local: no benchmark data is fetched from a CDN.
 */
export function detectTier(): Tier {
  if (typeof window === "undefined") return "high";
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 8;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  let renderer = "";
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    renderer = (ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "").toLowerCase();
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    /* ignore */
  }

  if (/swiftshader|llvmpipe|software|basic render/.test(renderer)) return "low";
  if (coarse) {
    // Phones/tablets: high-DPR screens on small GPUs.
    if (memory >= 6 && cores >= 8 && /apple|adreno \(tm\) 7|mali-g7|immortalis/.test(renderer)) return "medium";
    return memory >= 4 && cores >= 6 ? "medium" : "low";
  }
  if (cores <= 4 || memory <= 4) return "low";
  if (/intel/.test(renderer) && !/arc/.test(renderer)) return "medium";
  return "high";
}

export const lowerTier = (t: Tier): Tier => TIERS[Math.max(0, TIERS.indexOf(t) - 1)];
