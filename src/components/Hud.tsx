"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { actions, useGame, type ZoneId } from "@/game/store";
import { PICKUPS, SPOTS } from "@/game/layout";
import { input } from "@/game/input";
import { carState, playerState } from "@/game/refs";
import { site } from "@/content/site";
import { useMediaQuery } from "@/lib/useMediaQuery";

const chip =
  "rounded-full border border-white/25 bg-black/35 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-white backdrop-blur-md transition-colors hover:bg-white hover:text-ink";

const tapBtn =
  "grid size-16 select-none place-items-center rounded-full border border-white/30 bg-black/35 text-xl text-white backdrop-blur-md active:bg-white active:text-ink touch-none";

function hold(key: "forward" | "back" | "left" | "right") {
  return {
    onPointerDown: (e: React.PointerEvent) => {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      input[key] = true;
    },
    onPointerUp: () => (input[key] = false),
    onPointerCancel: () => (input[key] = false),
  };
}

function TouchControls({ foot }: { foot: boolean }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between p-5">
      <div className="pointer-events-auto flex gap-3">
        <button aria-label={foot ? "Turn left" : "Steer left"} className={tapBtn} {...hold("left")}>◀</button>
        <button aria-label={foot ? "Turn right" : "Steer right"} className={tapBtn} {...hold("right")}>▶</button>
      </div>
      <div className="pointer-events-auto flex items-end gap-3">
        {foot && (
          <div className="flex flex-col gap-3">
            <button aria-label="Shoot" className={tapBtn} onPointerDown={() => input.fire++}>✺</button>
            <button aria-label="Jump" className={tapBtn} onPointerDown={() => input.jump++}>⤒</button>
          </div>
        )}
        <div className="flex flex-col gap-3">
          <button aria-label={foot ? "Walk forward" : "Accelerate"} className={tapBtn} {...hold("forward")}>▲</button>
          <button aria-label={foot ? "Walk back" : "Brake and reverse"} className={tapBtn} {...hold("back")}>▼</button>
        </div>
      </div>
    </div>
  );
}

function FastTravel({ onClose }: { onClose: () => void }) {
  return (
    <motion.nav
      data-live
      aria-label="Fast travel"
      className="absolute right-0 top-12 w-64 overflow-hidden rounded-xl border border-white/20 bg-black/60 p-2 text-white backdrop-blur-xl"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
    >
      <p className="px-3 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">Fast travel</p>
      <ul>
        {(Object.keys(SPOTS) as ZoneId[]).map((id) => (
          <li key={id}>
            <button
              onClick={() => {
                actions.teleport(id);
                onClose();
              }}
              className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/15"
            >
              {SPOTS[id].label}
            </button>
          </li>
        ))}
      </ul>
    </motion.nav>
  );
}

/** True while the walking player stands next to the car. Polled, not per-frame state. */
function useNearCar(foot: boolean) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!foot) return;
    const id = setInterval(() => setNear(playerState.pos.distanceTo(carState.pos) < 5), 200);
    return () => {
      clearInterval(id);
      setNear(false);
    };
  }, [foot]);
  return foot && near;
}

function Prompt({ k, label, onClick, coarse, offset = 0 }: { k: string; label: string; onClick: () => void; coarse: boolean; offset?: number }) {
  return (
    <motion.div
      className="pointer-events-auto absolute left-1/2 -translate-x-1/2"
      style={{ bottom: (coarse ? 112 : 32) + offset }}
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ type: "spring", damping: 22, stiffness: 300 }}
    >
      <button
        onClick={onClick}
        className="flex items-center gap-3 whitespace-nowrap rounded-full bg-paper py-2 pl-2 pr-5 text-ink shadow-xl ring-1 ring-black/10 transition-transform hover:scale-[1.03]"
      >
        <kbd className="grid size-8 place-items-center rounded-full bg-ink font-mono text-xs text-paper">{k}</kbd>
        <span className="font-mono text-xs uppercase tracking-[0.18em]">{label}</span>
      </button>
    </motion.div>
  );
}

