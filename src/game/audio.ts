"use client";

import { game } from "./store";
import { sky } from "./sky";

/**
 * Synthesized sound kit (no audio files). Created on the first user gesture ("Start engine").
 *  - engine: layered oscillators + filtered noise, with simulated gears and throttle load
 *  - tyres: a band-passed noise squeal while sliding
 *  - ambience: wind always, birds by day, crickets at night (follows the sunset)
 *  - one-shots: footsteps per surface, doors, chimes, boost…
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;

/** Master level from the on/off toggle and the volume slider (perceptual curve). */
const masterLevel = () => {
  const { sound, volume } = game.get();
  return sound ? 0.9 * volume * volume : 0;
};

type Engine = {
  saw: OscillatorNode;
  saw2: OscillatorNode;
  sub: OscillatorNode;
  filter: BiquadFilterNode;
  rumble: GainNode;
  rumbleFilter: BiquadFilterNode;
  gain: GainNode;
};
let engine: Engine | null = null;
let skid: { gain: GainNode; filter: BiquadFilterNode } | null = null;
let ambience: { wind: GainNode; windFilter: BiquadFilterNode; crickets: GainNode } | null = null;

function noiseSource(loop = true) {
  const src = ctx!.createBufferSource();
  src.buffer = noise;
  src.loop = loop;
  return src;
}

export function initAudio() {
  if (ctx || typeof window === "undefined") return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = masterLevel();
  master.connect(ctx.destination);

  // two seconds of white noise, shared by everything that hisses
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // ----- engine -----
  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  const saw2 = ctx.createOscillator();
  saw2.type = "sawtooth";
  saw2.detune.value = 9; // slight beating = a fuller, less buzzy tone
  const sub = ctx.createOscillator();
  sub.type = "square";
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = (i / 255) * 2 - 1;
    curve[i] = Math.tanh(x * 2.2);
  }
  shaper.curve = curve;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 400;
  filter.Q.value = 2;
  const oscMix = ctx.createGain();
  oscMix.gain.value = 0.5;
  saw.connect(oscMix);
  saw2.connect(oscMix);
  const subGain = ctx.createGain();
  subGain.gain.value = 0.6;
  sub.connect(subGain).connect(oscMix);
  oscMix.connect(shaper).connect(filter);
  const rumbleSrc = noiseSource();
  const rumbleFilter = ctx.createBiquadFilter();
  rumbleFilter.type = "lowpass";
  rumbleFilter.frequency.value = 140;
  const rumble = ctx.createGain();
  rumble.gain.value = 0;
  rumbleSrc.connect(rumbleFilter).connect(rumble);
  const gain = ctx.createGain();
  gain.gain.value = 0;
  filter.connect(gain);
  rumble.connect(gain);
  gain.connect(master);
  saw.start();
  saw2.start();
  sub.start();
  rumbleSrc.start();
  engine = { saw, saw2, sub, filter, rumble, rumbleFilter, gain };

  // ----- tyre squeal -----
  const skidSrc = noiseSource();
  const skidFilter = ctx.createBiquadFilter();
  skidFilter.type = "bandpass";
  skidFilter.frequency.value = 1100;
  skidFilter.Q.value = 3;
  const skidGain = ctx.createGain();
  skidGain.gain.value = 0;
  skidSrc.connect(skidFilter).connect(skidGain).connect(master);
  skidSrc.start();
  skid = { gain: skidGain, filter: skidFilter };

  // ----- ambience: wind + crickets (birds are scheduled one-shots) -----
  const windSrc = noiseSource();
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "lowpass";
  windFilter.frequency.value = 420;
  const wind = ctx.createGain();
  wind.gain.value = 0;
  windSrc.connect(windFilter).connect(wind).connect(master);
  windSrc.start();

  // crickets: a high tone, chopped fast (the chirp), gated slowly (the rhythm)
  const cricket = ctx.createOscillator();
  cricket.frequency.value = 4300;
  const chop = ctx.createGain();
  chop.gain.value = 0;
  const chopLfo = ctx.createOscillator();
  chopLfo.type = "square";
  chopLfo.frequency.value = 32;
  const chopDepth = ctx.createGain();
  chopDepth.gain.value = 0.5;
  chopLfo.connect(chopDepth).connect(chop.gain);
  const gate = ctx.createGain();
  gate.gain.value = 0;
  const gateLfo = ctx.createOscillator();
  gateLfo.type = "square";
  gateLfo.frequency.value = 1.6;
  const gateDepth = ctx.createGain();
  gateDepth.gain.value = 0.5;
  gateLfo.connect(gateDepth).connect(gate.gain);
  const crickets = ctx.createGain();
  crickets.gain.value = 0;
  cricket.connect(chop).connect(gate).connect(crickets).connect(master);
  [cricket, chopLfo, gateLfo].forEach((o) => o.start());
  ambience = { wind, windFilter, crickets };
  scheduleBird();

  game.subscribe(() => {
    if (!ctx || !master) return;
    master.gain.setTargetAtTime(masterLevel(), ctx.currentTime, 0.05);
  });
  // don't burn battery in a background tab
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else void ctx.resume();
  });
}

/* ------------------------------------------------------------------ */
/* Continuous sounds, updated every frame                              */
/* ------------------------------------------------------------------ */

const GEARS = [0, 7, 13, 19, 26, 40];
let lastSpeed = 0;
let load = 0;

