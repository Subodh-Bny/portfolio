"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { game } from "./store";
import { QUALITY } from "./quality";

/**
 * One pooled particle system for dust puffs and sparks. Anything can call `emit()`;
 * particles grow, drift, slow down and shrink away. Single draw call.
 */
const MAX = 320;

type P = { life: number; max: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; grow: number; gravity: number };

const pool: P[] = Array.from({ length: MAX }, () => ({ life: 0, max: 1, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, size: 0, grow: 0, gravity: 0 }));
const colors = new Float32Array(MAX * 3);
let cursor = 0;
let dirtyColors = false;

const tmpColor = new THREE.Color();

export type Emit = {
  x: number;
  y: number;
  z: number;
  count?: number;
  color?: string;
  /** random initial speed */
  speed?: number;
  /** extra upward push */
  up?: number;
  size?: number;
  life?: number;
  /** 1 = falls like sparks, 0 = floats like dust, negative = rises */
  gravity?: number;
  /** grow factor over life (dust grows, sparks shrink) */
  grow?: number;
  spread?: number;
};

export function emit(o: Emit) {
  const n = Math.max(1, Math.round((o.count ?? 1) * QUALITY[game.get().tier].particles));
  tmpColor.set(o.color ?? "#d8bd8a");
  for (let i = 0; i < n; i++) {
    const p = pool[cursor];
    const a = Math.random() * Math.PI * 2;
    const sp = (o.speed ?? 1) * (0.4 + Math.random() * 0.6);
    const spread = o.spread ?? 0.3;
    p.x = o.x + (Math.random() - 0.5) * spread;
    p.y = o.y + Math.random() * spread * 0.5;
    p.z = o.z + (Math.random() - 0.5) * spread;
    p.vx = Math.cos(a) * sp;
    p.vz = Math.sin(a) * sp;
    p.vy = (o.up ?? 0.6) * (0.6 + Math.random() * 0.8);
    p.max = p.life = (o.life ?? 0.9) * (0.7 + Math.random() * 0.6);
    p.size = (o.size ?? 0.35) * (0.7 + Math.random() * 0.6);
    p.grow = o.grow ?? 1.6;
    p.gravity = o.gravity ?? 0;
    colors[cursor * 3] = tmpColor.r;
    colors[cursor * 3 + 1] = tmpColor.g;
    colors[cursor * 3 + 2] = tmpColor.b;
    cursor = (cursor + 1) % MAX;
  }
  dirtyColors = true;
}

const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const pos = new THREE.Vector3();
const scl = new THREE.Vector3();

export default function Particles() {
  const mesh = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const im = mesh.current;
    if (!im) return;
    im.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
    im.frustumCulled = false;
  }, []);

  useFrame((_, rawDt) => {
    const im = mesh.current;
    if (!im) return;
    const dt = Math.min(rawDt, 1 / 30);
    for (let i = 0; i < MAX; i++) {
      const p = pool[i];
      if (p.life <= 0) {
        im.setMatrixAt(i, m.makeScale(0, 0, 0));
        continue;
      }
      p.life -= dt;
      const drag = Math.exp(-2.4 * dt);
      p.vx *= drag;
      p.vz *= drag;
      p.vy = p.vy * drag - p.gravity * 18 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const t = 1 - p.life / p.max; // 0 → 1
      const s = p.size * (1 + (p.grow - 1) * t) * Math.sin(Math.min(1, (1 - t) * 1.6) * Math.PI * 0.5);
      im.setMatrixAt(i, m.compose(pos.set(p.x, p.y, p.z), q, scl.setScalar(Math.max(s, 0))));
    }
    im.instanceMatrix.needsUpdate = true;
    if (dirtyColors && im.instanceColor) {
      im.instanceColor.needsUpdate = true;
      dirtyColors = false;
    }
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX]}>
      <icosahedronGeometry args={[1, 1]} />
      <meshBasicMaterial transparent opacity={0.7} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
}
