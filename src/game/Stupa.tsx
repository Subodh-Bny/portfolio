"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import Zone from "./Zone";
import CameraBlockers from "./CameraBlocker";
import { SPOTS } from "./layout";
import { game } from "./store";
import { sky } from "./sky";

const FLAG_COLORS = ["#2f5fb3", "#f4f1ea", "#c8412b", "#3f8f4a", "#e8b04a"];
const WHITE = "#f4f1ea";
const GOLD = "#d6a23a";
const SPIRE_TOP = new THREE.Vector3(0, 15.5, 0);
const POLES: [number, number][] = [
  [13, 13],
  [-13, 13],
  [13, -13],
  [-13, -13],
];

function PrayerFlags() {
  const flags = useRef<THREE.Group>(null);
  const lines = useMemo(
    () =>
      POLES.map(([x, z]) => {
        const end = new THREE.Vector3(x, 5.5, z);
        const mid = SPIRE_TOP.clone().lerp(end, 0.5);
        mid.y -= 2.2; // sag
        const curve = new THREE.QuadraticBezierCurve3(SPIRE_TOP, mid, end);
        const pts = curve.getPoints(40);
        const flags = Array.from({ length: 13 }, (_, i) => {
          const t = 0.08 + (i / 13) * 0.88;
          const p = curve.getPoint(t);
          return { p, color: FLAG_COLORS[i % 5], yaw: Math.atan2(x, z) + Math.PI / 2, phase: i * 0.7 + x };
        });
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#5b4636" }));
        return { line, flags };
      }),
    [],
  );

  useFrame(({ clock }) => {
    if (game.get().reduceMotion) return;
    const t = clock.elapsedTime;
    let k = 0;
    flags.current?.children.forEach((f) => {
      f.rotation.x = Math.sin(t * 3 + k * 0.6) * 0.35;
      k++;
    });
  });

  return (
    <group>
      {lines.map((l, i) => (
        <primitive key={i} object={l.line} />
      ))}
      <group ref={flags}>
        {lines.flatMap((l, i) =>
          l.flags.map((f, j) => (
            <group key={`${i}-${j}`} position={f.p} rotation={[0, f.yaw, 0]}>
              <mesh position={[0, -0.45, 0]}>
                <planeGeometry args={[0.7, 0.85]} />
                <meshStandardMaterial color={f.color} side={THREE.DoubleSide} roughness={1} />
              </mesh>
            </group>
          )),
        )}
      </group>
      {POLES.map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, 2.75, z]}>
          <cylinderGeometry args={[0.08, 0.1, 5.5, 6]} />
          <meshStandardMaterial color="#5b4636" />
        </mesh>
      ))}
    </group>
  );
}

/** 0..1: how lit lantern `i` of `n` is, given how far into the night we are. They come on one by one. */
const lanternOn = (night: number, start: number, i: number, gap: number) =>
  THREE.MathUtils.clamp((night - (start + i * gap)) / 0.05, 0, 1);

const LAMP_COUNT = 16;
const PATH_LANTERNS = Array.from({ length: 10 }, (_, i) => ({ x: i % 2 ? 3.6 : -3.6, z: 12.5 + Math.floor(i / 2) * 3.2 }));

/** Butter lamps around the stupa, lit in turn around the ring as dusk falls. */
function Lamps() {
  const mats = useMemo(
    () => Array.from({ length: LAMP_COUNT }, () => new THREE.MeshStandardMaterial({ color: GOLD, emissive: "#ffb347", emissiveIntensity: 0.2, toneMapped: false })),
    [],
  );
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const n = sky.night;
    const t = clock.elapsedTime;
    let lit = 0;
    mats.forEach((m, i) => {
      const on = lanternOn(n, 0.45, i, 0.018);
      lit += on;
      m.emissiveIntensity = 0.2 + on * (4.6 + Math.sin(t * 9 + i * 1.7) * 0.4);
    });
    if (light.current) light.current.intensity = (lit / LAMP_COUNT) * 60;
  });
  return (
    <group>
      {mats.map((m, i) => {
        const a = (i / LAMP_COUNT) * Math.PI * 2 - Math.PI / 2;
        return (
          <mesh key={i} material={m} position={[Math.cos(a) * 7.6, 0.2, Math.sin(a) * 7.6]}>
            <cylinderGeometry args={[0.16, 0.12, 0.25, 6]} />
          </mesh>
        );
      })}
      {/* always mounted: adding/removing lights would recompile every material */}
      <pointLight ref={light} position={[0, 3, 0]} color="#ffb347" intensity={0} distance={22} />
    </group>
  );
}

