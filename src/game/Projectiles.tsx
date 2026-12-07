"use client";

import { useEffect, useState } from "react";
import { BallCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";

const COLORS = ["#2f5fb3", "#f4f1ea", "#c8412b", "#3f8f4a", "#e8b04a"];
const SPEED = 42;
const MAX = 18;
const LIFETIME = 5000;

type Ball = { id: number; pos: [number, number, number]; vel: [number, number, number]; color: string };

let nextId = 0;
const listeners = new Set<(b: Ball) => void>();

/** Fire a paint ball from `origin` along `dir` (normalised). */
export function fire(origin: THREE.Vector3, dir: THREE.Vector3) {
  const ball: Ball = {
    id: nextId++,
    pos: [origin.x, origin.y, origin.z],
    vel: [dir.x * SPEED, dir.y * SPEED + 1.5, dir.z * SPEED],
    color: COLORS[nextId % COLORS.length],
  };
  listeners.forEach((l) => l(ball));
}

/** Paint balls in the colours of the prayer flags. They knock crates, cones and the spider's web. */
export default function Projectiles() {
  const [balls, setBalls] = useState<Ball[]>([]);

  useEffect(() => {
    const onFire = (b: Ball) => {
      setBalls((list) => [...list.slice(-(MAX - 1)), b]);
      setTimeout(() => setBalls((list) => list.filter((x) => x.id !== b.id)), LIFETIME);
    };
    listeners.add(onFire);
    return () => {
      listeners.delete(onFire);
    };
  }, []);

  return (
    <>
      {balls.map((b) => (
        <RigidBody key={b.id} name="ball" position={b.pos} linearVelocity={b.vel} colliders={false} ccd>
          <BallCollider args={[0.18]} mass={0.6} restitution={0.5} friction={0.6} />
          <mesh castShadow>
            <icosahedronGeometry args={[0.18, 1]} />
            <meshStandardMaterial color={b.color} emissive={b.color} emissiveIntensity={0.25} flatShading />
          </mesh>
        </RigidBody>
      ))}
    </>
  );
}
