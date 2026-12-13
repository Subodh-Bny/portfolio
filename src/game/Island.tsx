"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { ACTIVE_SPOTS, ISLAND_RADIUS, PICKUPS, SPOT_IDS, SPOTS, SPAWN } from "./layout";
import { Instanced, MODELS, windTime, type Placement } from "./models";
import { game, useGame } from "./store";
import { QUALITY } from "./quality";
import CameraBlockers from "./CameraBlocker";
import { sky } from "./sky";

export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = {
  grass: "#7fa65a",
  grassDark: "#5f8a45",
  dirt: "#d8bd8a",
  rock: "#8a6f58",
  rockDark: "#6b5443",
  road: "#3b3540",
  pine: "#2f6b4f",
  pineDark: "#245a43",
  trunk: "#6b4a33",
  snow: "#f4f1ea",
  mountain: "#8e8aa3",
};

/** Flat strip lying on the ground between two points. */
function Strip({ from, to, width, color, y = 0.02 }: { from: [number, number]; to: [number, number]; width: number; color: string; y?: number }) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  return (
    <mesh receiveShadow position={[(from[0] + to[0]) / 2, y, (from[1] + to[1]) / 2]} rotation={[-Math.PI / 2, 0, -Math.atan2(dz, dx)]}>
      <planeGeometry args={[len, width]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

function Ground() {
  const cliff = useMemo(() => {
    const g = new THREE.ConeGeometry(ISLAND_RADIUS * 0.98, 34, 28, 6, true);
    g.rotateX(Math.PI);
    const pos = g.attributes.position;
    const rand = rng(7);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > 16.5) continue; // keep the rim matching the grass disc
      const n = 1 + (rand() - 0.5) * 0.18;
      pos.setX(i, pos.getX(i) * n);
      pos.setZ(i, pos.getZ(i) * n);
      pos.setY(i, y + (rand() - 0.5) * 2);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <RigidBody type="fixed" colliders={false} friction={0.8}>
      <CylinderCollider args={[1, ISLAND_RADIUS]} position={[0, -1, 0]} />
      <mesh receiveShadow position={[0, -1, 0]}>
        <cylinderGeometry args={[ISLAND_RADIUS, ISLAND_RADIUS * 0.98, 2, 64]} />
        <meshStandardMaterial color={PALETTE.grass} roughness={1} />
      </mesh>
      <mesh geometry={cliff} position={[0, -2 - 17, 0]}>
        <meshStandardMaterial color={PALETTE.rock} flatShading roughness={1} />
      </mesh>
    </RigidBody>
  );
}

/** Stacked terraces, like hillside fields. Solid: you bump into them. */
function Terrace({ position, radius, steps }: { position: [number, number]; radius: number; steps: number }) {
  return (
    <RigidBody type="fixed" colliders={false} position={[position[0], 0, position[1]]}>
      {Array.from({ length: steps }, (_, i) => {
        const r = radius * (1 - i / (steps + 0.6));
        const h = 1.4;
        return (
          <group key={i}>
            <CylinderCollider args={[h / 2, r]} position={[0, h / 2 + i * h, 0]} />
            <mesh castShadow receiveShadow position={[0, h / 2 + i * h, 0]}>
              <cylinderGeometry args={[r, r + 0.3, h, 12]} />
              <meshStandardMaterial color={i % 2 ? PALETTE.grass : PALETTE.grassDark} flatShading />
            </mesh>
          </group>
        );
      })}
    </RigidBody>
  );
}

const TREE_COUNT = 70;

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function Trees() {
  const trees = useMemo(() => {
    const rand = rng(42);
    const spots = ACTIVE_SPOTS.map((s) => [s.pos[0], s.pos[2]]);
    const arrivals = ACTIVE_SPOTS.map((s) => [s.arrive[0], s.arrive[2]]);
    const out: { x: number; z: number; s: number; r: number }[] = [];
    let guard = 0;
    while (out.length < TREE_COUNT && guard++ < 4000) {
      const a = rand() * Math.PI * 2;
      const d = 14 + Math.sqrt(rand()) * (ISLAND_RADIUS - 18);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 13)) continue;
      if (arrivals.some(([ax, az]) => Math.hypot(ax - x, az - z) < 15)) continue;
      if (spots.some(([sx, sz]) => distToSegment(x, z, 0, 0, sx, sz) < 5)) continue;
      if (Math.abs(x - SPAWN[0]) < 6 && z > 0 && z < 30) continue;
      if (x < -18 && x > -36 && Math.abs(z) < 30) continue; // experience road
      if (Math.hypot(x + 28, z - 47) < 9) continue; // campsite
      if (PICKUPS.some(([px, , pz]) => Math.hypot(px - x, pz - z) < 5)) continue;
      if (out.some((t) => Math.hypot(t.x - x, t.z - z) < 4.5)) continue;
      out.push({ x, z, s: 0.8 + rand() * 0.7, r: rand() * Math.PI });
    }
    return out;
  }, []);

  const groups = useMemo(() => {
    const urls = [MODELS.pineTall, MODELS.pine, MODELS.pineRound];
    return urls.map((url, k) => ({
      url,
      items: trees.filter((_, i) => i % urls.length === k).map((t) => ({ x: t.x, z: t.z, scale: 6 + t.s * 3.2, rot: t.r })),
    }));
  }, [trees]);

  return (
    <>
      {groups.map((g) => (
        <Instanced key={g.url} url={g.url} items={g.items} sway={0.035} />
      ))}
      <RigidBody type="fixed" colliders={false}>
        {trees.map((t, i) => (
          <CylinderCollider key={i} args={[1.5, 0.45]} position={[t.x, 1.5, t.z]} />
        ))}
      </RigidBody>
      {/* canopies stop the camera (not the car) */}
      <CameraBlockers shapes={trees.map((t) => ({ kind: "cylinder" as const, args: [(6 + t.s * 3.2) * 0.32, 1.2] as [number, number], position: [t.x, 3 + (6 + t.s * 3.2) * 0.32, t.z] as [number, number, number] }))} />
    </>
  );
}

