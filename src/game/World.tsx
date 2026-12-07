"use client";

import { Suspense, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { AdaptiveDpr, Preload } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import * as THREE from "three";
import Atmosphere from "./Atmosphere";
import Island from "./Island";
import Car from "./Car";
import Stupa from "./Stupa";
import Pavilions from "./Pavilions";
import Milestones from "./Milestones";
import Toolkit from "./Toolkit";
import Mailbox from "./Mailbox";
import SpiderWeb from "./SpiderWeb";
import Player from "./Player";
import Projectiles from "./Projectiles";
import Cones from "./Cones";
import Particles from "./Particles";
import PrayerWheels from "./PrayerWheels";
import { bindInput } from "./input";
import { useGame } from "./store";

function InputBinder() {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => bindInput(canvas), [canvas]);
  return null;
}

export default function World() {
  const mode = useGame((s) => s.mode);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 50, near: 0.1, far: 1200, position: [70, 40, 70] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-label="3D world: drive around the island to explore Subodh's portfolio"
    >
      <InputBinder />
      <Atmosphere />
      <Suspense fallback={null}>
        <Physics gravity={[0, -20, 0]} timeStep="vary">
          <Island />
          <Stupa />
          <Pavilions />
          <Milestones />
          <Toolkit />
          <Mailbox />
          <SpiderWeb />
          <Cones />
          <PrayerWheels />
          <Car />
          {mode === "foot" && <Player />}
          <Projectiles />
        </Physics>
        <Particles />
        <Preload all />
      </Suspense>
      <AdaptiveDpr pixelated={false} />
    </Canvas>
  );
}