export default function Hud() {
  const zone = useGame((s) => s.zone);
  const panel = useGame((s) => s.panel);
  const night = useGame((s) => s.night);
  const mode = useGame((s) => s.mode);
  const sound = useGame((s) => s.sound);
  const aiming = useGame((s) => s.aiming);
  const locked = useGame((s) => s.locked);
  const altHeld = useGame((s) => s.altHeld);
  const [menu, setMenu] = useState(false);
  const coarse = useMediaQuery("(pointer: coarse)");
  const foot = mode === "foot";
  const nearCar = useNearCar(foot);
  const collected = useGame((s) => s.collected.length);
  const allFound = collected === PICKUPS.length;
  const [toast, setToast] = useState<string | null>(null);
  const [lastCount, setLastCount] = useState(collected);
  if (collected !== lastCount) {
    setLastCount(collected);
    setToast(allFound ? "You spun every prayer wheel — thanks for exploring!" : collected === 1 ? "Prayer wheel found! 9 more are hidden around the island." : null);
  }
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), allFound ? 6000 : 3500);
    return () => clearTimeout(id);
  }, [toast, allFound]);

  return (
    <motion.div className="pointer-events-none fixed inset-0 z-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4, duration: 0.8 }}>
      <div className="flex items-start justify-between p-4 md:p-6">
        <div className="hud-in font-mono text-[11px] uppercase leading-relaxed tracking-[0.2em] text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.5)]">
          <p className="font-display text-sm tracking-[0.12em]">{site.name}</p>
          <p className="text-white/80">{site.role}</p>
          <motion.p
            key={collected}
            className={`mt-3 inline-flex items-center gap-2 rounded-full border px-2.5 py-1 backdrop-blur-md ${allFound ? "border-saffron bg-saffron text-ink" : "border-white/25 bg-black/35"}`}
            initial={collected ? { scale: 1.35 } : { opacity: 0, y: -12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: "spring", damping: 9, stiffness: 300, delay: collected ? 0 : 2.4 }}
            data-live
            aria-live="polite"
          >
            <span aria-hidden className={allFound ? "" : "text-saffron"}>◎</span>
            Prayer wheels {collected} / {PICKUPS.length}
          </motion.p>
        </div>
        <div className="hud-in pointer-events-auto relative flex flex-wrap justify-end gap-2">
          <button className={chip} onClick={() => input.swap++} aria-label={foot ? "Get back in the car" : "Get out and walk"}>
            {foot ? "🚗 Drive" : "🚶 Walk"}
          </button>
          <button className={chip} onClick={actions.toggleNight} aria-label={night ? "Switch to day" : "Switch to night"}>
            {night ? "☀ Day" : "☾ Night"}
          </button>
          <button className={chip} onClick={actions.toggleSound} aria-pressed={sound} aria-label="Sound">
            {sound ? "♪ On" : "♪ Off"}
          </button>
          <button className={chip} onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
            Map
          </button>
          <a href={site.classic} className={`${chip} hidden sm:inline-block`}>
            Classic site →
          </a>
          <AnimatePresence>{menu && <FastTravel onClose={() => setMenu(false)} />}</AnimatePresence>
        </div>
      </div>

      {/* crosshair while aiming */}
      {foot && aiming && !panel && (
        <div aria-hidden className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2">
          <span className="absolute left-1/2 top-0 h-2 w-px -translate-x-1/2 bg-white" />
          <span className="absolute bottom-0 left-1/2 h-2 w-px -translate-x-1/2 bg-white" />
          <span className="absolute left-0 top-1/2 h-px w-2 -translate-y-1/2 bg-white" />
          <span className="absolute right-0 top-1/2 h-px w-2 -translate-y-1/2 bg-white" />
          <span className="absolute left-1/2 top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-saffron" />
        </div>
      )}

      {/* mouse capture status (desktop only) */}
      <AnimatePresence>
        {!coarse && !panel && !locked && (
          <motion.div
            key={altHeld ? "alt" : "free"}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 translate-y-10 rounded-full bg-ink/80 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-paper backdrop-blur"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: altHeld ? 0 : 0.4 }}
            role="status"
          >
            {altHeld ? "Cursor free — release ⌥ to return to the game" : "Click the world to capture the mouse"}
          </motion.div>
        )}
      </AnimatePresence>

      {!coarse && (
        <div className="absolute bottom-6 left-6 hidden max-w-[46%] flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white/85 [text-shadow:0_1px_6px_rgb(0_0_0/0.6)] md:flex">
          {foot ? (
            <>
              <span>WASD · Move</span>
              <span>Shift · Run</span>
              <span>Space · Jump</span>
              <span>Mouse · Aim</span>
              <span>Click · Shoot</span>
              <span>F · Car</span>
              <span>Hold ⌥ · Free cursor</span>
            </>
          ) : (
            <>
              <span>WASD · Drive</span>
              <span>Mouse · Look</span>
              <span>Space · Brake</span>
              <span>F · Walk</span>
              <span>R · Reset</span>
              <span>Hold ⌥ · Free cursor</span>
            </>
          )}
        </div>
      )}

      <AnimatePresence>
        {zone && !panel && <Prompt key={zone} k={coarse ? "↗" : "E"} label={SPOTS[zone].label} onClick={() => actions.open(zone)} coarse={coarse} />}
        {nearCar && !panel && (
          <Prompt key="car" k="F" label="Get in the car" onClick={() => input.swap++} coarse={coarse} offset={zone ? 56 : 0} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            role="status"
            className="absolute left-1/2 top-24 -translate-x-1/2 rounded-full bg-ink/85 px-5 py-2.5 font-mono text-xs uppercase tracking-[0.16em] text-paper shadow-xl backdrop-blur"
            initial={{ opacity: 0, y: -14, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: "spring", damping: 18, stiffness: 260 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {coarse && !panel && <TouchControls foot={foot} />}
    </motion.div>
  );
}
