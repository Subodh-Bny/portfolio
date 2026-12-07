"use client";

import { useMemo } from "react";
import { CylinderCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { MODELS, useFittedModel } from "./models";
import { SPOTS } from "./layout";

/** A slalom of physics traffic cones on the way to the toolkit. */
export default function Cones() {
  const base = useFittedModel(MODELS.cone, 0.9, "height");
  const { pos } = SPOTS.toolkit;
  const cones = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        x: pos[0] + (i % 2 ? 2.2 : -2.2),
        z: pos[2] + 26 - i * 3,
        model: base.clone(true) as THREE.Group,
      })),
    [base, pos],
  );
  return (
    <>
      {cones.map((c, i) => (
        <RigidBody key={i} position={[c.x, 0.05, c.z]} colliders={false} linearDamping={0.4} angularDamping={0.4}>
          <CylinderCollider args={[0.45, 0.3]} position={[0, 0.45, 0]} mass={0.15} friction={0.8} />
          <primitive object={c.model} />
        </RigidBody>
      ))}
    </>
  );
}