/** Called every frame by the car with its speed (m/s) and whether it is the active vehicle. */
export function setEngine(speed: number, active: boolean) {
  if (!ctx || !engine) return;
  const t = ctx.currentTime;
  const s = Math.abs(speed);
  // throttle load from acceleration: revs and growl rise when you floor it
  load += (Math.max(0, s - lastSpeed) * 30 - load) * 0.08;
  lastSpeed = s;
  const l = Math.min(1, load);
  let g = 0;
  while (g < GEARS.length - 2 && s > GEARS[g + 1]) g++;
  const frac = (s - GEARS[g]) / (GEARS[g + 1] - GEARS[g]);
  const rpm = 0.18 + Math.min(1, frac) * 0.72 + l * 0.1; // 0..1 within the gear
  const f = 38 + rpm * 62 + g * 5;
  engine.saw.frequency.setTargetAtTime(f, t, 0.05);
  engine.saw2.frequency.setTargetAtTime(f * 2, t, 0.05);
  engine.sub.frequency.setTargetAtTime(f / 2, t, 0.05);
  engine.filter.frequency.setTargetAtTime(260 + rpm * 900 + l * 700, t, 0.08);
  engine.rumble.gain.setTargetAtTime(active ? 0.05 + l * 0.12 : 0, t, 0.1);
  engine.rumbleFilter.frequency.setTargetAtTime(110 + rpm * 120, t, 0.1);
  engine.gain.gain.setTargetAtTime(active ? 0.03 + rpm * 0.035 + l * 0.03 : 0, t, 0.12);

  // ambience follows the time of day (cheap to update here: the car ticks every frame)
  if (ambience) {
    const n = sky.night;
    ambience.wind.gain.setTargetAtTime(0.02 + Math.sin(t * 0.21) * 0.008 + Math.sin(t * 0.07) * 0.006, t, 0.6);
    ambience.windFilter.frequency.setTargetAtTime(380 + Math.sin(t * 0.13) * 140, t, 0.6);
    ambience.crickets.gain.setTargetAtTime(Math.max(0, (n - 0.6) / 0.4) * 0.012, t, 0.5);
  }
}

/** 0..1: how hard the tyres are sliding. */
export function setSkid(amount: number) {
  if (!ctx || !skid) return;
  const t = ctx.currentTime;
  skid.gain.gain.setTargetAtTime(amount * 0.07, t, amount > 0 ? 0.04 : 0.12);
  skid.filter.frequency.setTargetAtTime(900 + amount * 700, t, 0.1);
}

/** Birds by day: a little two-to-four note chirp every few seconds, panned somewhere around you. */
function scheduleBird() {
  if (!ctx) return;
  setTimeout(() => {
    if (ctx && master && ctx.state === "running" && sky.night < 0.35) {
      const t0 = ctx.currentTime;
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.6 - 0.8;
      pan.connect(master);
      const notes = 2 + Math.floor(Math.random() * 3);
      const base = 2400 + Math.random() * 1400;
      for (let i = 0; i < notes; i++) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const at = t0 + i * 0.09;
        o.frequency.setValueAtTime(base, at);
        o.frequency.exponentialRampToValueAtTime(base * (1.25 + Math.random() * 0.3), at + 0.06);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.03 * (1 - sky.night), at + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
        o.connect(g).connect(pan);
        o.start(at);
        o.stop(at + 0.08);
      }
    }
    scheduleBird();
  }, 1600 + Math.random() * 4200);
}

/* ------------------------------------------------------------------ */
/* One-shots                                                           */
/* ------------------------------------------------------------------ */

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

/** A short filtered noise burst (footsteps, whooshes). */
function burst(type: BiquadFilterType, freq: number, dur: number, vol: number, q = 1, sweepTo?: number) {
  if (!ctx || !master || !noise) return;
  const t = ctx.currentTime;
  const src = noiseSource(false);
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 1.5);
  src.stop(t + dur + 0.02);
}

export type Surface = "grass" | "dirt" | "road" | "stone";

export const sfx = {
  boing: () => {
    tone(180, 620, 0.12, "sine", 0.2);
    setTimeout(() => tone(620, 140, 0.5, "sine", 0.15), 110);
  },
  pop: () => tone(900, 220, 0.09, "triangle", 0.12),
  open: () => tone(520, 880, 0.12, "sine", 0.08),
  close: () => tone(700, 380, 0.1, "sine", 0.06),
  door: () => {
    tone(160, 90, 0.12, "square", 0.05);
    burst("lowpass", 500, 0.08, 0.12);
  },
  jump: () => tone(300, 600, 0.12, "sine", 0.06),
  roll: () => burst("bandpass", 600, 0.35, 0.12, 0.8, 250),
  thud: (strength = 1) => {
    tone(120, 45, 0.25, "triangle", 0.12 * Math.min(strength, 1.5));
    burst("lowpass", 300, 0.18, 0.15 * Math.min(strength, 1.5));
  },
  boost: () => {
    burst("bandpass", 300, 0.9, 0.18, 1.2, 2400);
    tone(140, 420, 0.6, "sawtooth", 0.035);
  },
  /** Footstep, voiced by what you're walking on. */
  step: (surface: Surface, running = false) => {
    const v = running ? 1.3 : 1;
    if (surface === "grass") burst("lowpass", 700 + Math.random() * 200, 0.07, 0.07 * v, 0.7);
    else if (surface === "dirt") burst("bandpass", 1300 + Math.random() * 400, 0.06, 0.09 * v, 1.4);
    else {
      // hard ground: a short tap and a little heel thump
      burst("highpass", surface === "road" ? 1800 : 2600, 0.035, 0.06 * v, 0.9);
      tone(140, 80, 0.04, "sine", 0.05 * v);
    }
  },
  chime: (step = 0) => {
    const base = 660 * Math.pow(2, (step % 5) / 12);
    tone(base, base, 0.35, "sine", 0.1);
    setTimeout(() => tone(base * 1.5, base * 1.5, 0.5, "sine", 0.08), 90);
  },
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, 0.45, "triangle", 0.09), i * 120)),
};