/** Flowers, grass tufts and bushes. Purely decorative: no colliders. */
function Scatter() {
  const density = QUALITY[useGame((s) => s.tier)].scatter;
  const all = useMemo(() => {
    const rand = rng(99);
    const spots = ACTIVE_SPOTS.map((s) => [s.pos[0], s.pos[2]]);
    const pick = (n: number, min: number, max: number) => {
      const out: Placement[] = [];
      let guard = 0;
      while (out.length < n && guard++ < n * 40) {
        const a = rand() * Math.PI * 2;
        const d = 10 + Math.sqrt(rand()) * (ISLAND_RADIUS - 12);
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        if (spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 9)) continue;
        if (spots.some(([sx, sz]) => distToSegment(x, z, 0, 0, sx, sz) < 3)) continue;
        if (x < -19 && x > -29 && Math.abs(z) < 31) continue;
        if (Math.hypot(x + 28, z - 47) < 7) continue;
        out.push({ x, z, scale: min + rand() * (max - min), rot: rand() * Math.PI * 2 });
      }
      return out;
    };
    return [
      { url: MODELS.grass, items: pick(120, 0.5, 0.8), shadows: false, sway: 0.25 },
      { url: MODELS.flowerRed, items: pick(50, 0.5, 0.8), shadows: false, sway: 0.18 },
      { url: MODELS.flowerYellow, items: pick(50, 0.5, 0.8), shadows: false, sway: 0.18 },
      { url: MODELS.flowerPurple, items: pick(40, 0.5, 0.8), shadows: false, sway: 0.18 },
      { url: MODELS.bush, items: pick(30, 1, 1.6), shadows: true, sway: 0.06 },
      { url: MODELS.bushDetailed, items: pick(20, 1.2, 1.8), shadows: true, sway: 0.06 },
    ];
  }, []);
  // Lower tiers draw an evenly thinned subset (every k-th item), so the island still looks filled in.
  const sets = useMemo(
    () => all.map((s) => ({ ...s, items: density >= 1 ? s.items : s.items.filter((_, i) => (i * density) % 1 < density) })),
    [all, density],
  );
  return (
    <>
      {sets.map((s) => (
        <Instanced key={s.url} url={s.url} items={s.items} shadows={s.shadows} sway={s.sway} doubleSided />
      ))}
    </>
  );
}

