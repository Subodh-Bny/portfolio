"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { actions, useGame } from "@/game/store";
import { PICKUPS } from "@/game/layout";
import type { QualitySetting } from "@/game/quality";

const OPTIONS: { value: QualitySetting; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

/** Sound, volume, graphics quality and progress. Everything here is remembered across visits. */
export default function Settings() {
  const sound = useGame((s) => s.sound);
  const volume = useGame((s) => s.volume);
  const quality = useGame((s) => s.quality);
  const tier = useGame((s) => s.tier);
  const collected = useGame((s) => s.collected.length);
  const reduceMotion = useGame((s) => s.reduceMotion);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.querySelector<HTMLElement>("button, input")?.focus(), []);

  return (
    <motion.div
      ref={box}
      data-live
      id="settings"
      role="dialog"
      aria-label="Settings"
      className="absolute right-0 top-full mt-2 w-[min(17rem,calc(100vw-2rem))] space-y-4 rounded-xl border border-white/20 bg-black/65 p-4 text-white backdrop-blur-xl"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
    >
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="volume" className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
            Volume
          </label>
          <button
            onClick={actions.toggleSound}
            aria-pressed={!sound}
            className="rounded-full border border-white/25 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] hover:bg-white hover:text-ink"
          >
            {sound ? "Mute" : "Unmute"}
          </button>
        </div>
        <input
          id="volume"
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round((sound ? volume : 0) * 100)}
          onChange={(e) => actions.setVolume(Number(e.target.value) / 100)}
          aria-valuetext={`${Math.round((sound ? volume : 0) * 100)}%`}
          className="w-full accent-saffron"
        />
      </div>

      <fieldset>
        <legend className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
          Graphics <span className="normal-case tracking-normal text-white/45">· using {tier}</span>
        </legend>
        <div className="grid grid-cols-4 gap-1 rounded-full border border-white/20 p-1">
          {OPTIONS.map((o) => (
            <label
              key={o.value}
              className={`cursor-pointer rounded-full py-1 text-center font-mono text-[10px] uppercase tracking-[0.1em] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-saffron ${quality === o.value ? "bg-white text-ink" : "hover:bg-white/15"}`}
            >
              <input
                type="radio"
                name="quality"
                value={o.value}
                checked={quality === o.value}
                onChange={() => actions.setQuality(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
          Reduce motion
          <span className="block normal-case tracking-normal text-white/45">No swoop, shake or sway</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={reduceMotion}
          onChange={(e) => actions.setReduceMotion(e.target.checked)}
          className="size-5 accent-saffron"
        />
      </label>

      <div className="flex items-center justify-between border-t border-white/10 pt-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/60">
          Prayer wheels {collected}/{PICKUPS.length}
        </span>
        <button
          onClick={actions.resetProgress}
          disabled={!collected}
          className="rounded-full border border-white/25 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] hover:bg-white hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-white"
        >
          Reset
        </button>
      </div>
    </motion.div>
  );
}
