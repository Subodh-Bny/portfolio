"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import { game, useGame } from "./store";
import { QUALITY } from "./quality";
import { sky } from "./sky";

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

/** Halfway colours: the sky passes through a sunset (or sunrise) on the way. */
const DUSK = {
  top: new THREE.Color("#4a5a9a"),
  horizon: new THREE.Color("#ff9a5c"),
  sun: new THREE.Color("#ffb070"),
  sunI: 1.4,
  hemiSky: new THREE.Color("#f0b89a"),
  hemiGround: new THREE.Color("#5a4038"),
  hemiI: 0.9,
};


/** Seconds a sunset/sunrise takes. */
const DURATION = 4.5;

const tmp2 = new THREE.Color();
const sunDir = new THREE.Vector3();

/** Sky shader uniforms, mutated every frame (module scope: one sky). */
const SKY_UNIFORMS = {
  top: { value: DAY.top.clone() },
  horizon: { value: DAY.horizon.clone() },
  sunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3).normalize() },
  glowColor: { value: new THREE.Color("#ffb070") },
  glow: { value: 0 },
};

/** day → dusk → night by m (0..1), written into `out`. */
function blend3(out: THREE.Color, day: THREE.Color, dusk: THREE.Color, night: THREE.Color, m: number) {
  return m < 0.5 ? out.copy(day).lerp(dusk, m * 2) : out.copy(dusk).lerp(night, (m - 0.5) * 2);
}
const blendN = (day: number, dusk: number, night: number, m: number) =>
  m < 0.5 ? THREE.MathUtils.lerp(day, dusk, m * 2) : THREE.MathUtils.lerp(dusk, night, (m - 0.5) * 2);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Gradient sky dome + sun + fog, all blending between day and night. */
export default function Atmosphere() {
  /** Linear progress of the day/night cycle (eased when applied). Starts where the saved state is. */
  const progress = useRef(game.get().night ? 1 : 0);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const stars = useRef<THREE.Points>(null);
  const fog = useRef<THREE.Fog>(null);
  const q = QUALITY[useGame((s) => s.tier)];

  // Changing the size of an existing shadow map needs the old render target thrown away.
  useEffect(() => {
    const light = sun.current;
    if (!light) return;
    light.shadow.mapSize.set(q.shadowMap, q.shadowMap);
    light.shadow.map?.dispose();
    light.shadow.map = null;
  }, [q.shadowMap]);

  const shader = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: SKY_UNIFORMS,
        vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 glowColor; uniform float glow; varying vec3 vPos;
          void main(){
            float h = clamp(vPos.y * 1.6 + 0.08, 0.0, 1.0);
            vec3 col = mix(horizon, top, pow(h, 0.8));
            // warm halo around the low sun at dusk / dawn
            float d = max(dot(normalize(vPos), sunDir), 0.0);
            col += glowColor * glow * (pow(d, 24.0) * 1.2 + pow(d, 4.0) * 0.35);
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    [],
  );

  useFrame(({ camera }, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const { night, reduceMotion } = game.get();
    const target = night ? 1 : 0;
    const step = dt / (reduceMotion ? 1 : DURATION);
    progress.current = target > progress.current ? Math.min(target, progress.current + step) : Math.max(target, progress.current - step);
    const m = smooth(progress.current);
    sky.night = m;
    const u = SKY_UNIFORMS;

    blend3(u.top.value, DAY.top, DUSK.top, NIGHT.top, m);
    blend3(u.horizon.value, DAY.horizon, DUSK.horizon, NIGHT.horizon, m);
    fog.current?.color.copy(u.horizon.value);

    // The sun sinks to the horizon at dusk; the light then comes back as a high, cool moon.
    const dusk = 1 - Math.abs(m - 0.5) * 2; // 0 at day/night, 1 at dusk
    const elevation = m < 0.5 ? THREE.MathUtils.lerp(70, 7, smooth(m * 2)) : THREE.MathUtils.lerp(7, 60, smooth((m - 0.5) * 2));
    const swing = m < 0.5 ? THREE.MathUtils.lerp(40, 90, m * 2) : THREE.MathUtils.lerp(-60, -40, (m - 0.5) * 2);
    sunDir.set(swing, elevation, m < 0.5 ? 25 : -30).normalize();
    u.sunDir.value.copy(sunDir);
    u.glow.value = smooth(dusk);

    if (sun.current) {
      blend3(sun.current.color, DAY.sun, DUSK.sun, NIGHT.sun, m);
      // dim right at the horizon so the hand-over from sun to moon isn't visible
      sun.current.intensity = blendN(DAY.sunI, DUSK.sunI, NIGHT.sunI, m) * (0.35 + 0.65 * Math.min(1, elevation / 20));
      // follow the camera so shadows stay crisp near the player
      sun.current.position.set(camera.position.x + sunDir.x * 80, sunDir.y * 80, camera.position.z + sunDir.z * 80);
      sun.current.target.position.set(camera.position.x, 0, camera.position.z - 10);
      sun.current.target.updateMatrixWorld();
    }
    if (hemi.current) {
      blend3(hemi.current.color, DAY.hemiSky, DUSK.hemiSky, NIGHT.hemiSky, m);
      blend3(tmp2, DAY.hemiGround, DUSK.hemiGround, NIGHT.hemiGround, m);
      hemi.current.groundColor.copy(tmp2);
      hemi.current.intensity = blendN(DAY.hemiI, DUSK.hemiI, NIGHT.hemiI, m);
    }
    if (stars.current) {
      const mat = stars.current.material as THREE.PointsMaterial;
      mat.opacity = Math.max(0, (m - 0.45) / 0.55);
      stars.current.visible = m > 0.46;
    }
  });

  return (
    <>
      <fog ref={fog} attach="fog" args={["#f6dcb8", 90, 300]} />
      <mesh material={shader} scale={500}>
        <sphereGeometry args={[1, 32, 16]} />
      </mesh>
      <Stars key={q.stars} ref={stars} radius={260} depth={60} count={q.stars} factor={6} fade speed={0.6} />
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={sun}
        castShadow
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
