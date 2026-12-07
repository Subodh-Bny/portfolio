"use client";

import dynamic from "next/dynamic";
import { AnimatePresence } from "motion/react";
import { useGame } from "@/game/store";
import Intro from "./Intro";
import Hud from "./Hud";
import Panel from "./Panel";

const World = dynamic(() => import("@/game/World"), { ssr: false });

export default function GameShell() {
  const phase = useGame((s) => s.phase);
  return (
    <div className="fixed inset-0 bg-night">
      <World />
      <AnimatePresence>{phase === "intro" && <Intro key="intro" />}</AnimatePresence>
      {phase === "playing" && (
        <>
          <Hud />
          <Panel />
        </>
      )}
    </div>
  );
}
