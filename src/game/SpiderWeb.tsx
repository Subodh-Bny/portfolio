"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import gsap from "gsap";
import Zone from "./Zone";
import CameraBlockers from "./CameraBlocker";
import { SPOTS } from "./layout";
import { actions, game, useGame } from "./store";
import { rng } from "./Island";
import { sfx } from "./audio";

const SPOKES = 14;
const RINGS = 9;
const RADIUS = 5.2;
const CENTER_Y = 6;
const POST_X = 6.4;

/** A real 3D web: spokes and spiral threads that ripple outward when the car hits it. */
function buildWeb() {
  {
    const rand = rng(5);
    // node grid [spoke][ring]
    const nodes: THREE.Vector3[][] = [];
    for (let i = 0; i < SPOKES; i++) {
      const a = (i / SPOKES) * Math.PI * 2 + (rand() - 0.5) * 0.15;
      const ring: THREE.Vector3[] = [];
      for (let k = 1; k <= RINGS; k++) {
        const r = (k / RINGS) * RADIUS * (0.92 + rand() * 0.12);
        ring.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
      }
      nodes.push(ring);
    }
    const segs: THREE.Vector3[] = [];
    const center = new THREE.Vector3();
    for (let i = 0; i < SPOKES; i++) {
      segs.push(center, nodes[i][0]);
      for (let k = 0; k < RINGS - 1; k++) segs.push(nodes[i][k], nodes[i][k + 1]);
      for (let k = 0; k < RINGS; k++) segs.push(nodes[i][k], nodes[(i + 1) % SPOKES][k]);
    }
    // anchor threads from outer ring to the two posts
    const anchors = [
      [new THREE.Vector3(-POST_X, 3.5, 0), new THREE.Vector3(-POST_X, -3, 0)],
      [new THREE.Vector3(POST_X, 3.5, 0), new THREE.Vector3(POST_X, -3, 0)],
    ];
    for (let i = 0; i < SPOKES; i++) {
      const outer = nodes[i][RINGS - 1];
      const side = outer.x < 0 ? anchors[0] : anchors[1];
      const tgt = outer.y > 0 ? side[0] : side[1];
      if (i % 2 === 0) segs.push(outer, tgt);
    }
    const g = new THREE.BufferGeometry().setFromPoints(segs);
    const pos = g.attributes.position;
    const base = Float32Array.from(pos.array as Float32Array);
    const radial = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const y = base[i * 3 + 1];
      const r = Math.hypot(x, y);
      // anchors stay put; the web itself moves
      radial[i] = Math.abs(x) >= POST_X - 0.01 ? -1 : r / RADIUS;
    }
    return { geometry: g, base, radial };
  }
}

function Web({ hitAt }: { hitAt: React.RefObject<number> }) {
  const lines = useRef<THREE.LineSegments>(null);
  const data = useRef<ReturnType<typeof buildWeb> | null>(null);

  useEffect(() => {
    const web = buildWeb();
    data.current = web;
    if (lines.current) lines.current.geometry = web.geometry;
    return () => web.geometry.dispose();
  }, []);

  useFrame(({ clock }) => {
    const web = data.current;
    if (!web) return;
    const { geometry, base, radial } = web;
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const t = clock.elapsedTime;
    const since = t - (hitAt.current ?? -99);
    const still = game.get().reduceMotion;
    const amp = since < 6 ? (still ? 0.5 : 1.6) * Math.exp(-since * 1.1) : 0;
    for (let i = 0; i < pos.count; i++) {
      const r = radial[i];
      if (r < 0) continue;
      const falloff = 1 - r * 0.85;
      const breeze = still ? 0 : Math.sin(t * 1.3 + base[i * 3] * 0.4) * 0.08 * r;
      const ripple = amp * falloff * Math.sin(since * 9 - r * 7);
      arr[i * 3 + 2] = base[i * 3 + 2] + breeze + ripple;
    }
    pos.needsUpdate = true;
  });

  return (
    <lineSegments ref={lines} position={[0, CENTER_Y, 0]}>
      <lineBasicMaterial color="#f4f1ea" transparent opacity={0.85} />
    </lineSegments>
  );
}

