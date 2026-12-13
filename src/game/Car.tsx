"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody, useRapier, type RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { input } from "./input";
import { actions, game, useGame } from "./store";
import { SPAWN } from "./layout";
import { carLook, carState, playerState } from "./refs";
import { MODELS, useFittedModel } from "./models";
import { addShake, camLook, easeFov, followCamera, viewFit } from "./camera";
import { setEngine, setSkid, sfx } from "./audio";
import { addSkid } from "./Skids";
import { boost } from "./BoostPad";
import { emit } from "./Particles";
import { sky } from "./sky";
import gsap from "gsap";

const MAX_SPEED = 20;
const MAX_REVERSE = 8;
const ACCEL = 20;
const BRAKE = 42;
const COAST = 7;
const TURN = 2.3;
/** Sideways grip (1/s): how fast sliding dies out. Normal driving vs handbrake drift. */
const GRIP = 12;
const DRIFT_GRIP = 1.6;
const HANDBRAKE_DRAG = 7;
const BOOST_SPEED = 32;
const BOOST_TIME = 1.3;
const WHEEL_R = 0.36;
const LENGTH = 3.4;
/** Kenney cars face +z; ours drive toward -z. */
const MODEL_YAW = Math.PI;

const euler = new THREE.Euler(0, 0, 0, "YXZ");
const quat = new THREE.Quaternion();
const camTarget = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
const focus = new THREE.Vector3();
const flyStart = new THREE.Vector3();
const flyMid = new THREE.Vector3();
const flyLookStart = new THREE.Vector3(0, 2, 0);
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

const approach = (v: number, target: number, step: number) =>
  v < target ? Math.min(v + step, target) : Math.max(v - step, target);

function useCarModel() {
  const model = useFittedModel(MODELS.car, LENGTH);
  return useMemo(() => {
    const get = (n: string) => model.getObjectByName(n) ?? null;
    const wheels = ["wheel-front-left", "wheel-front-right", "wheel-back-left", "wheel-back-right"].map(get);
    wheels.forEach((w) => w && (w.rotation.order = "YXZ"));
    return { model, wheels };
  }, [model]);
}

