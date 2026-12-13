"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import Zone from "./Zone";
import { MILESTONE_Z } from "./layout";
import { experiences, type Experience } from "@/content/site";
import { game, useGame } from "./store";
import { carState, playerState } from "./refs";
import { emit } from "./Particles";

const X = -31;
const INK = "#1d1b22";
const SUNK = -6.2;
const REVEAL_DIST = 30;

/** Per-stone spring state and the red thread, kept outside React (mutated every frame). */
const RISE = MILESTONE_Z.map(() => ({ y: SUNK, v: 0 }));
const THREAD = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints(MILESTONE_Z.map((z) => new THREE.Vector3(X + 0.6, 6.6, z))),
  new THREE.LineBasicMaterial({ color: "#c8412b" }),
);

/** A stone that rises out of the ground with a springy overshoot when you come near, and sinks when you leave. */
function Milestone({ e, z, night, index }: { e: Experience; z: number; night: boolean; index: number }) {
  const lift = useRef<THREE.Group>(null);
  const year = e.from.match(/\d{4}/)?.[0] ?? "";
  const dust = useRef(0);

  useFrame(({ camera }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const me = game.get().mode === "foot" ? playerState.pos : carState.pos;
    // also rise for the camera alone (guided tour, intro overview)
    const near =
      Math.hypot(me.x - X, me.z - z) < REVEAL_DIST ||
      Math.hypot(camera.position.x - X, camera.position.z - z) < REVEAL_DIST ||
      game.get().phase === "intro";
    const r = RISE[index];
    const target = near ? 0 : SUNK;
    r.v += (target - r.y) * 60 * dt;
    r.v *= Math.exp(-7 * dt);
    r.y += r.v * dt;
    if (lift.current) lift.current.position.y = r.y;
    // a puff of dust while it is moving through the ground
    dust.current -= dt;
    if (Math.abs(r.v) > 2 && r.y < -0.3 && dust.current <= 0) {
      dust.current = 0.05;
      emit({ x: X + (Math.random() - 0.5) * 1.6, y: 0.2, z: z + (Math.random() - 0.5) * 8, color: "#e0cfa8", speed: 1.4, up: 1.2, size: 0.18, grow: 2.2, life: 1 });
    }
  });

  return (
    <group position={[X, 0, z]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.5, 3.2, 4]} position={[0, 3.2, 0]} />
      </RigidBody>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[1.6, 0.5, 8.6]} />
        <meshStandardMaterial color="#8a6f58" flatShading />
      </mesh>
      <group ref={lift} position={[0, SUNK, 0]}>
        <mesh castShadow receiveShadow position={[0, 3.2, 0]}>
          <boxGeometry args={[1, 6.4, 8]} />
          <meshStandardMaterial color="#efe6d6" flatShading />
        </mesh>
        <mesh position={[0.6, 6.6, 0]}>
          <sphereGeometry args={[0.22, 12, 8]} />
          <meshStandardMaterial color="#c8412b" emissive="#c8412b" emissiveIntensity={night ? 3 : 0.4} toneMapped={false} />
        </mesh>
        <group position={[0.52, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <Text font="/fonts/unbounded-700.woff" fontSize={2.1} position={[0, 4.6, 0]} color={INK} anchorX="center" anchorY="middle">
            {year}
          </Text>
          <Text font="/fonts/mono-500.woff" fontSize={0.34} position={[0, 3.25, 0]} color="#c8412b" letterSpacing={0.2} anchorX="center">
            {`${e.from} — ${e.to}`.toUpperCase()}
          </Text>
          <Text font="/fonts/unbounded-700.woff" fontSize={0.42} position={[0, 2.5, 0]} color={INK} anchorX="center" maxWidth={7} textAlign="center">
            {e.role}
          </Text>
          <Text font="/fonts/mono-500.woff" fontSize={0.36} position={[0, 1.7, 0]} color={INK} letterSpacing={0.1} anchorX="center">
            {e.company.toUpperCase()}
          </Text>
        </group>
      </group>
    </group>
  );
}

export default function Milestones() {
  const night = useGame((s) => s.night);
  // oldest first, south → north
  const items = [...experiences].reverse();

  // the red thread follows the nodes as the stones rise and sink
  useFrame(updateThread);

  return (
    <group>
      <primitive object={THREAD} />
      {items.map((e, i) => (
        <Milestone key={i} e={e} z={MILESTONE_Z[i]} night={night} index={i} />
      ))}
      <Zone id="experience" position={[-24, 0, 0]} box={[5, 28]} />
    </group>
  );
}

function updateThread() {
  const pos = THREAD.geometry.attributes.position as THREE.BufferAttribute;
  RISE.forEach((r, i) => pos.setY(i, 6.6 + r.y));
  pos.needsUpdate = true;
}
