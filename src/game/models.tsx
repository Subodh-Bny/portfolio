"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

export const MODELS = {
  car: "/models/car/hatchback-sports.glb",
  cone: "/models/car/cone.glb",
  player: "/models/char/character-male-a.glb",
  blaster: "/models/char/weapon-shooter.glb",
  pineTall: "/models/nature/tree_pineTallA_detailed.glb",
  pine: "/models/nature/tree_pineDefaultA.glb",
  pineRound: "/models/nature/tree_pineRoundC.glb",
  pineRoundE: "/models/nature/tree_pineRoundE.glb",
  rockTall: "/models/nature/rock_tallJ.glb",
  rockSmall: "/models/nature/rock_smallH.glb",
  stoneTall: "/models/nature/stone_tallB.glb",
  bush: "/models/nature/plant_bush.glb",
  bushDetailed: "/models/nature/plant_bushDetailed.glb",
  flowerRed: "/models/nature/flower_redA.glb",
  flowerYellow: "/models/nature/flower_yellowA.glb",
  flowerPurple: "/models/nature/flower_purpleA.glb",
  grass: "/models/nature/grass_leafs.glb",
  logStack: "/models/nature/log_stack.glb",
  campfire: "/models/nature/campfire_stones.glb",
  stump: "/models/nature/stump_old.glb",
  tent: "/models/nature/tent_detailedOpen.glb",
} as const;

/** Only needed once you get out of the car: fetched after "Start engine", not before. */
const DEFERRED: string[] = [MODELS.player, MODELS.blaster];
Object.values(MODELS)
  .filter((url) => !DEFERRED.includes(url))
  .forEach((url) => useGLTF.preload(url));

let deferredQueued = false;
/** Warm the on-foot models in the background (idle time) so getting out of the car is instant. */
export function preloadDeferred() {
  if (deferredQueued || typeof window === "undefined") return;
  deferredQueued = true;
  const go = () => DEFERRED.forEach((url) => useGLTF.preload(url));
  if ("requestIdleCallback" in window) window.requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 1500);
}

/** Box of a loaded scene in its own space. */
export function measure(object: THREE.Object3D) {
  object.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(object);
}

/**
 * A cloned model, scaled so its largest horizontal extent (or its height) matches `size`,
 * centred on x/z and resting on y = 0.
 */
export function useFittedModel(url: string, size: number, fit: "length" | "height" = "length") {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const root = scene.clone(true);
    const box = measure(root);
    const ext = box.getSize(new THREE.Vector3());
    const s = size / (fit === "height" ? ext.y : Math.max(ext.x, ext.z));
    const center = box.getCenter(new THREE.Vector3());
    const holder = new THREE.Group();
    root.position.set(-center.x * s, -box.min.y * s, -center.z * s);
    root.scale.setScalar(s);
    holder.add(root);
    holder.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.material = matte(mesh.material as THREE.Material);
      }
    });
    return holder;
  }, [scene, size, fit]);
}

/** Shared clock for the wind shader; ticked by <Wind />. */
export const windTime = { value: 0 };

/** Bend vertices sideways, more toward the top: trees and plants sway in the wind. */
function addSway(material: THREE.Material, amount: number, height: number) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTime;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uWindTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float windPhase = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17;
        #else
          float windPhase = 0.0;
        #endif
        float hn = clamp(transformed.y / ${height.toFixed(4)}, 0.0, 1.0);
        float bend = ${(amount * height).toFixed(5)} * hn * hn;
        transformed.x += sin(uWindTime * 1.7 + windPhase) * bend + sin(uWindTime * 4.3 + windPhase * 3.0) * bend * 0.25;
        transformed.z += cos(uWindTime * 1.3 + windPhase) * bend * 0.6;`,
      );
  };
  material.customProgramCacheKey = () => `sway-${amount}-${height.toFixed(3)}`;
}

/** Kenney's nature kit ships every material as fully metallic, which renders black without an env map. */
function matte(material: THREE.Material, doubleSided = false) {
  const m = material.clone();
  if (m instanceof THREE.MeshStandardMaterial) {
    m.metalness = 0;
    m.roughness = Math.max(m.roughness, 0.8);
  }
  if (doubleSided) m.side = THREE.DoubleSide;
  return m;
}

export type Placement = { x: number; z: number; y?: number; scale: number; rot: number };

/**
 * Draws one model many times with a single InstancedMesh per sub-mesh.
 * The model is normalised to unit height first, so `scale` is the height in metres.
 */
export function Instanced({
  url,
  items,
  shadows = true,
  doubleSided = false,
  sway = 0,
}: {
  url: string;
  items: Placement[];
  shadows?: boolean;
  /** Thin leaves/petals: light both faces so their backs don't render black. */
  doubleSided?: boolean;
  /** Wind sway as a fraction of the model's height at its top (e.g. 0.04 trees, 0.15 grass). */
  sway?: number;
}) {
  const { scene } = useGLTF(url);
  const parts = useMemo(() => {
    const box = measure(scene);
    const h = box.max.y - box.min.y || 1;
    const norm = new THREE.Matrix4().makeScale(1 / h, 1 / h, 1 / h).multiply(new THREE.Matrix4().makeTranslation(0, -box.min.y, 0));
    const out: { geometry: THREE.BufferGeometry; material: THREE.Material; local: THREE.Matrix4 }[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const material = matte(m.material as THREE.Material, doubleSided);
      if (sway > 0) addSway(material, sway, h);
      out.push({ geometry: m.geometry, material, local: norm.clone().multiply(m.matrixWorld) });
    });
    return out;
  }, [scene, doubleSided, sway]);

  return (
    <>
      {parts.map((p, i) => (
        <InstancedPart key={i} {...p} items={items} shadows={shadows} />
      ))}
    </>
  );
}

function InstancedPart({
  geometry,
  material,
  local,
  items,
  shadows,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  local: THREE.Matrix4;
  items: Placement[];
  shadows: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    items.forEach((it, i) => {
      q.setFromAxisAngle(up, it.rot);
      m.compose(new THREE.Vector3(it.x, it.y ?? 0, it.z), q, new THREE.Vector3(it.scale, it.scale, it.scale)).multiply(local);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, local]);
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} castShadow={shadows} receiveShadow={shadows} />;
}
