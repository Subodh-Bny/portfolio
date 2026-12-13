"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";

/** When the last boost started (render-clock seconds); the car reads it. */
export const boost = { at: -99, pending: false };

/** A glowing chevron strip on the experience road: drive over it for a burst of speed. */
export default function BoostPad({ position, yaw = 0 }: { position: [number, number, number]; yaw?: number }) {
  const mats = useMemo(
    () => Array.from({ length: 3 }, () => new THREE.MeshBasicMaterial({ color: "#e8b04a", transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false })),
    [],
  );
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.6, -0.4);
    s.lineTo(0, 0.5);
    s.lineTo(1.6, -0.4);
    s.lineTo(1.6, 0.2);
    s.lineTo(0, 1.1);
    s.lineTo(-1.6, 0.2);
    s.closePath();
    return s;
  }, []);
  const flash = useRef(0);
  useFrame(({ clock }, dt) => {
    flash.current = Math.max(0, flash.current - dt * 2);
    const t = clock.elapsedTime;
    // chevrons pulse in sequence, pointing the way
    mats.forEach((m, i) => (m.opacity = 0.25 + 0.55 * Math.max(0, Math.sin(t * 5 - i * 0.9)) + flash.current * 0.4));
  });
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.4, 6]} />
        <meshBasicMaterial color="#1d1b22" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      {mats.map((m, i) => (
        <mesh key={i} material={m} position={[0, 0.05, 1.6 - i * 1.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <shapeGeometry args={[shape]} />
        </mesh>
      ))}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          sensor
          args={[2.2, 1, 3]}
          position={[0, 1, 0]}
          onIntersectionEnter={(e) => {
            if (e.other.rigidBodyObject?.name !== "car") return;
            boost.pending = true;
            flash.current = 1;
          }}
        />
      </RigidBody>
    </group>
  );
}
