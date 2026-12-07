"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import { game } from "./store";

const DAY = {
  top: new THREE.Color("#7fb0d6"),
  horizon: new THREE.Color("#f6dcb8"),
  sun: new THREE.Color("#fff1d6"),
  sunI: 2.6,
  hemiSky: new THREE.Color("#cfe4ff"),
  hemiGround: new THREE.Color("#7a6248"),
  hemiI: 1.1,
};
const NIGHT = {
  top: new THREE.Color("#0a1030"),
  horizon: new THREE.Color("#3a2f66"),
  sun: new THREE.Color("#8fa4ff"),
  sunI: 0.9,
  hemiSky: new THREE.Color("#5a6cc0"),
  hemiGround: new THREE.Color("#2a2030"),
  hemiI: 0.8,
};

const tmp = new THREE.Color();

/** Gradient sky dome + sun + fog, all blending between day and night. */
export default function Atmosphere() {
  const mix = useRef(0);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const stars = useRef<THREE.Points>(null);
  const fog = useRef<THREE.Fog>(null);

  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: DAY.top.clone() }, horizon: { value: DAY.horizon.clone() } },
        vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying vec3 vPos;
          void main(){ float h = clamp(vPos.y * 1.6 + 0.08, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.8)), 1.0); }`,
      }),
    [],
  );

  useFrame(({ camera }, dt) => {
    const target = game.get().night ? 1 : 0;
    mix.current = THREE.MathUtils.lerp(mix.current, target, 1 - Math.exp(-2.5 * dt));
    const m = mix.current;

    sky.uniforms.top.value.copy(DAY.top).lerp(NIGHT.top, m);
    sky.uniforms.horizon.value.copy(DAY.horizon).lerp(NIGHT.horizon, m);
    fog.current?.color.copy(sky.uniforms.horizon.value);

    if (sun.current) {
      sun.current.color.copy(tmp.copy(DAY.sun).lerp(NIGHT.sun, m));
      sun.current.intensity = THREE.MathUtils.lerp(DAY.sunI, NIGHT.sunI, m);
      // follow the camera so shadows stay crisp near the player
      sun.current.position.set(camera.position.x + 40, 70, camera.position.z + 25);
      sun.current.target.position.set(camera.position.x, 0, camera.position.z - 10);
      sun.current.target.updateMatrixWorld();
    }
    if (hemi.current) {
      hemi.current.color.copy(tmp.copy(DAY.hemiSky).lerp(NIGHT.hemiSky, m));
      hemi.current.groundColor.copy(tmp.copy(DAY.hemiGround).lerp(NIGHT.hemiGround, m));
      hemi.current.intensity = THREE.MathUtils.lerp(DAY.hemiI, NIGHT.hemiI, m);
    }
    if (stars.current) {
      const mat = stars.current.material as THREE.PointsMaterial;
      mat.opacity = m;
      stars.current.visible = m > 0.02;
    }
  });

  return (
    <>
      <fog ref={fog} attach="fog" args={["#f6dcb8", 90, 300]} />
      <mesh material={sky} scale={500}>
        <sphereGeometry args={[1, 32, 16]} />
      </mesh>
      <Stars ref={stars} radius={260} depth={60} count={2500} factor={6} fade speed={0.6} />
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-far={200}
        shadow-bias={-0.0005}
      />
    </>
  );
}
