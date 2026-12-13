"use client";

import { useEffect, useRef } from "react";
import { BallCollider, CuboidCollider, CylinderCollider, RigidBody, type RapierCollider } from "@react-three/rapier";
import { cameraBlockers } from "./camera";

type Shape =
  | { kind: "box"; args: [number, number, number]; position: [number, number, number]; rotation?: [number, number, number] }
  | { kind: "cylinder"; args: [number, number]; position: [number, number, number] }
  | { kind: "ball"; args: [number]; position: [number, number, number] };

/** Registers a collider handle as a camera blocker for as long as it exists. */
function useBlocker() {
  const ref = useRef<RapierCollider>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const h = c.handle;
    cameraBlockers.add(h);
    return () => {
      cameraBlockers.delete(h);
    };
  }, []);
  return ref;
}

function Blocker(shape: Shape) {
  const ref = useBlocker();
  if (shape.kind === "box") return <CuboidCollider ref={ref} sensor args={shape.args} position={shape.position} rotation={shape.rotation} />;
  if (shape.kind === "cylinder") return <CylinderCollider ref={ref} sensor args={shape.args} position={shape.position} />;
  return <BallCollider ref={ref} sensor args={shape.args} position={shape.position} />;
}

/**
 * Shapes the chase camera won't pass through (roofs, spires, canopies) that have no effect on
 * physics: they're sensors with no handlers, picked out of the camera ray by handle.
 */
export default function CameraBlockers({ shapes, position, rotation }: { shapes: Shape[]; position?: [number, number, number]; rotation?: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={rotation}>
      {shapes.map((s, i) => (
        <Blocker key={i} {...s} />
      ))}
    </RigidBody>
  );
}
