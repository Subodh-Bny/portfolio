"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import Zone from "./Zone";
import { SPOTS } from "./layout";
import { useGame } from "./store";

export default function Mailbox() {
  const { pos } = SPOTS.contact;
  const flag = useRef<THREE.Group>(null);
  const letter = useRef<THREE.Group>(null);
  const active = useGame((s) => s.zone === "contact");

  useFrame(({ clock }, dt) => {
    const k = 1 - Math.exp(-6 * dt);
    if (flag.current) flag.current.rotation.z = THREE.MathUtils.lerp(flag.current.rotation.z, active ? 0 : -Math.PI / 2, k);
    if (letter.current) {
      letter.current.position.y = 4.6 + Math.sin(clock.elapsedTime * 2) * 0.3;
      letter.current.rotation.y += dt * 1.2;
    }
  });

  return (
    <group position={pos} rotation={[0, (3 * Math.PI) / 4, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.8, 1.6, 0.8]} position={[0, 1.6, 0]} />
        <mesh castShadow position={[0, 1, 0]}>
          <boxGeometry args={[0.3, 2, 0.3]} />
          <meshStandardMaterial color="#6b4a33" />
        </mesh>
        <mesh castShadow position={[0, 2.4, 0]}>
          <boxGeometry args={[1.4, 1, 1.8]} />
          <meshStandardMaterial color="#c8412b" flatShading />
        </mesh>
        <mesh castShadow position={[0, 2.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.7, 0.7, 1.8, 12, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#c8412b" flatShading side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 2.5, 0.91]}>
          <planeGeometry args={[0.8, 0.12]} />
          <meshBasicMaterial color="#1d1b22" />
        </mesh>
        <group ref={flag} position={[0.72, 2.4, -0.4]}>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.06, 1, 0.06]} />
            <meshStandardMaterial color="#e8b04a" />
          </mesh>
          <mesh position={[0, 0.85, 0.22]}>
            <boxGeometry args={[0.06, 0.32, 0.45]} />
            <meshStandardMaterial color="#e8b04a" />
          </mesh>
        </group>
      </RigidBody>
      <group ref={letter} position={[0, 4.6, 0]}>
        <mesh>
          <boxGeometry args={[1.2, 0.8, 0.06]} />
          <meshStandardMaterial color="#f3e6cf" />
        </mesh>
        <mesh position={[0, 0.12, 0.035]} rotation={[0, 0, Math.PI / 4]}>
          <planeGeometry args={[0.7, 0.7]} />
          <meshStandardMaterial color="#e3d3b6" />
        </mesh>
      </group>
      <Text font="/fonts/unbounded-700.woff" fontSize={0.9} position={[0, 0.06, 3.4]} rotation={[-Math.PI / 2, 0, 0]} color="#3b2f28" letterSpacing={0.12} anchorX="center">
        SAY HELLO
      </Text>
      <Zone id="contact" position={[0, 0, 2]} radius={6} />
    </group>
  );
}
