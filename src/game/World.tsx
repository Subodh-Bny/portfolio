"use client";

import { Suspense, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { PerformanceMonitor, Preload } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import * as THREE from "three";
import Atmosphere from "./Atmosphere";
import TourCamera from "./TourCamera";
import Island from "./Island";
import Car from "./Car";
import Stupa from "./Stupa";
import Pavilions from "./Pavilions";
import Milestones from "./Milestones";
import Toolkit from "./Toolkit";
import Mailbox from "./Mailbox";
import Library from "./Library";
import SpiderWeb from "./SpiderWeb";
import Player from "./Player";
import Projectiles from "./Projectiles";
import Cones from "./Cones";
import BoostPad from "./BoostPad";
import Skids from "./Skids";
import Particles from "./Particles";
import PrayerWheels from "./PrayerWheels";
import { bindInput, input } from "./input";
import { carLook, carState, look, playerState } from "./refs";
import { sfx } from "./audio";
import { actions, game, useGame } from "./store";
import { QUALITY, detectTier } from "./quality";
import { preloadDeferred, windTime } from "./models";

/** `?debug`: expose live refs, the sound kit and the wind clock next to the store hook. */
function DebugHook() {
  useEffect(() => {
    if (!window.__game) return;
    Object.assign(window.__game, { refs: { carState, playerState, look, carLook }, sfx, windTime, input });
  }, []);
  return null;
}

function InputBinder() {
  const canvas = useThree((s) => s.gl.domElement);
  const phase = useGame((s) => s.phase);
  useEffect(() => {
    if (phase === "playing") preloadDeferred();
  }, [phase]);
  useEffect(() => bindInput(canvas), [canvas]);
  // A lost GPU context (low memory, driver reset) can't be recovered in place: show the fallback.
  useEffect(() => {
    const lost = (e: Event) => {
      e.preventDefault();
      game.set({ contextLost: true });
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [canvas]);
  return null;
}

/** Applies the current quality tier's pixel ratio to the live canvas. */
function QualityDpr() {
  const tier = useGame((s) => s.tier);
  const setDpr = useThree((s) => s.setDpr);
  useEffect(() => {
    const [min, max] = QUALITY[tier].dpr;
    setDpr(Math.max(min, Math.min(max, window.devicePixelRatio || 1)));
  }, [tier, setDpr]);
  return null;
}

export default function World() {
  const mode = useGame((s) => s.mode);
  // Antialiasing can only be chosen when the context is created: decide from the first guess.
  const initialTier = game.get().hydrated ? game.get().tier : detectTier();

  return (
    <Canvas
      // PCF: what three.js already used (it dropped PCFSoftShadowMap, R3F's default), minus the warning
      shadows="percentage"
      dpr={QUALITY[initialTier].dpr}
      camera={{ fov: 50, near: 0.1, far: 1200, position: [70, 40, 70] }}
      gl={{ antialias: initialTier !== "low", powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-label="3D world: drive around the island to explore Subodh's portfolio"
    >
      <InputBinder />
      <DebugHook />
      <QualityDpr />
      {/* sustained low FPS steps quality down a tier (auto mode only) */}
      <PerformanceMonitor bounds={(r) => [Math.min(r, 60) * 0.75, Math.min(r, 60) * 0.95]} flipflops={2} onDecline={actions.degrade} />
      <Atmosphere />
      <TourCamera />
      <Suspense fallback={null}>
        <Physics gravity={[0, -20, 0]} timeStep="vary">
          <Island />
          <Stupa />
          <Pavilions />
          <Milestones />
          <Toolkit />
          <Mailbox />
          <Library />
          <SpiderWeb />
          <Cones />
          <BoostPad position={[-24, 0, 12]} />
          <PrayerWheels />
          <Car />
          {/* own boundary: if the walker isn't loaded yet, only it waits, not the whole world */}
          <Suspense fallback={null}>{mode === "foot" && <Player />}</Suspense>
          <Projectiles />
        </Physics>
        <Particles />
        <Skids />
        <Preload all />
      </Suspense>
    </Canvas>
  );
}
