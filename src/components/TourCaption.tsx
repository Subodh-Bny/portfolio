"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { actions, game, useGame } from "@/game/store";
import { TOUR } from "@/game/tour";

const STEP_SECONDS = 7;
const btn =
  "rounded-full border border-ink/20 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-ink";

/** Caption card for the guided tour: what you're looking at, with Back / Next / details / end. */
export default function TourCaption() {
  const step = useGame((s) => s.tour);
  const panel = useGame((s) => s.panel);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [shownStep, setShownStep] = useState(step);
  const next = useRef<HTMLButtonElement>(null);

  // reset the timer whenever the step changes (adjusting state during render, not in an effect)
  if (step !== shownStep) {
    setShownStep(step);
    setElapsed(0);
  }

  const last = TOUR.length - 1;
  const go = (n: number) => (n > last ? actions.endTour() : actions.tourGo(Math.max(0, n)));

  // auto-advance; holds while a panel is open or the tour is paused
  useEffect(() => {
    if (step === null || paused || panel) return;
    const id = setInterval(() => setElapsed((e) => e + 0.1), 100);
    return () => clearInterval(id);
  }, [step, paused, panel]);
  useEffect(() => {
    if (step !== null && elapsed >= STEP_SECONDS) go(step + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, step]);

  // keys: → / ← move, Esc ends (ignored while a panel is open: Esc closes the panel first)
  useEffect(() => {
    if (step === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (game.get().panel) return;
      if (e.key === "ArrowRight") go(step + 1);
      else if (e.key === "ArrowLeft") go(step - 1);
      else if (e.key === "Escape") actions.endTour();
      else return;
      e.preventDefault();
    };
    // capture phase: runs before the panel's own Esc handler, so one Esc closes only the panel
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // keyboard users land on "Next" when the tour starts
  const started = step !== null;
  useEffect(() => {
    if (started) next.current?.focus();
  }, [started]);

  if (step === null) return null;
  const s = TOUR[step];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <section
        aria-label="Guided tour"
        className="pointer-events-auto w-full max-w-lg overflow-hidden rounded-2xl bg-paper text-ink shadow-2xl ring-1 ring-black/10"
      >
        <div className="h-1 bg-ink/10">
          <div className="h-1 origin-left bg-clay transition-transform duration-100 ease-linear" style={{ transform: `scaleX(${Math.min(1, elapsed / STEP_SECONDS)})` }} />
        </div>
        <div className="p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-clay">
            Tour · {step + 1} / {TOUR.length}
          </p>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} aria-live="polite">
              <h2 className="mt-1 font-display text-xl leading-tight">{s.title}</h2>
              <p className="mt-1.5 text-ink/75">{s.caption}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button className={btn} onClick={() => go(step - 1)} disabled={step === 0}>
              ← Back
            </button>
            <button ref={next} className={`${btn} border-ink bg-ink text-paper hover:bg-clay hover:border-clay`} onClick={() => go(step + 1)}>
              {step === last ? "Finish" : "Next →"}
            </button>
            {s.id && (
              <button className={btn} onClick={() => actions.open(s.id)}>
                Open details
              </button>
            )}
            <button className={btn} onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
              {paused ? "Resume" : "Pause"}
            </button>
            <button className={`${btn} ml-auto border-transparent`} onClick={actions.endTour}>
              End tour <span aria-hidden className="opacity-60">Esc</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