/** Paper lanterns on posts along the entrance path; they light outward from the stupa after the ring. */
function PathLanterns() {
  const mats = useMemo(
    () => PATH_LANTERNS.map(() => new THREE.MeshStandardMaterial({ color: "#f4e2c0", emissive: "#ff9a3c", emissiveIntensity: 0, roughness: 0.8, toneMapped: false })),
    [],
  );
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const n = sky.night;
    let lit = 0;
    mats.forEach((m, i) => {
      const on = lanternOn(n, 0.75, Math.floor(i / 2), 0.04);
      lit += on;
      m.emissiveIntensity = on * (2.6 + Math.sin(clock.elapsedTime * 3 + i) * 0.25);
    });
    if (light.current) light.current.intensity = (lit / mats.length) * 40;
  });
  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        {PATH_LANTERNS.map((l, i) => (
          <CylinderCollider key={i} args={[1.1, 0.15]} position={[l.x, 1.1, l.z]} />
        ))}
      </RigidBody>
      {PATH_LANTERNS.map((l, i) => (
        <group key={i} position={[l.x, 0, l.z]}>
          <mesh castShadow position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.06, 0.08, 2.2, 6]} />
            <meshStandardMaterial color="#5b4636" />
          </mesh>
          <mesh position={[l.x > 0 ? -0.28 : 0.28, 2.15, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 0.6, 4]} />
            <meshStandardMaterial color="#5b4636" />
          </mesh>
          <mesh material={mats[i]} position={[l.x > 0 ? -0.5 : 0.5, 1.85, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.42, 8]} />
          </mesh>
        </group>
      ))}
      <pointLight ref={light} position={[0, 2.4, 18.5]} color="#ff9a3c" intensity={0} distance={16} />
    </group>
  );
}

export default function Stupa() {
  const { pos } = SPOTS.about;
  return (
    <group position={pos}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[6, 1.5, 6]} position={[0, 1.5, 0]} />
        <CylinderCollider args={[4, 4.6]} position={[0, 5, 0]} />
        {/* tiers */}
        {[
          [12, 0.8, 0.4],
          [10, 0.8, 1.2],
          [8.4, 0.8, 2.0],
        ].map(([w, h, y], i) => (
          <mesh key={i} castShadow receiveShadow position={[0, y, 0]}>
            <boxGeometry args={[w, h, w]} />
            <meshStandardMaterial color={WHITE} roughness={0.9} />
          </mesh>
        ))}
        {/* dome */}
        <mesh castShadow position={[0, 2.4, 0]}>
          <sphereGeometry args={[4.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={WHITE} roughness={0.85} />
        </mesh>
        {/* harmika with eyes on four sides */}
        <mesh castShadow position={[0, 7.4, 0]}>
          <boxGeometry args={[2, 1.6, 2]} />
          <meshStandardMaterial color={GOLD} metalness={0.3} roughness={0.5} />
        </mesh>
        {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((r, i) => (
          <group key={i} rotation={[0, r, 0]}>
            {[-0.45, 0.45].map((x) => (
              <mesh key={x} position={[x, 7.55, 1.01]}>
                <circleGeometry args={[0.18, 12]} />
                <meshBasicMaterial color="#1d2a55" />
              </mesh>
            ))}
            <mesh position={[0, 7.05, 1.01]}>
              <planeGeometry args={[0.12, 0.35]} />
              <meshBasicMaterial color="#1d2a55" />
            </mesh>
          </group>
        ))}
        {/* spire: thirteen steps */}
        {Array.from({ length: 13 }, (_, i) => (
          <mesh key={i} castShadow position={[0, 8.4 + i * 0.5, 0]}>
            <cylinderGeometry args={[1.05 - i * 0.065, 1.1 - i * 0.065, 0.42, 12]} />
            <meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 15.4, 0]}>
          <coneGeometry args={[0.9, 0.6, 12]} />
          <meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 16, 0]}>
          <sphereGeometry args={[0.25, 12, 8]} />
          <meshStandardMaterial color={GOLD} metalness={0.6} roughness={0.3} />
        </mesh>
      </RigidBody>
      <CameraBlockers shapes={[{ kind: "cylinder", args: [3.6, 1.1], position: [0, 12.6, 0] }]} />
      <PrayerFlags />
      <Lamps />
      <PathLanterns />
      <Text
        font="/fonts/unbounded-700.woff"
        fontSize={1.3}
        position={[0, 0.06, 9.6]}
        rotation={[-Math.PI / 2, 0, 0]}
        color="#3b2f28"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.12}
      >
        SUBODH ADHIKARI
      </Text>
      <Text
        font="/fonts/mono-500.woff"
        fontSize={0.55}
        position={[0, 0.06, 11]}
        rotation={[-Math.PI / 2, 0, 0]}
        color="#3b2f28"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.3}
      >
        FRONTEND ENGINEER · KATHMANDU
      </Text>
      <Zone id="about" position={[0, 0, 0]} radius={10} />
    </group>
  );
}
