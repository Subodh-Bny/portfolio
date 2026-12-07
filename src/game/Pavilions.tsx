"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text, useTexture } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import Zone from "./Zone";
import { SPOTS } from "./layout";
import { projects, type Project } from "@/content/site";
import { useGame, type ZoneId } from "./store";

const WOOD = "#6b4a33";
const STONE = "#b9ab97";

function Pavilion({ project, id }: { project: Project; id: ZoneId }) {
  const { pos } = SPOTS[id];
  const tex = useTexture(project.image, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
  });
  const aspect = tex.image ? (tex.image as HTMLImageElement).width / (tex.image as HTMLImageElement).height : 2;
  const label = useRef<THREE.Group>(null);
  const active = useGame((s) => s.zone === id);
  const night = useGame((s) => s.night);

  useFrame(({ clock }, dt) => {
    const g = label.current;
    if (!g) return;
    g.position.y = 9.6 + Math.sin(clock.elapsedTime * 1.5 + pos[2]) * 0.25;
    const target = active ? 1.25 : 1;
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, target, 1 - Math.exp(-8 * dt)));
  });

  const screenW = 7;
  const screenH = screenW / aspect;

  return (
    <group position={pos}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[4, 0.4, 4]} position={[0, 0.4, 0]} />
        <CuboidCollider args={[0.3, 2.5, 3.8]} position={[-6, 2.5, 0]} />
        {/* platform */}
        <mesh castShadow receiveShadow position={[0, 0.4, 0]}>
          <boxGeometry args={[8, 0.8, 8]} />
          <meshStandardMaterial color={STONE} flatShading />
        </mesh>
        {/* posts */}
        {[
          [-3.2, -3.2],
          [3.2, -3.2],
          [-3.2, 3.2],
          [3.2, 3.2],
        ].map(([x, z], i) => (
          <mesh key={i} castShadow position={[x, 2.8, z]}>
            <boxGeometry args={[0.4, 4, 0.4]} />
            <meshStandardMaterial color={WOOD} />
          </mesh>
        ))}
        {/* two-tier pagoda roof */}
        <mesh castShadow position={[0, 5.6, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[6.4, 1.8, 4]} />
          <meshStandardMaterial color={project.color} flatShading />
        </mesh>
        <mesh position={[0, 6.4, 0]}>
          <boxGeometry args={[2.6, 0.9, 2.6]} />
          <meshStandardMaterial color={WOOD} />
        </mesh>
        <mesh castShadow position={[0, 7.5, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[3.4, 1.5, 4]} />
          <meshStandardMaterial color={project.color} flatShading />
        </mesh>
        <mesh position={[0, 8.45, 0]}>
          <coneGeometry args={[0.18, 0.7, 6]} />
          <meshStandardMaterial color="#d6a23a" metalness={0.5} roughness={0.35} />
        </mesh>
        {/* billboard facing the approach road (west) */}
        <group position={[-6, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          {[-screenW / 2 - 0.15, screenW / 2 + 0.15].map((x) => (
            <mesh key={x} castShadow position={[x, 2.3, -0.05]}>
              <boxGeometry args={[0.25, 4.6, 0.25]} />
              <meshStandardMaterial color={WOOD} />
            </mesh>
          ))}
          <mesh position={[0, 1.2 + screenH / 2 + 0.6, -0.12]}>
            <boxGeometry args={[screenW + 0.4, screenH + 0.4, 0.12]} />
            <meshStandardMaterial color="#1d1b22" />
          </mesh>
          <mesh position={[0, 1.2 + screenH / 2 + 0.6, -0.05]}>
            <planeGeometry args={[screenW, screenH]} />
            <meshBasicMaterial map={tex} toneMapped={false} color={night ? "#cfcfcf" : "#ffffff"} />
          </mesh>
        </group>
      </RigidBody>
      <group ref={label} position={[-1, 9.6, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <Text font="/fonts/unbounded-700.woff" fontSize={1} color="#1d1b22" outlineWidth={0.04} outlineColor="#f3e6cf" anchorX="center" anchorY="middle">
          {project.name.toUpperCase()}
        </Text>
        <Text font="/fonts/mono-500.woff" fontSize={0.38} position={[0, -0.85, 0]} color="#1d1b22" outlineWidth={0.02} outlineColor="#f3e6cf" letterSpacing={0.2} anchorX="center">
          {project.tech.slice(0, 3).join(" · ").toUpperCase()}
        </Text>
      </group>
      <Zone id={id} position={[-9, 0, 0]} box={[4, 5]} />
    </group>
  );
}

export default function Pavilions() {
  return (
    <>
      {projects.map((p, i) => (
        <Pavilion key={p.slug} project={p} id={`project-${i}` as ZoneId} />
      ))}
    </>
  );
}
