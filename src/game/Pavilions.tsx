"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text, useTexture } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import Zone from "./Zone";
import CameraBlockers from "./CameraBlocker";
import { SPOTS } from "./layout";
import { projects, type Project } from "@/content/site";
import { game, useGame, type ZoneId } from "./store";

const WOOD = "#6b4a33";
const STONE = "#b9ab97";
const SLIDE_SECONDS = 5;
const FADE = 0.7;

/** Text cards for the pavilion screens (highlights / tech), drawn on a canvas once and cached. */
const cards = new Map<string, THREE.CanvasTexture>();

function drawCard(tex: THREE.CanvasTexture, project: Project, kind: "highlights" | "tech") {
  const c = tex.image as HTMLCanvasElement;
  const g = c.getContext("2d")!;
  const W = c.width;
  const H = c.height;
  const css = getComputedStyle(document.body);
  const display = css.getPropertyValue("--font-unbounded").trim() || "sans-serif";
  const mono = css.getPropertyValue("--font-jetbrains").trim() || "monospace";
  const body = css.getPropertyValue("--font-body").trim() || "sans-serif";
  g.fillStyle = "#f3e6cf";
  g.fillRect(0, 0, W, H);
  g.fillStyle = project.color;
  g.fillRect(0, 0, W, 14);
  g.fillStyle = "#c8412b";
  g.font = `500 26px ${mono}`;
  g.fillText(kind === "tech" ? "BUILT WITH" : "HIGHLIGHTS", 56, 78);
  g.fillStyle = "#1d1b22";
  g.font = `700 54px ${display}`;
  g.fillText(project.name, 56, 150);
  if (kind === "highlights") {
    g.font = `500 32px ${body}`;
    project.highlights.slice(0, 4).forEach((h, i) => {
      g.fillStyle = "#c8412b";
      g.fillText("—", 56, 232 + i * 62);
      g.fillStyle = "#1d1b22";
      g.fillText(h, 112, 232 + i * 62, W - 168);
    });
  } else {
    g.font = `500 30px ${mono}`;
    let x = 56;
    let y = 230;
    for (const t of project.tech) {
      const label = t.toUpperCase();
      const w = g.measureText(label).width + 48;
      if (x + w > W - 56) {
        x = 56;
        y += 78;
      }
      g.strokeStyle = "#1d1b22";
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(x, y - 42, w, 60, 30);
      g.stroke();
      g.fillStyle = "#1d1b22";
      g.fillText(label, x + 24, y - 2);
      x += w + 16;
    }
  }
  tex.needsUpdate = true;
}

function getCard(project: Project, kind: "highlights" | "tech", aspect: number) {
  const key = `${project.slug}:${kind}`;
  let tex = cards.get(key);
  if (!tex) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = Math.round(1024 / aspect);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    cards.set(key, tex);
    const t = tex;
    drawCard(t, project, kind);
    document.fonts?.ready.then(() => drawCard(t, project, kind)); // redraw once the web fonts are in
  }
  return tex;
}

/** The billboard screen: crossfades between screenshot(s), a highlights card and a tech card. */
function Screen({ project, width, height, night, offset }: { project: Project; width: number; height: number; night: boolean; offset: number }) {
  const shots = useTexture([project.image, ...(project.images ?? [])], (ts) => {
    (Array.isArray(ts) ? ts : [ts]).forEach((t) => (t.colorSpace = THREE.SRGBColorSpace));
  });
  const slides = useMemo(
    () => [...shots, getCard(project, "highlights", width / height), getCard(project, "tech", width / height)],
    [shots, project, width, height],
  );
  const front = useRef<THREE.MeshBasicMaterial>(null);
  const back = useRef<THREE.MeshBasicMaterial>(null);
  const index = useRef(0);
  const clock = useRef(offset); // pavilions don't all flip at once

  useFrame((_, dt) => {
    const f = front.current;
    const b = back.current;
    if (!f || !b) return;
    clock.current += Math.min(dt, 0.1);
    if (clock.current >= SLIDE_SECONDS) {
      clock.current -= SLIDE_SECONDS;
      index.current = (index.current + 1) % slides.length;
    }
    const cur = slides[index.current];
    const prev = slides[(index.current - 1 + slides.length) % slides.length];
    const fade = game.get().reduceMotion ? 1 : Math.min(1, clock.current / FADE);
    if (b.map !== prev) b.map = prev;
    if (f.map !== cur) f.map = cur;
    f.opacity = fade;
  });

  const tint = night ? "#cfcfcf" : "#ffffff";
  return (
    <group>
      <mesh position={[0, 0, -0.06]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial ref={back} map={slides[0]} toneMapped={false} color={tint} />
      </mesh>
      <mesh position={[0, 0, -0.05]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial ref={front} map={slides[0]} toneMapped={false} color={tint} transparent />
      </mesh>
    </group>
  );
}

/** Tech badges circling the roof, always turned to the camera. */
function TechOrbit({ tech, color }: { tech: string[]; color: string }) {
  const ring = useRef<THREE.Group>(null);
  const items = tech.slice(0, 6);
  useFrame((_, dt) => {
    if (ring.current && !game.get().reduceMotion) ring.current.rotation.y += dt * 0.25;
  });
  return (
    <group ref={ring} position={[0, 6.6, 0]}>
      {items.map((t, i) => {
        const a = (i / items.length) * Math.PI * 2;
        return (
          <Billboard key={t} position={[Math.cos(a) * 5.6, Math.sin(i * 1.9) * 0.35, Math.sin(a) * 5.6]}>
            <mesh position={[0, 0, -0.01]}>
              <planeGeometry args={[t.length * 0.22 + 0.6, 0.62]} />
              <meshBasicMaterial color="#1d1b22" transparent opacity={0.82} />
            </mesh>
            <mesh position={[-(t.length * 0.22 + 0.6) / 2 + 0.2, 0, 0]}>
              <circleGeometry args={[0.08, 12]} />
              <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
            <Text font="/fonts/mono-500.woff" fontSize={0.3} color="#f3e6cf" anchorX="center" anchorY="middle" position={[0.1, 0, 0]} letterSpacing={0.06}>
              {t.toUpperCase()}
            </Text>
          </Billboard>
        );
      })}
    </group>
  );
}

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
          <group position={[0, 1.2 + screenH / 2 + 0.6, 0]}>
            <Screen project={project} width={screenW} height={screenH} night={night} offset={(projects.indexOf(project) * 1.7) % SLIDE_SECONDS} />
          </group>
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
      <CameraBlockers
        shapes={[
          { kind: "box", args: [4.5, 0.9, 4.5], position: [0, 5.6, 0] },
          { kind: "box", args: [2.4, 1.2, 2.4], position: [0, 7.2, 0] },
          ...[[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]].map(([x, z]) => ({ kind: "box" as const, args: [0.25, 2, 0.25] as [number, number, number], position: [x, 2.8, z] as [number, number, number] })),
        ]}
      />
      <TechOrbit tech={project.tech} color={project.color} />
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