export default function Car() {
  const body = useRef<RapierRigidBody>(null);
  const { model, wheels } = useCarModel();
  const speed = useRef(0);
  const steerVis = useRef(0);
  const resetSeen = useRef(0);
  const teleportSeen = useRef(0);
  const swapSeen = useRef(0);
  const tilt = useRef<THREE.Group>(null);
  const headlight = useRef<THREE.SpotLight>(null);
  const beamTarget = useRef<THREE.Object3D>(null);

  // The spotlight's target must live in the scene graph (as a child of the car) or it stays
  // at the world origin — which is why the beam used to point at the stupa.
  useEffect(() => {
    if (headlight.current && beamTarget.current) headlight.current.target = beamTarget.current;
  }, []);
  const accel = useRef(0);
  const skidLast = useRef<([number, number] | null)[]>([null, null]);
  const dustTimer = useRef(0);
  const fly = useRef<{ t: number; active: boolean; phase: string }>({ t: 1, active: false, phase: "intro" });
  const night = useGame((s) => s.night);
  const physics = useRapier();

  const place = (pos: [number, number, number], yaw: number) => {
    const b = body.current;
    if (!b) return;
    quat.setFromEuler(euler.set(0, yaw, 0));
    b.setTranslation({ x: pos[0], y: pos[1] + 0.5, z: pos[2] }, true);
    b.setRotation(quat, true);
    b.setLinvel({ x: 0, y: 0, z: 0 }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    speed.current = 0;
  };

  useFrame((state, rawDt) => {
    const b = body.current;
    if (!b) return;
    const dt = Math.min(rawDt, 1 / 30);
    const { phase, panel, teleport, mode } = game.get();
    const cam = state.camera;
    const driving = mode === "car";

    // ----- Get in / out -----
    if (input.swap !== swapSeen.current) {
      swapSeen.current = input.swap;
      if (driving) {
        if (Math.abs(speed.current) < 6) {
          // where the walker will appear (left of the car) — valid even before its model has loaded
          playerState.pos.set(carState.pos.x - Math.cos(carState.yaw) * 2.6, carState.pos.y, carState.pos.z + Math.sin(carState.yaw) * 2.6);
          actions.setMode("foot");
          sfx.door();
        }
      } else {
        // Far from the car (e.g. the Drive button after a long walk): bring it to the walker first.
        if (playerState.pos.distanceTo(carState.pos) >= 5) {
          const yaw = playerState.yaw;
          place([playerState.pos.x + Math.cos(yaw) * 2.6, Math.max(playerState.pos.y, 0) + 0.5, playerState.pos.z - Math.sin(yaw) * 2.6], yaw);
          emit({ x: playerState.pos.x, y: 0.4, z: playerState.pos.z, count: 14, color: "#e6d8b8", speed: 3, up: 1.5, size: 0.16, grow: 2.2 });
        }
        actions.setMode("car");
        sfx.door();
      }
    }

    if (driving && input.reset !== resetSeen.current) {
      resetSeen.current = input.reset;
      place(SPAWN, 0);
    }
    if (driving && teleport && teleport.n !== teleportSeen.current) {
      teleportSeen.current = teleport.n;
      const { to, yaw: tyaw } = teleport;
      place(to, tyaw);
      const fx0 = -Math.sin(tyaw);
      const fz0 = -Math.cos(tyaw);
      cam.position.set(to[0] - fx0 * 10, to[1] + 5, to[2] - fz0 * 10);
      camLook.set(to[0] + fx0 * 4, to[1] + 1, to[2] + fz0 * 4);
    }

    const p = b.translation();
    if (p.y < -20) place(SPAWN, 0);

    // Cinematic swoop from the overview down behind the car when the game starts.
    if (phase === "playing" && fly.current.phase === "intro" && game.get().reduceMotion) {
      // reduced motion: no swoop, cut straight to the chase camera
      fly.current.phase = "playing";
      cam.position.set(p.x, p.y + 5, p.z + 10);
      camLook.set(p.x, p.y + 1, p.z - 4);
    }
    if (phase === "playing" && fly.current.phase === "intro") {
      fly.current.phase = "playing";
      fly.current.active = true;
      fly.current.t = 0;
      flyStart.copy(cam.position);
      flyLookStart.copy(camLook);
      gsap.to(fly.current, { t: 1, duration: 2.6, ease: "power2.inOut", onComplete: () => void (fly.current.active = false) });
    }

    const r = b.rotation();
    euler.setFromQuaternion(quat.set(r.x, r.y, r.z, r.w));
    const yaw = euler.y;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    carState.pos.set(p.x, p.y, p.z);
    carState.yaw = yaw;

    // ----- Driving -----
    const touring = game.get().tour !== null;
    const control = driving && phase === "playing" && !panel && !touring;
    // keyboard, or the analog touch stick (push up to drive, sideways to steer)
    const ay = control ? input.axisY : 0;
    const ax = control ? input.axisX : 0;
    const fwd = control && (input.forward || ay > 0.2);
    const back = control && (input.back || ay < -0.35);
    const throttle = input.forward ? 1 : Math.min(1, Math.max(0.35, ay * 1.25));
    const keySteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const steer = control ? keySteer || THREE.MathUtils.clamp(-ax * 1.15, -1, 1) : 0;

    // Boost pad: a burst of speed for a moment.
    const now = state.clock.elapsedTime;
    if (boost.pending) {
      boost.pending = false;
      if (driving) {
        boost.at = now;
        addShake(0.25);
        sfx.boost();
        emit({ x: p.x, y: 0.4, z: p.z, count: 16, color: "#e8b04a", speed: 4, up: 1.5, size: 0.14, grow: 0.5, gravity: 0.6, life: 0.7 });
      }
    }
    const boosting = now - boost.at < BOOST_TIME;
    // Space is a handbrake: the rear lets go and the car swings round (hold steering to drift).
    const handbrake = control && input.brake;

    let s = speed.current;
    if (handbrake) s = approach(s, 0, HANDBRAKE_DRAG * dt);
    else if (boosting) s = approach(s, BOOST_SPEED, ACCEL * 2 * dt);
    else if (fwd) s = s < 0 ? approach(s, 0, BRAKE * dt) : s > MAX_SPEED ? approach(s, MAX_SPEED * throttle, COAST * 1.5 * dt) : approach(s, MAX_SPEED * throttle, ACCEL * dt);
    else if (back) s = s > 0 ? approach(s, 0, BRAKE * dt) : approach(s, -MAX_REVERSE, ACCEL * 0.7 * dt);
    else s = approach(s, 0, (driving ? COAST : BRAKE) * dt);

    const v = b.linvel();
    const forwardVel = v.x * fx + v.z * fz;
    if (Math.abs(forwardVel) < Math.abs(s) - 3) s = THREE.MathUtils.lerp(s, forwardVel, 0.25);
    accel.current = THREE.MathUtils.lerp(accel.current, (s - speed.current) / dt, 1 - Math.exp(-6 * dt));
    speed.current = s;
    carState.speed = s;

    const turnGrip = Math.min(Math.abs(s) / 6, 1) * Math.sign(s || 1);
    // drifting turns harder; at speed, steering softens a little so it doesn't feel twitchy
    const turnRate = TURN * (handbrake ? 1.5 : 1) * (1 - Math.min(Math.abs(s) / 40, 0.25));
    b.setAngvel({ x: 0, y: steer * turnRate * turnGrip, z: 0 }, true);
    const rx = -fz;
    const rz = fx;
    // time-based sideways grip (it used to be per frame, so 120 Hz screens gripped harder)
    const keep = Math.exp(-(handbrake ? DRIFT_GRIP : GRIP) * dt);
    const lateral = (v.x * rx + v.z * rz) * keep;
    b.setLinvel({ x: fx * s + rx * lateral, y: v.y, z: fz * s + rz * lateral }, true);

    // ----- Skid marks + tyre squeal while sliding or handbraking -----
    const skidding = p.y < 1.2 && Math.abs(s) > 3 && (Math.abs(lateral) > 1.6 || (handbrake && Math.abs(s) > 6));
    setSkid(skidding ? Math.min(1, Math.abs(lateral) / 6 + (handbrake ? 0.3 : 0)) : 0);
    for (let w = 0; w < 2; w++) {
      const side = w ? 0.78 : -0.78;
      const wx = p.x - fx * 1.25 + rx * side;
      const wz = p.z - fz * 1.25 + rz * side;
      const last = skidLast.current[w];
      if (skidding && last) {
        if (Math.hypot(wx - last[0], wz - last[1]) > 0.3) {
          addSkid(last[0], last[1], wx, wz);
          skidLast.current[w] = [wx, wz];
        }
      } else skidLast.current[w] = skidding ? [wx, wz] : null;
    }

    setEngine(s, driving && phase === "playing");
    // headlights come on as the light fades
    if (headlight.current) headlight.current.intensity = THREE.MathUtils.clamp((sky.night - 0.3) / 0.3, 0, 1) * 80;

    // ----- Body lean: roll into turns, pitch on throttle / brake -----
    if (tilt.current) {
      const k = 1 - Math.exp(-8 * dt);
      const roll = -steer * Math.min(Math.abs(s) / MAX_SPEED, 1) * 0.09 * Math.sign(s || 1) + lateral * 0.012;
      const pitch = THREE.MathUtils.clamp(-accel.current * 0.004, -0.07, 0.07);
      tilt.current.rotation.z = THREE.MathUtils.lerp(tilt.current.rotation.z, roll, k);
      tilt.current.rotation.x = THREE.MathUtils.lerp(tilt.current.rotation.x, pitch, k);
      tilt.current.position.y = Math.sin(state.clock.elapsedTime * 18) * 0.012 * Math.min(Math.abs(s) / 8, 1);
    }

    // ----- Dust from the rear wheels when fast or sliding -----
    dustTimer.current -= dt;
    const sliding = Math.abs(lateral) > 2.2;
    if ((Math.abs(s) > 7 || sliding) && p.y < 1.2 && dustTimer.current <= 0) {
      dustTimer.current = sliding ? 0.025 : 0.06;
      for (const side of [-0.8, 0.8]) {
        emit({
          x: p.x - fx * 1.5 + rx * side,
          y: 0.2,
          z: p.z - fz * 1.5 + rz * side,
          color: "#e6d8b8",
          speed: 0.8,
          up: 0.8,
          size: sliding ? 0.14 : 0.09,
          life: 0.9,
          grow: 2.4,
        });
      }
    }

    // ----- Wheels (model faces +z, so forward spin is positive x) -----
    steerVis.current = THREE.MathUtils.lerp(steerVis.current, steer * 0.45, 1 - Math.exp(-10 * dt));
    wheels.forEach((w, i) => {
      if (!w) return;
      w.rotation.x += (s * dt) / WHEEL_R;
      if (i < 2) w.rotation.y = steerVis.current;
    });

    // ----- Camera (only while driving) -----
    if (touring) {
      // the guided tour (TourCamera) owns the camera
    } else if (fly.current.active) {
      // swoop: bezier from the overview through a high point to the chase position
      const t = fly.current.t;
      const backDist = 10;
      tmpB.set(p.x - fx * backDist, p.y + 5, p.z - fz * backDist);
      flyMid.copy(flyStart).lerp(tmpB, 0.5);
      flyMid.y += 18;
      tmpA.copy(flyStart).lerp(flyMid, t);
      flyMid.lerp(tmpB, t);
      cam.position.copy(tmpA.lerp(flyMid, t));
      camLook.copy(flyLookStart).lerp(tmpB.set(p.x + fx * 4, p.y + 1, p.z + fz * 4), t * t * (3 - 2 * t));
      cam.lookAt(camLook);
    } else if (phase === "intro") {
      const t = state.clock.elapsedTime * 0.06;
      cam.position.lerp(camTarget.set(Math.sin(t) * 78, 38, Math.cos(t) * 78), 1 - Math.exp(-1.2 * dt));
      camLook.lerp(lookTarget.set(0, 2, 0), 1 - Math.exp(-1.2 * dt));
      cam.lookAt(camLook);
    } else if (driving) {
      // mouse look-around: orbit offset that drifts back behind the car once you stop moving the mouse
      carLook.idle += dt;
      // after ~1.2 s without mouse/touch look, ease back behind the car — ramping in so it never snaps
      const ramp = THREE.MathUtils.clamp((carLook.idle - 1.2) / 0.8, 0, 1) * (Math.abs(s) > 2 ? 1 : 0.35);
      if (ramp > 0) {
        const k = 1 - Math.exp(-2.4 * ramp * ramp * dt);
        carLook.yaw = THREE.MathUtils.lerp(carLook.yaw, 0, k);
        carLook.pitch = THREE.MathUtils.lerp(carLook.pitch, 0, k);
      }
      const a = yaw + carLook.yaw;
      const ax = -Math.sin(a);
      const az = -Math.cos(a);
      const fit = viewFit(cam);
      const backDist = (10 + Math.abs(s) * 0.15) * fit.dist;
      camTarget.set(p.x - ax * backDist, p.y + (5 + Math.abs(s) * 0.05) * fit.dist + carLook.pitch * 8, p.z - az * backDist);
      lookTarget.set(p.x + ax * 4, p.y + 1, p.z + az * 4);
      focus.set(p.x, p.y + 1.6, p.z);
      followCamera(cam, focus, camTarget, lookTarget, physics, dt, 4);
      easeFov(cam, fit.fov + (game.get().reduceMotion ? 0 : Math.min(Math.abs(s) / MAX_SPEED, 1) * 9 + (boosting ? 7 : 0)), dt);
    }
  });

  return (
    <RigidBody
      ref={body}
      name="car"
      position={[SPAWN[0], SPAWN[1] + 0.5, SPAWN[2]]}
      enabledRotations={[false, true, false]}
      colliders={false}
      linearDamping={0.2}
      angularDamping={4}
      ccd
      canSleep={false}
      onCollisionEnter={(e) => {
        const hard = Math.abs(speed.current);
        if (hard < 6) return;
        const fixed = e.other.rigidBody?.isFixed();
        const strength = (hard / MAX_SPEED) * (fixed ? 1 : 0.4);
        addShake(strength * 0.9);
        sfx.thud(strength);
        emit({ x: carState.pos.x, y: 0.6, z: carState.pos.z, count: 10, color: "#e6d8b8", speed: 3, up: 2, size: 0.14, grow: 2 });
      }}
    >
      <CuboidCollider args={[0.95, 0.55, 1.65]} position={[0, 0.65, 0]} friction={0.1} mass={6} />
      <group ref={tilt}>
      <primitive object={model} rotation={[0, MODEL_YAW, 0]} />
      {night && (
        <>
          {[-0.55, 0.55].map((x) => (
            <mesh key={x} position={[x, 0.7, -1.68]}>
              <boxGeometry args={[0.3, 0.14, 0.04]} />
              <meshBasicMaterial color="#fff3cf" toneMapped={false} />
            </mesh>
          ))}
          {[-0.6, 0.6].map((x) => (
            <mesh key={x} position={[x, 0.8, 1.7]}>
              <boxGeometry args={[0.28, 0.12, 0.04]} />
              <meshBasicMaterial color="#ff3b2a" toneMapped={false} />
            </mesh>
          ))}
        </>
      )}
      {/* always mounted (intensity 0 by day) so the target stays wired and shaders don't recompile */}
      <spotLight
        ref={headlight}
        position={[0, 0.9, -1.8]}
        angle={0.5}
        penumbra={0.55}
        intensity={0}
        distance={34}
        decay={1.4}
        color="#ffe2a8"
      />
      <object3D ref={beamTarget} position={[0, -0.4, -14]} />
      </group>
    </RigidBody>
  );
}
