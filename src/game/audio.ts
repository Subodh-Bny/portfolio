"use client";

import { game } from "./store";

/**
 * Tiny synthesized sound kit (no audio files): an engine hum that follows speed,
 * plus a few one-shot effects. Created on the first user gesture ("Start engine").
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let engine: { osc: OscillatorNode; sub: OscillatorNode; gain: GainNode; filter: BiquadFilterNode } | null = null;

export function initAudio() {
  if (ctx || typeof window === "undefined") return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = game.get().sound ? 0.7 : 0;
  master.connect(ctx.destination);

  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  const sub = ctx.createOscillator();
  sub.type = "square";
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 400;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  osc.connect(filter);
  sub.connect(filter);
  filter.connect(gain).connect(master);
  osc.start();
  sub.start();
  engine = { osc, sub, gain, filter };

  game.subscribe(() => {
    if (!ctx || !master) return;
    master.gain.setTargetAtTime(game.get().sound ? 0.7 : 0, ctx.currentTime, 0.05);
  });
}

/** Called every frame by the car with its speed (m/s) and whether it is the active vehicle. */
export function setEngine(speed: number, active: boolean) {
  if (!ctx || !engine) return;
  const t = ctx.currentTime;
  const s = Math.abs(speed);
  engine.osc.frequency.setTargetAtTime(48 + s * 5.5, t, 0.08);
  engine.sub.frequency.setTargetAtTime(24 + s * 2.75, t, 0.08);
  engine.filter.frequency.setTargetAtTime(300 + s * 60, t, 0.1);
  engine.gain.gain.setTargetAtTime(active ? 0.035 + Math.min(s / 20, 1) * 0.05 : 0, t, 0.15);
}

function tone(freq: number, to: number, dur: number, type: OscillatorType, vol = 0.15) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  boing: () => {
    tone(180, 620, 0.12, "sine", 0.2);
    setTimeout(() => tone(620, 140, 0.5, "sine", 0.15), 110);
  },
  pop: () => tone(900, 220, 0.09, "triangle", 0.12),
  open: () => tone(520, 880, 0.12, "sine", 0.08),
  close: () => tone(700, 380, 0.1, "sine", 0.06),
  door: () => tone(160, 90, 0.12, "square", 0.06),
  jump: () => tone(300, 600, 0.12, "sine", 0.06),
  thud: (strength = 1) => tone(120, 45, 0.25, "triangle", 0.12 * Math.min(strength, 1.5)),
  chime: (step = 0) => {
    const base = 660 * Math.pow(2, (step % 5) / 12);
    tone(base, base, 0.35, "sine", 0.1);
    setTimeout(() => tone(base * 1.5, base * 1.5, 0.5, "sine", 0.08), 90);
  },
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, 0.45, "triangle", 0.09), i * 120)),
};
