"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useProgress } from "@react-three/drei";
import { actions, game } from "@/game/store";
import { initAudio } from "@/game/audio";
import { captureMouse } from "@/game/input";

const begin = () => {
  initAudio();
  actions.start();
  captureMouse(); // this click is the user gesture browsers require for capturing the mouse
};
import { site } from "@/content/site";
import { useMediaQuery } from "@/lib/useMediaQuery";

const LETTERS = "SUBODH".split("");

export default function Intro() {
  const { progress, active } = useProgress();
  const [shown, setShown] = useState(0);
  const ready = !active && progress >= 100;
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const coarse = useMediaQuery("(pointer: coarse)");

  // Ease the displayed number so it never jumps backwards or stalls visibly.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setShown((s) => {
        const next = s + (Math.max(progress, s) - s) * 0.12 + 0.2;
        return Math.min(next, ready ? 100 : Math.max(progress, 1), 100);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progress, ready]);

  useEffect(() => {
    if (!ready) return;
    // Enter anywhere starts — unless a button/link has focus (Enter belongs to it) or a panel is open.
    const onKey = (e: KeyboardEvent) =>
      e.key === "Enter" && !game.get().panel && !(e.target as HTMLElement | null)?.closest?.("button, a") && begin();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready]);

  return (
    <motion.div
      className="fixed inset-0 z-40 flex flex-col bg-night/85 text-paper backdrop-blur-[2px]"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.8, ease: [0.65, 0, 0.35, 1] } }}
    >
      <header className="flex items-start justify-between p-5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper/70 md:p-8">
        <span>{site.name} — Portfolio</span>
        <span className="hidden md:block">27.7172° N · 85.3240° E</span>
        <span>Ed. 2026</span>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        <h1 className="sr-only">
          {site.name}, {site.role}
        </h1>
        <div aria-hidden className="flex items-center font-display text-[clamp(2.2rem,10vw,8rem)] leading-none">
          {LETTERS.map((l, i) => (
            <span key={i} className="flex items-center">
              <span className="inline-block overflow-hidden py-[0.06em]">
                <motion.span
                  className="inline-block"
                  initial={{ y: "115%" }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.1 + i * 0.08, duration: 1, ease: [0.16, 1, 0.3, 1] }}
                >
                  {l}
                </motion.span>
              </span>
              {i < LETTERS.length - 1 && (
                <motion.span
                  className="mx-[0.18em] text-[0.4em] text-saffron"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + i * 0.06 }}
                >
                  ●
                </motion.span>
              )}
            </span>
          ))}
        </div>
        <motion.p
          className="mt-6 max-w-md font-mono text-xs uppercase tracking-[0.25em] text-paper/70"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          {site.role} · A drivable portfolio
        </motion.p>

        <div className="mt-12 flex w-full max-w-xs flex-col items-center gap-4">
          <div className="h-px w-full bg-paper/15">
            <div className="h-px origin-left bg-saffron transition-transform" style={{ transform: `scaleX(${shown / 100})` }} />
          </div>
          {ready ? (
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={begin}
              autoFocus
              className="group rounded-full border border-paper/30 px-7 py-3 font-mono text-xs uppercase tracking-[0.25em] transition-colors hover:border-saffron hover:bg-saffron hover:text-ink focus-visible:bg-saffron focus-visible:text-ink"
            >
              Start engine <span className="opacity-60">↵</span>
            </motion.button>
          ) : (
            <p className="font-mono text-xs tabular-nums tracking-[0.25em] text-paper/60" aria-live="polite">
              LOADING WORLD {Math.floor(shown).toString().padStart(3, "0")}%
            </p>
          )}
          {reduced && (
            <p className="max-w-xs text-xs text-paper/60">
              Your system asks for reduced motion — the classic site might be more comfortable.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.2em] text-paper/60">
            {ready && (
              <button
                onClick={() => {
                  initAudio();
                  actions.startTour();
                }}
                className="underline-offset-4 hover:text-paper hover:underline"
              >
                Show me around
              </button>
            )}
            <button onClick={() => actions.open("facts")} className="underline-offset-4 hover:text-paper hover:underline">
              Short on time? Skip to the facts
            </button>
            <a href={site.classic} className="underline-offset-4 hover:text-paper hover:underline">
              Classic site →
            </a>
          </div>
        </div>
      </main>

      {coarse ? (
        <footer className="grid grid-cols-2 gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] font-mono text-[10px] uppercase tracking-[0.2em] text-paper/50">
          <span>Left stick · Drive / walk</span>
          <span className="text-right">Drag the world · Look</span>
        </footer>
      ) : (
        <footer className="grid grid-cols-2 gap-4 p-5 font-mono text-[10px] uppercase tracking-[0.2em] text-paper/50 md:grid-cols-4 md:p-8">
          <span>WASD · Drive / walk</span>
          <span>E · Open &nbsp; F · Get out / in</span>
          <span className="hidden md:block">Click · Aim &amp; shoot (on foot)</span>
          <span className="hidden md:block text-right">N · Night &nbsp; M · Sound</span>
        </footer>
      )}
    </motion.div>
  );
}
