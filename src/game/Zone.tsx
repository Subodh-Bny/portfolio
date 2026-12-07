"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { actions, game, type ZoneId } from "./store";
import { ACTOR_NAMES } from "./refs";

type Props = {
  id: ZoneId;
  position: [number, number, number];
  /** Cylinder radius, or box half-extents [x, z]. */
  radius?: number;
  box?: [number, number];
  onEnter?: () => void;
};

const isActor = (name?: string) => !!name && ACTOR_NAMES.has(name);

/** Glowing ground ring that blooms while you stand in the zone, with a pulse rippling outward. */
function Ring({ id, size }: { id: ZoneId; size: number }) {
  const group = useRef<THREE.Group>(null);
  const base = useRef<THREE.MeshBasicMaterial>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const pulseMat = useRef<THREE.MeshBasicMaterial>(null);
  const shown = useRef(0);

  useFrame(({ clock }, dt) => {
    const on = game.get().zone === id ? 1 : 0;
    shown.current = THREE.MathUtils.lerp(shown.current, on, 1 - Math.exp(-(on ? 7 : 10) * dt));
    const s = shown.current;
    const g = group.current;
    if (!g) return;
    g.visible = s > 0.01;
    if (!g.visible) return;
    // overshoot on the way in
    g.scale.setScalar(0.6 + s * 0.4 + Math.sin(s * Math.PI) * 0.12);
    const t = clock.elapsedTime;
    if (base.current) base.current.opacity = s * (0.55 + Math.sin(t * 4) * 0.15);
    const k = (t * 0.7) % 1;
    if (pulse.current) pulse.current.scale.setScalar(1 + k * 0.6);
    if (pulseMat.current) pulseMat.current.opacity = s * (1 - k) * 0.5;
  });

  return (
    <group ref={group} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <mesh>
        <ringGeometry args={[size * 0.92, size, 64]} />
        <meshBasicMaterial ref={base} color="#e8b04a" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={pulse}>
        <ringGeometry args={[size * 0.96, size, 64]} />
        <meshBasicMaterial ref={pulseMat} color="#fff3cf" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Invisible trigger: shows the zone prompt while the car or player is inside. */
export default function Zone({ id, position, radius = 7, box, onEnter }: Props) {
  const enter = (name?: string) => {
    if (!isActor(name)) return;
    actions.enterZone(id);
    onEnter?.();
  };
  const exit = (name?: string) => isActor(name) && actions.leaveZone(id);
  const ringSize = box ? Math.min(box[0], box[1]) * 0.95 : radius * 0.85;

  return (
    <group position={position}>
      <RigidBody type="fixed" colliders={false}>
        {box ? (
          <CuboidCollider
            sensor
            args={[box[0], 2, box[1]]}
            position={[0, 2, 0]}
            onIntersectionEnter={(e) => enter(e.other.rigidBodyObject?.name)}
            onIntersectionExit={(e) => exit(e.other.rigidBodyObject?.name)}
          />
        ) : (
          <CylinderCollider
            sensor
            args={[2, radius]}
            position={[0, 2, 0]}
            onIntersectionEnter={(e) => enter(e.other.rigidBodyObject?.name)}
            onIntersectionExit={(e) => exit(e.other.rigidBodyObject?.name)}
          />
        )}
      </RigidBody>
      <Ring id={id} size={ringSize} />
    </group>
  );
}