/** A little campsite past the mailbox; the fire glows at night. */
function Camp() {
  const night = useGame((s) => s.night);
  const flame = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const glow = THREE.MathUtils.clamp((sky.night - 0.35) / 0.4, 0, 1);
    if (flame.current) flame.current.intensity = glow * (35 + Math.sin(clock.elapsedTime * 13) * 6 + Math.sin(clock.elapsedTime * 7.3) * 5);
  });
  const fire: [number, number, number] = [-27, 0, 47];
  return (
    <group>
      <Instanced url={MODELS.tent} items={[{ x: -32, z: 44, scale: 3.2, rot: 0.9 }]} />
      <Instanced url={MODELS.campfire} items={[{ x: fire[0], z: fire[2], scale: 0.9, rot: 0 }]} />
      <Instanced url={MODELS.logStack} items={[{ x: -24, z: 51, scale: 1.4, rot: 2.2 }]} />
      <Instanced url={MODELS.stump} items={[{ x: -24.5, z: 45, scale: 0.8, rot: 0 }, { x: -29.5, z: 49.5, scale: 0.7, rot: 1 }]} />
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[2.2, 1.6, 2.2]} position={[-32, 1.6, 44]} rotation={[0, 0.9, 0]} />
        <CylinderCollider args={[0.5, 1]} position={[fire[0], 0.5, fire[2]]} />
        <CuboidCollider args={[1.4, 0.8, 1]} position={[-24, 0.8, 51]} rotation={[0, 2.2, 0]} />
      </RigidBody>
      <mesh position={[fire[0], 0.55, fire[2]]}>
        <coneGeometry args={[0.35, 1, 6]} />
        <meshBasicMaterial color="#ffb347" toneMapped={false} transparent opacity={night ? 0.95 : 0.7} />
      </mesh>
      {/* always mounted (intensity follows dusk) so toggling night never recompiles materials */}
      <pointLight ref={flame} position={[fire[0], 1.6, fire[2]]} color="#ff9a3c" intensity={0} distance={18} />
    </group>
  );
}

