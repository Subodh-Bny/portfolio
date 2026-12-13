"use client";

import { catchError, type ErrorInfo } from "next/error";
import { site } from "@/content/site";

type Reason = "no-webgl" | "crashed" | "context-lost";

const COPY: Record<Reason, { title: string; text: string }> = {
  "no-webgl": {
    title: "This browser can't draw the 3D world",
    text: "WebGL is turned off or not supported here. Everything in the world is also on the classic site.",
  },
  crashed: {
    title: "The 3D world hit a bump",
    text: "Something went wrong while drawing the island. You can try again, or read everything on the classic site.",
  },
  "context-lost": {
    title: "The graphics card took a break",
    text: "The browser dropped the 3D view (this can happen on low memory). Try again, or switch to the classic site.",
  },
};

/** Full-screen notice pointing to the classic site when the 3D world can't run. */
export function WorldUnavailable({ reason, onRetry }: { reason: Reason; onRetry?: () => void }) {
  const c = COPY[reason];
  return (
    <div role="alert" className="fixed inset-0 z-50 grid place-items-center bg-night p-6 text-paper">
      <div className="max-w-md text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-saffron">
          {site.name} · {site.role}
        </p>
        <h1 className="mt-4 font-display text-2xl leading-tight md:text-3xl">{c.title}</h1>
        <p className="mt-4 text-paper/75">{c.text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href={site.classic}
            autoFocus
            className="rounded-full bg-saffron px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-ink hover:bg-paper"
          >
            Open the classic site →
          </a>
          {onRetry && (
            <button
              onClick={onRetry}
              className="rounded-full border border-paper/30 px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] hover:border-paper"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function WorldError(_props: object, { error, reset }: ErrorInfo) {
  if (process.env.NODE_ENV !== "production") console.error(error);
  return <WorldUnavailable reason="crashed" onRetry={reset} />;
}

/** Error boundary around the 3D world (R3F rethrows scene errors to the nearest React boundary). */
export const WorldBoundary = catchError(WorldError);

/** True if the browser can create a WebGL context. */
export function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") ?? c.getContext("webgl");
    const ok = !!gl;
    (gl as WebGLRenderingContext | null)?.getExtension("WEBGL_lose_context")?.loseContext();
    return ok;
  } catch {
    return false;
  }
}
