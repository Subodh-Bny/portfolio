"use client";

import dynamic from "next/dynamic";
import { useEffect, useSyncExternalStore } from "react";
import { AnimatePresence, MotionConfig } from "motion/react";
import { actions, useGame } from "@/game/store";
import Intro from "./Intro";
import Hud from "./Hud";
import Panel from "./Panel";
import TourCaption from "./TourCaption";
import { WorldBoundary, WorldUnavailable, hasWebGL } from "./Fallback";

const World = dynamic(() => import("@/game/World"), { ssr: false });

let webgl: boolean | null = null;
const noop = () => () => {};
/** Checked once on the client; assumed available during server render. */
const useWebGL = () => useSyncExternalStore(noop, () => (webgl ??= hasWebGL()), () => true);

export default function GameShell() {
  const phase = useGame((s) => s.phase);
  const contextLost = useGame((s) => s.contextLost);
  const hydrated = useGame((s) => s.hydrated);
  const reduceMotion = useGame((s) => s.reduceMotion);
  const webglOk = useWebGL();
  useEffect(() => {
    actions.hydrate();
    // shareable deep link straight to the summary: /?facts
    if (new URLSearchParams(window.location.search).has("facts")) actions.open("facts");
  }, []);

  if (!webglOk) return <WorldUnavailable reason="no-webgl" />;
  if (contextLost) return <WorldUnavailable reason="context-lost" onRetry={() => window.location.reload()} />;

  return (
    // Before settings load, follow the OS; afterwards the in-game setting wins.
    <MotionConfig reducedMotion={!hydrated ? "user" : reduceMotion ? "always" : "never"}>
    <div className="fixed inset-0 bg-night" data-reduce-motion={reduceMotion || undefined}>
      <WorldBoundary>
        <World />
        <AnimatePresence>{phase === "intro" && <Intro key="intro" />}</AnimatePresence>
        {phase === "playing" && <Hud />}
        <TourCaption />
        {/* panels also work from the intro ("Skip to the facts") */}
        <Panel />
      </WorldBoundary>
    </div>
    </MotionConfig>
  );
}
