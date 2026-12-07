"use client";

import { useMemo } from "react";
import { Text } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import Zone from "./Zone";
import { SPOTS } from "./layout";
import { toolkit } from "@/content/site";

const COLORS = ["#e8b04a", "#c8412b", "#3d8c84", "#2f5fb3"];
const S = 1.6; // block size

/** Every skill is a physics crate stacked into a wall. Drive through it. */
export default function Toolkit() {
  const { pos } = SPOTS.toolkit;

  const blocks = useMemo(() => {
    const all = toolkit.flatMap((g, gi) => g.items.map((name) => ({ name, color: COLORS[gi % COLORS.length] })));
    // pyramid rows: 6, 5, 4, ... until we run out
    const rows: (typeof all)[] = [];
    let i = 0;
    for (let width = 6; i < all.length && width > 0; width--) {
      rows.push(all.slice(i, i + width));
      i += width;
    }
    return rows.flatMap((row, r) =>
      row.map((b, c) => ({
        ...b,
        position: [pos[0] + (c - (row.length - 1) / 2) * (S + 0.05), S / 2 + r * S, pos[2]] as [number, number, number],
      })),
    );
  }, [pos]);

  return (
    <group>
      {blocks.map((b) => (
        <RigidBody key={b.name} position={b.position} colliders={false} linearDamping={0.2} angularDamping={0.3}>
          <CuboidCollider args={[S / 2, S / 2, S / 2]} mass={0.5} friction={0.7} restitution={0.2} />
          <mesh castShadow receiveShadow>
            <boxGeometry args={[S, S, S]} />
            <meshStandardMaterial color={b.color} flatShading />
          </mesh>
          {[0, Math.PI].map((r) => (
            <Text
              key={r}
              font="/fonts/mono-500.woff"
              fontSize={0.22}
              maxWidth={S - 0.2}
              textAlign="center"
              rotation={[0, r, 0]}
              position={[0, 0, r ? -S / 2 - 0.01 : S / 2 + 0.01]}
              color="#1d1b22"
              anchorX="center"
              anchorY="middle"
            >
              {b.name.toUpperCase()}
            </Text>
          ))}
        </RigidBody>
      ))}
      <Text font="/fonts/unbounded-700.woff" fontSize={1.2} position={[pos[0], 0.06, pos[2] + 6]} rotation={[-Math.PI / 2, 0, 0]} color="#3b2f28" letterSpacing={0.12} anchorX="center">
        TOOLKIT
      </Text>
      <Zone id="toolkit" position={[pos[0], 0, pos[2] + 5]} box={[9, 7]} />
    </group>
  );
}