function Mountains() {
  const peaks = useMemo(() => {
    const rand = rng(3);
    return Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2 + rand() * 0.2;
      const d = 170 + rand() * 70;
      const h = 45 + rand() * 75;
      return { x: Math.cos(a) * d, z: Math.sin(a) * d, h, r: h * (0.55 + rand() * 0.25), rot: rand() * Math.PI };
    });
  }, []);
  return (
    <group position={[0, -30, 0]}>
      {peaks.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]} rotation={[0, p.rot, 0]}>
          <mesh position={[0, p.h / 2, 0]}>
            <coneGeometry args={[p.r, p.h, 6]} />
            <meshStandardMaterial color={PALETTE.mountain} flatShading roughness={1} />
          </mesh>
          <mesh position={[0, p.h * 0.83, 0]}>
            <coneGeometry args={[p.r * 0.34, p.h * 0.34, 6]} />
            <meshStandardMaterial color={PALETTE.snow} flatShading roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Clouds() {
  const group = useRef<THREE.Group>(null);
  const clouds = useMemo(() => {
    const rand = rng(11);
    return Array.from({ length: 12 }, () => ({
      x: (rand() - 0.5) * 260,
      y: 22 + rand() * 18,
      z: (rand() - 0.5) * 260,
      s: 2 + rand() * 3,
      puffs: Array.from({ length: 4 }, (_, j) => [j * 1.4 - 2, rand() * 0.6, (rand() - 0.5) * 1.2, 1 + rand() * 0.6] as const),
    }));
  }, []);
  useFrame((_, dt) => {
    group.current?.children.forEach((c) => {
      c.position.x += dt * 1.2;
      if (c.position.x > 140) c.position.x = -140;
    });
  });
  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={c.s}>
          {c.puffs.map(([x, y, z, r], j) => (
            <mesh key={j} position={[x, y, z]}>
              <icosahedronGeometry args={[r, 0]} />
              <meshStandardMaterial color="#ffffff" flatShading transparent opacity={0.92} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Wind() {
  useFrame((_, dt) => {
    // reduced motion: plants hold still (the shader reads a frozen clock)
    if (!game.get().reduceMotion) windTime.value += dt;
  });
  return null;
}

export default function Island() {
  const paths = SPOT_IDS
    .filter((k) => k !== "about" && k !== "experience")
    .map((k) => SPOTS[k].pos);

  return (
    <group>
      <Wind />
      <Ground />
      {/* dirt paths from the stupa to each spot */}
      {paths.map((p, i) => (
        <Strip key={i} from={[0, 0]} to={[p[0], p[2]]} width={4.5} color={PALETTE.dirt} />
      ))}
      <Strip from={[0, 0]} to={[-24, 0]} width={4.5} color={PALETTE.dirt} />
      <Strip from={[0, 0]} to={[0, 26]} width={5} color={PALETTE.dirt} />
      {/* the experience road */}
      <Strip from={[-24, 30]} to={[-24, -30]} width={7} color={PALETTE.road} y={0.03} />
      {Array.from({ length: 12 }, (_, i) => (
        <Strip key={i} from={[-24, 27 - i * 5]} to={[-24, 25 - i * 5]} width={0.3} color="#f3e6cf" y={0.04} />
      ))}
      <Terrace position={[-44, -40]} radius={10} steps={4} />
      <Terrace position={[48, -40]} radius={9} steps={3} />
      <Terrace position={[-50, 22]} radius={8} steps={3} />
      <Terrace position={[54, 24]} radius={7} steps={3} />
      <Trees />
      <Mountains />
      <Clouds />
      {/* a low fence of rocks on the south rim, so the first drive doesn't end in the void */}
      <RigidBody type="fixed" colliders={false}>
        {Array.from({ length: 9 }, (_, i) => {
          const a = Math.PI / 2 + (i - 4) * 0.09;
          return <CuboidCollider key={i} args={[3, 1, 0.8]} position={[Math.cos(a) * (ISLAND_RADIUS - 2), 1, Math.sin(a) * (ISLAND_RADIUS - 2)]} rotation={[0, -a + Math.PI / 2, 0]} />;
        })}
      </RigidBody>
      <Instanced
        url={MODELS.rockTall}
        items={Array.from({ length: 9 }, (_, i) => {
          const a = Math.PI / 2 + (i - 4) * 0.09;
          return { x: Math.cos(a) * (ISLAND_RADIUS - 2), z: Math.sin(a) * (ISLAND_RADIUS - 2), scale: 1.8 + (i % 3) * 0.5, rot: i * 1.7 };
        })}
      />
      <Instanced
        url={MODELS.stoneTall}
        items={[
          { x: -40, z: -8, scale: 3.5, rot: 0.4 },
          { x: 44, z: 40, scale: 4, rot: 1.2 },
          { x: -8, z: -54, scale: 3, rot: 2 },
        ]}
      />
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[2, 1]} position={[-40, 2, -8]} />
        <CylinderCollider args={[2, 1]} position={[44, 2, 40]} />
        <CylinderCollider args={[2, 1]} position={[-8, 2, -54]} />
      </RigidBody>
      <Scatter />
      <Camp />
    </group>
  );
}
