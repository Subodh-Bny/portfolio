"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { actions, useGame } from "@/game/store";
import { PICKUPS, SPOT_IDS, SPOTS } from "@/game/layout";
import { input } from "@/game/input";
import { carState, playerState } from "@/game/refs";
import { site } from "@/content/site";
import { useMediaQuery } from "@/lib/useMediaQuery";
import TouchControls from "./TouchControls";
import Settings from "./Settings";

const chip =
  "inline-flex min-h-9 min-w-9 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-black/35 px-2.5 py-1.5 sm:px-3 font-mono text-[11px] uppercase tracking-[0.18em] text-white backdrop-blur-md transition-colors hover:bg-white hover:text-ink";

/** Icon always, word hidden on phones (the button keeps its accessible name). */
function ChipLabel({ icon, text }: { icon: string; text: string }) {
  return (
    <>
      <span aria-hidden>{icon}</span>
      <span className="max-sm:sr-only">{text}</span>
    </>
  );
}

/** Arrow keys / Home / End move between the menu's buttons. */
function onMenuKeys(e: React.KeyboardEvent<HTMLElement>) {
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
  const i = items.indexOf(document.activeElement as HTMLButtonElement);
  const go = (n: number) => {
    e.preventDefault();
    items[(n + items.length) % items.length]?.focus();
  };
  if (e.key === "ArrowDown") go(i + 1);
  else if (e.key === "ArrowUp") go(i - 1);
  else if (e.key === "Home") go(0);
  else if (e.key === "End") go(items.length - 1);
}

function FastTravel({ onClose }: { onClose: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <motion.nav
      data-live
      id="fast-travel"
      aria-label="Fast travel"
      onKeyDown={onMenuKeys}
      className="absolute right-0 top-full mt-2 w-[min(16rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-white/20 bg-black/60 p-2 text-white backdrop-blur-xl"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
    >
      <p aria-hidden className="px-3 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
        Fast travel
      </p>
      <ul>
        {SPOT_IDS.map((id, i) => (
          <li key={id}>
            <button
              ref={i === 0 ? first : undefined}
              onClick={() => {
                actions.teleport(id);
                onClose();
              }}
              className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-white/15 focus-visible:bg-white/15"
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
      style={{ bottom: (coarse ? 172 : 32) + offset }}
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
  const touring = useGame((s) => s.tour !== null);
  const sound = useGame((s) => s.sound);
  const aiming = useGame((s) => s.aiming);
  const locked = useGame((s) => s.locked);
  const altHeld = useGame((s) => s.altHeld);
  const [menu, setMenu] = useState<null | "map" | "settings">(null);
  const toggleMenu = (m: "map" | "settings") => setMenu((cur) => (cur === m ? null : m));
  const menuBox = useRef<HTMLDivElement>(null);
  const mapBtn = useRef<HTMLButtonElement>(null);
  const settingsBtn = useRef<HTMLButtonElement>(null);
  // Esc closes the open menu and puts focus back on its button; a click/tap elsewhere just closes it.
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(null);
      (menu === "map" ? mapBtn : settingsBtn).current?.focus();
    };
    const onDown = (e: PointerEvent) => !menuBox.current?.contains(e.target as Node) && setMenu(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [menu]);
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
        <div className="hud-in font-mono text-[11px] uppercase leading-relaxed tracking-[0.2em] text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.5)] max-sm:max-w-[46%]">
          <p className="whitespace-nowrap font-display text-xs tracking-[0.1em] sm:text-sm sm:tracking-[0.12em]">{site.name}</p>
          <p className="text-white/80 max-sm:text-[10px]">{site.role}</p>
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
            <span className="max-sm:sr-only">Prayer wheels</span> {collected} / {PICKUPS.length}
          </motion.p>
          {!touring && (
            <button
              onClick={actions.startTour}
              className="pointer-events-auto ml-2 mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/35 px-2.5 py-1 uppercase backdrop-blur-md transition-colors hover:bg-white hover:text-ink"
            >
              <span aria-hidden>▶</span> Tour
            </button>
          )}
          <button
            onClick={() => actions.open("facts")}
            className="pointer-events-auto ml-2 mt-3 inline-flex uppercase items-center gap-1.5 rounded-full border border-white/25 bg-black/35 px-2.5 py-1 backdrop-blur-md transition-colors hover:bg-white hover:text-ink"
          >
            <span aria-hidden>▤</span> Facts<span className="max-sm:hidden">&nbsp;· CV</span>
          </button>
        </div>
        <div ref={menuBox} className="hud-in pointer-events-auto relative flex flex-wrap justify-end gap-2">
          <button className={chip} onClick={() => input.swap++} aria-label={foot ? "Get back in the car" : "Get out and walk"}>
            <ChipLabel icon={foot ? "🚗" : "🚶"} text={foot ? "Drive" : "Walk"} />
          </button>
          <button className={chip} onClick={actions.toggleNight} aria-label={night ? "Switch to day" : "Switch to night"}>
            <ChipLabel icon={night ? "☀" : "☾"} text={night ? "Day" : "Night"} />
          </button>
          <button className={`${chip} max-sm:hidden`} onClick={actions.toggleSound} aria-pressed={sound} aria-label="Sound">
            <ChipLabel icon="♪" text={sound ? "On" : "Off"} />
          </button>
          <button ref={mapBtn} className={chip} onClick={() => toggleMenu("map")} aria-expanded={menu === "map"} aria-controls="fast-travel" aria-label="Map: fast travel">
            <ChipLabel icon="⌖" text="Map" />
          </button>
          <button ref={settingsBtn} className={chip} onClick={() => toggleMenu("settings")} aria-expanded={menu === "settings"} aria-controls="settings" aria-label="Settings">
            <span aria-hidden>⚙</span>
          </button>
          <a href={site.classic} className={`${chip} max-sm:hidden`}>
            Classic site →
          </a>
          <AnimatePresence>
            {menu === "map" && !panel && <FastTravel key="map" onClose={() => setMenu(null)} />}
            {menu === "settings" && !panel && <Settings key="settings" />}
          </AnimatePresence>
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
        {!coarse && !panel && !locked && !touring && (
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

      {!coarse && !touring && (
        <div className="absolute bottom-6 left-6 hidden max-w-[min(46%,calc(50vw-210px))] flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white/85 [text-shadow:0_1px_6px_rgb(0_0_0/0.6)] md:flex">
          {foot ? (
            <>
              <span>WASD · Move</span>
              <span>Shift · Run</span>
              <span>Space · Jump</span>
              <span>C · Roll</span>
              <span>Mouse · Aim</span>
              <span>Click · Shoot</span>
              <span>F · Car</span>
              <span>Hold ⌥ · Free cursor</span>
            </>
          ) : (
            <>
              <span>WASD · Drive</span>
              <span>Mouse · Look</span>
              <span>Space · Handbrake</span>
              <span>F · Walk</span>
              <span>R · Reset</span>
              <span>Hold ⌥ · Free cursor</span>
            </>
          )}
        </div>
      )}

      <AnimatePresence>
        {zone && !panel && !touring && <Prompt key={zone} k={coarse ? "↗" : "E"} label={SPOTS[zone].label} onClick={() => actions.open(zone)} coarse={coarse} />}
        {nearCar && !panel && !touring && (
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

      {/* screen readers: announce arriving at a spot (the 3D scene itself is silent) */}
      <p className="sr-only" aria-live="polite">
        {zone && !panel ? `You've reached ${SPOTS[zone].label}. Press E or Enter to open it.` : ""}
      </p>

      {coarse && !panel && !touring && <TouchControls foot={foot} />}
    </motion.div>
  );
}