function Spider() {
  const drop = useRef<THREE.Group>(null);
  const thread = useRef<THREE.Mesh>(null);
  const legs = useRef<THREE.Group>(null);
  const night = useGame((s) => s.night);
  const hits = useGame((s) => s.webHits);

  useEffect(() => {
    if (!hits || !drop.current) return;
    sfx.boing();
    const d = drop.current;
    gsap.killTweensOf(d.position);
    gsap
      .timeline()
      .to(d.position, { y: -3.4, duration: 0.35, ease: "power2.in" })
      .to(d.position, { y: -1.2, duration: 1.6, ease: "elastic.out(1.1, 0.25)" });
  }, [hits]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (legs.current) {
      legs.current.children.forEach((l, i) => {
        l.rotation.x = Math.sin(t * 6 + i) * 0.12;
      });
    }
    if (drop.current && thread.current) {
      const y = drop.current.position.y; // negative: below the hub
      thread.current.scale.y = Math.max(-y, 0.01);
      thread.current.position.y = y / 2;
    }
  });

  const body = "#1d1b22";
  return (
    <group position={[0, CENTER_Y, 0.05]}>
      <mesh ref={thread}>
        <cylinderGeometry args={[0.015, 0.015, 1, 4]} />
        <meshBasicMaterial color="#f4f1ea" />
      </mesh>
      <group
        ref={drop}
        position={[0, -1.2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          actions.hitWeb();
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <mesh castShadow position={[0, -0.75, 0]} scale={[1, 1.25, 1]}>
          <sphereGeometry args={[0.55, 12, 10]} />
          <meshStandardMaterial color={body} roughness={0.4} />
        </mesh>
        {/* hourglass mark */}
        <mesh position={[0, -0.85, 0.5]} rotation={[0, 0, Math.PI / 4]}>
          <planeGeometry args={[0.22, 0.22]} />
          <meshBasicMaterial color="#c8412b" />
        </mesh>
        <mesh castShadow position={[0, 0, 0]}>
          <sphereGeometry args={[0.36, 12, 10]} />
          <meshStandardMaterial color={body} roughness={0.4} />
        </mesh>
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} position={[x, 0.12, 0.31]}>
            <sphereGeometry args={[0.07, 8, 6]} />
            <meshStandardMaterial color="#ffd98a" emissive="#ffb347" emissiveIntensity={night ? 6 : 1} toneMapped={false} />
          </mesh>
        ))}
        <group ref={legs}>
          {Array.from({ length: 8 }, (_, i) => {
            const side = i < 4 ? -1 : 1;
            const k = i % 4;
            const angle = (k - 1.5) * 0.45;
            return (
              <group key={i} rotation={[0, 0, side * (0.4 + angle)]} position={[side * 0.25, 0, 0]}>
                <mesh position={[side * 0.45, 0.18, 0]} rotation={[0, 0, side * -0.9]}>
                  <cylinderGeometry args={[0.04, 0.05, 0.9, 5]} />
                  <meshStandardMaterial color={body} />
                </mesh>
                <mesh position={[side * 0.98, -0.12, 0]} rotation={[0, 0, side * 0.5]}>
                  <cylinderGeometry args={[0.03, 0.04, 0.95, 5]} />
                  <meshStandardMaterial color={body} />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>
    </group>
  );
}

export default function SpiderWeb() {
  const { pos } = SPOTS.spider;
  const hitAt = useRef(-99);
  const clockRef = useRef(0);
  const lastHits = useRef(0);

  useFrame(({ clock }) => {
    clockRef.current = clock.elapsedTime;
  });

  // Keep ripple timing on the render clock whenever the web is hit.
  useEffect(
    () =>
      game.subscribe(() => {
        const n = game.get().webHits;
        if (n !== lastHits.current) {
          lastHits.current = n;
          hitAt.current = clockRef.current;
        }
      }),
    [],
  );

  return (
    <group position={pos} rotation={[0, -2.47, 0]}>
      <RigidBody type="fixed" colliders={false}>
        {[-POST_X, POST_X].map((x) => (
          <group key={x}>
            <CylinderCollider args={[5, 0.5]} position={[x, 5, 0]} />
            <mesh castShadow position={[x, 5, 0]}>
              <cylinderGeometry args={[0.35, 0.55, 10, 7]} />
              <meshStandardMaterial color="#5b4636" flatShading />
            </mesh>
            <mesh castShadow position={[x, 10.5, 0]}>
              <dodecahedronGeometry args={[2.2, 0]} />
              <meshStandardMaterial color="#2f6b4f" flatShading />
            </mesh>
          </group>
        ))}
        {/* the web is springy: it bounces the car back */}
        <CuboidCollider
          args={[POST_X - 0.6, 4.5, 0.2]}
          position={[0, CENTER_Y - 1, 0]}
          restitution={1.4}
          onCollisionEnter={(e) => e.other.rigidBodyObject?.name === "ball" && actions.hitWeb()}
        />
      </RigidBody>
      <CameraBlockers shapes={[-POST_X, POST_X].map((x) => ({ kind: "ball" as const, args: [2] as [number], position: [x, 10.5, 0] as [number, number, number] }))} />
      <Web hitAt={hitAt} />
      <Spider />
      <Zone id="spider" position={[0, 0, 2.2]} box={[5.5, 2]} onEnter={actions.hitWeb} />
    </group>
  );
}
