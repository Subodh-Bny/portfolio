"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { BallCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import gsap from "gsap";
import { PICKUPS } from "./layout";
import { actions, game, useGame } from "./store";
import { ACTOR_NAMES } from "./refs";
import { emit } from "./Particles";
import { sfx } from "./audio";

const GOLD = "#e0a83a";
const FLAG_COLORS = ["#2f5fb3", "#f4f1ea", "#c8412b", "#3f8f4a", "#e8b04a"];

function Wheel({ index, pos }: { index: number; pos: [number, number, number] }) {
  const group = useRef<THREE.Group>(null);
  const drum = useRef<THREE.Group>(null);
  const spin = useRef({ speed: 1.2 });
  const isCollected = useGame((s) => s.collected.includes(index));
  // True only while the collect animation plays; afterwards a collected wheel is simply not drawn.
  const [animating, setAnimating] = useState(false);
  const taken = useRef(isCollected);
  // A progress reset brings the wheel back.
  useEffect(() => {
    taken.current = isCollected;
    if (!isCollected && group.current) {
      group.current.scale.setScalar(1);
      spin.current.speed = 1.2;
    }
  }, [isCollected]);

  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g || taken.current) {
      if (drum.current) drum.current.rotation.y += spin.current.speed * dt;
      return;
    }
    g.position.y = pos[1] + Math.sin(clock.elapsedTime * 2 + index) * 0.25;
    if (drum.current) drum.current.rotation.y += spin.current.speed * dt;
  });

  const collect = () => {
    if (taken.current) return;
    taken.current = true;
    setAnimating(true);
    const count = game.get().collected.length;
    actions.collect(index);
    sfx.chime(count);
    for (let i = 0; i < 5; i++) {
      emit({ x: pos[0], y: pos[1] + 0.5, z: pos[2], count: 6, color: i === 0 ? GOLD : FLAG_COLORS[i], speed: 6, up: 6, size: 0.14, grow: 0.3, gravity: 1, life: 1.1, spread: 0.6 });
    }
    if (count + 1 === PICKUPS.length) {
      sfx.fanfare();
      setTimeout(() => {
        for (let i = 0; i < 10; i++) emit({ x: pos[0], y: pos[1] + 2, z: pos[2], count: 8, color: FLAG_COLORS[i % 5], speed: 9, up: 9, size: 0.18, grow: 0.4, gravity: 1, life: 1.6, spread: 1 });
      }, 250);
    }
    const g = group.current;
    if (!g) return setAnimating(false);
    // whirl faster, pop up, then shrink away
    gsap.to(spin.current, { speed: 30, duration: 0.5, ease: "power2.in" });
    gsap
      .timeline({ onComplete: () => setAnimating(false) })
      .to(g.scale, { x: 1.5, y: 1.5, z: 1.5, duration: 0.25, ease: "back.out(3)" })
      .to(g.position, { y: pos[1] + 3, duration: 0.6, ease: "power2.in" }, 0.15)
      .to(g.scale, { x: 0, y: 0, z: 0, duration: 0.4, ease: "back.in(2)" }, 0.35);
  };

  if (isCollected && !animating) return null;

  return (
    <group ref={group} position={pos}>
      <RigidBody type="fixed" colliders={false}>
        <BallCollider
          sensor
          args={[1.8]}
          onIntersectionEnter={(e) => {
            const n = e.other.rigidBodyObject?.name;
            if (n && ACTOR_NAMES.has(n)) collect();
          }}
        />
      </RigidBody>
      {/* soft glow disc on the ground so it can be spotted from afar */}
      <mesh position={[0, -pos[1] + 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.4, 24]} />
        <meshBasicMaterial color={GOLD} transparent opacity={0.25} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={drum}>
        <mesh castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.9, 12]} />
          <meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.35} emissive={GOLD} emissiveIntensity={0.35} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.47, 0.47, 0.22, 12]} />
          <meshStandardMaterial color="#c8412b" emissive="#c8412b" emissiveIntensity={0.3} />
        </mesh>
        <mesh position={[0, 0.55, 0]}>
          <coneGeometry args={[0.5, 0.25, 12]} />
          <meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.55, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.5, 0.25, 12]} />
          <meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <sphereGeometry args={[0.1, 8, 6]} />
          <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={1} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/** Ten hidden prayer wheels. Touch one (car or on foot) to spin it and collect it. */
export default function PrayerWheels() {
  return (
    <>
      {PICKUPS.map((p, i) => (
        <Wheel key={i} index={i} pos={p} />
      ))}
    </>
  );
}
