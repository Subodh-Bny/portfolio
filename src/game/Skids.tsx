"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Tyre marks: a ring buffer of thin dark quads on the ground, one draw call.
 * The car adds a segment per rear wheel while it slides; the oldest marks are reused.
 */
const MAX = 600;
const segs: { x: number; z: number; yaw: number; len: number; w: number }[] = [];
let cursor = 0;
let dirty = false;

export function addSkid(ax: number, az: number, bx: number, bz: number, width = 0.32) {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.05 || len > 3) return;
  segs[cursor] = { x: (ax + bx) / 2, z: (az + bz) / 2, yaw: Math.atan2(bx - ax, bz - az), len: len + 0.04, w: width };
  cursor = (cursor + 1) % MAX;
  dirty = true;
}

const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const pos = new THREE.Vector3();
const scl = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);

export default function Skids() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const im = mesh.current;
    if (!im) return;
    for (let i = 0; i < MAX; i++) im.setMatrixAt(i, m.makeScale(0, 0, 0));
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
  }, []);
  useFrame(() => {
    const im = mesh.current;
    if (!im || !dirty) return;
    dirty = false;
    segs.forEach((s, i) => {
      if (!s) return;
      q.setFromAxisAngle(up, s.yaw);
      im.setMatrixAt(i, m.compose(pos.set(s.x, 0.045, s.z), q, scl.set(s.w, 1, s.len)));
    });
    im.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX]} renderOrder={1}>
      {/* unit quad lying flat, long along z */}
      <planeGeometry args={[1, 1]} onUpdate={(g) => g.rotateX(-Math.PI / 2)} />
      <meshBasicMaterial color="#231d19" transparent opacity={0.45} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </instancedMesh>
  );
}
