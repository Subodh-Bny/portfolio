"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import Zone from "./Zone";
import CameraBlockers from "./CameraBlocker";
import { SPOTS } from "./layout";
import { hasEducation } from "@/content/site";
import { sky } from "./sky";

const WALL = "#efe6d6";
const ROOF = "#8a3b2b";
const WOOD = "#6b4a33";
const BOOKS = ["#2f5fb3", "#c8412b", "#3f8f4a", "#e8b04a"];

/** A small whitewashed library: the Education spot. Only built once education data exists. */
export default function Library() {
  const window1 = useRef<THREE.MeshStandardMaterial>(null);
  const book = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (window1.current) window1.current.emissiveIntensity = THREE.MathUtils.clamp((sky.night - 0.4) / 0.3, 0, 1) * 2.2;
    if (book.current) {
      book.current.position.y = 3.1 + Math.sin(clock.elapsedTime * 1.6) * 0.18;
      book.current.rotation.y += 0.01;
    }
  });
  if (!hasEducation()) return null;
  const { pos } = SPOTS.education;

  return (
    <group position={pos} rotation={[0, Math.PI / 4, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[2.6, 1.8, 2.2]} position={[0, 1.8, -0.6]} />
        <CuboidCollider args={[0.5, 0.6, 0.4]} position={[1.6, 0.6, 2.4]} />
      </RigidBody>
      <CameraBlockers shapes={[{ kind: "box", args: [3, 0.8, 3], position: [0, 3.6, -0.6] }]} />
      {/* plinth, walls, roof */}
      <mesh receiveShadow castShadow position={[0, 0.2, -0.6]}>
        <boxGeometry args={[5.6, 0.4, 4.8]} />
        <meshStandardMaterial color="#b9ab97" flatShading />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 1.7, -0.6]}>
        <boxGeometry args={[4.8, 2.6, 4]} />
        <meshStandardMaterial color={WALL} roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, 3.55, -0.6]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[4.2, 1.6, 4]} />
        <meshStandardMaterial color={ROOF} flatShading />
      </mesh>
      <mesh position={[0, 4.55, -0.6]}>
        <coneGeometry args={[0.16, 0.6, 6]} />
        <meshStandardMaterial color="#d6a23a" metalness={0.5} roughness={0.35} />
      </mesh>
      {/* door and a warm window band (glows at night) */}
      <mesh position={[0, 1.3, 1.41]}>
        <planeGeometry args={[1.1, 1.8]} />
        <meshStandardMaterial color={WOOD} />
      </mesh>
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, 1.9, 1.41]}>
          <planeGeometry args={[0.8, 0.6]} />
          <meshStandardMaterial ref={x < 0 ? window1 : undefined} color="#3a2f28" emissive="#ffb347" emissiveIntensity={0} toneMapped={false} />
        </mesh>
      ))}
      {/* lectern with a stack of books, and an open book floating above */}
      <group position={[1.6, 0, 2.4]}>
        <mesh castShadow position={[0, 0.5, 0]}>
          <boxGeometry args={[0.8, 1, 0.6]} />
          <meshStandardMaterial color={WOOD} />
        </mesh>
        {BOOKS.map((c, i) => (
          <mesh key={c} castShadow position={[0, 1.08 + i * 0.13, 0]} rotation={[0, i * 0.35, 0]}>
            <boxGeometry args={[0.6, 0.12, 0.42]} />
            <meshStandardMaterial color={c} />
          </mesh>
        ))}
      </group>
      <group ref={book} position={[0, 3.1, 2.6]}>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.28, 0, 0]} rotation={[0, 0, side * -0.25]}>
            <boxGeometry args={[0.55, 0.03, 0.7]} />
            <meshStandardMaterial color="#f3e6cf" />
          </mesh>
        ))}
      </group>
      <Text font="/fonts/unbounded-700.woff" fontSize={0.8} position={[0, 0.06, 4.2]} rotation={[-Math.PI / 2, 0, 0]} color="#3b2f28" letterSpacing={0.12} anchorX="center">
        EDUCATION
      </Text>
      <Zone id="education" position={[0, 0, 4.2]} radius={5.5} />
    </group>
  );
}
