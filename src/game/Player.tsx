"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { CapsuleCollider, RigidBody, useRapier, type RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { input } from "./input";
import { game } from "./store";
import { carState, look, playerState } from "./refs";
import { surfaceAt } from "./layout";
import { MODELS, measure, useFittedModel } from "./models";
import { addShake, easeFov, followCamera, viewFit } from "./camera";
import { emit } from "./Particles";
import { sfx } from "./audio";
import { fire } from "./Projectiles";

const HEIGHT = 1.7;
const WALK = 5;
const SPRINT = 9.5;
const JUMP = 8.5;
const TURN_RATE = 2.6; // rad/s when turning with keys (no pointer lock)
const ROLL_TIME = 0.5;
const ROLL_SPEED = 12;
const ROLL_COOLDOWN = 0.8;

const camTarget = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
const focus = new THREE.Vector3();
const aimDir = new THREE.Vector3();
const muzzle = new THREE.Vector3();

type Anim = "idle" | "walk" | "sprint" | "jump" | "fall" | "holding-right" | "holding-right-shoot";

function useCharacter() {
  const gltf = useGLTF(MODELS.player);
  const blaster = useFittedModel(MODELS.blaster, 0.55);
  const model = useMemo(() => {
    const root = cloneSkinned(gltf.scene);
    const box = measure(root);
    const s = HEIGHT / (box.max.y - box.min.y);
    root.scale.setScalar(s);
    root.position.y = -box.min.y * s;
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    return root;
  }, [gltf.scene]);

  // Put the blaster in the right hand.
  useEffect(() => {
    const arm = model.getObjectByName("arm-right");
    if (!arm) return;
    // Bone space is the model's own (unscaled) units; the arm extends along -x.
    const holder = new THREE.Group();
    holder.scale.setScalar(1 / model.scale.x);
    holder.position.set(-0.1, -0.015, 0.035);
    holder.add(blaster);
    arm.add(holder);
    return () => {
      arm.remove(holder);
    };
  }, [model, blaster]);

  return { model, clips: gltf.animations };
}

export default function Player() {
  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<THREE.Group>(null);
  const { model, clips } = useCharacter();
  const { actions: anims, mixer } = useAnimations(clips, visual);
  const current = useRef<Anim | null>(null);
  const shootUntil = useRef(0);
  const jumpSeen = useRef(input.jump);
  const fireSeen = useRef(input.fire);
  const resetSeen = useRef(input.reset);
  const teleportSeen = useRef(game.get().teleport?.n ?? 0);
  const facing = useRef(carState.yaw);
  const body2 = useRef<THREE.Group>(null);
  const stepTimer = useRef(0);
  const wasGrounded = useRef(true);
  const fallSpeed = useRef(0);
  const squash = useRef({ v: 1, vel: 0 });
  const lean = useRef(0);
  const rollSeen = useRef(input.roll);
  const roll = useRef({ at: -99, x: 0, z: 0 });
  const turning = useRef(false);
  const physics = useRapier();

  // Spawn beside the car (on its left), facing the same way.
  const [start] = useState(() => {
    const yaw = carState.yaw;
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    return [carState.pos.x - rx * 2.6, carState.pos.y + 0.4, carState.pos.z - rz * 2.6] as [number, number, number];
  });

  useEffect(() => {
    resetLook(carState.yaw);
    switchAnim(anims, current, "idle", 0);
    return () => {
      mixer.stopAllAction();
    };
  }, [anims, mixer]);

  const place = (x: number, y: number, z: number) => {
    const b = body.current;
    if (!b) return;
    b.setTranslation({ x, y, z }, true);
    b.setLinvel({ x: 0, y: 0, z: 0 }, true);
  };

  useFrame((state, rawDt) => {
    const b = body.current;
    if (!b) return;
    const dt = Math.min(rawDt, 1 / 30);
    const { panel, teleport, aiming, tour } = game.get();
    const cam = state.camera;
    const t = state.clock.elapsedTime;

    if (input.reset !== resetSeen.current) {
      resetSeen.current = input.reset;
      place(carState.pos.x + 2.6, carState.pos.y + 1, carState.pos.z);
    }
    if (teleport && teleport.n !== teleportSeen.current) {
      teleportSeen.current = teleport.n;
      place(teleport.to[0], teleport.to[1] + 0.5, teleport.to[2]);
      look.yaw = teleport.yaw;
      facing.current = teleport.yaw;
    }

    const p = b.translation();
    if (p.y < -20) place(carState.pos.x + 2.6, carState.pos.y + 2, carState.pos.z);
    playerState.pos.set(p.x, p.y, p.z);

    // ----- Movement relative to the camera -----
    const control = !panel && tour === null;
    if (control && !aiming) {
      // keyboard-only: A/D turn the camera, like a tank
      look.yaw += ((input.left ? 1 : 0) - (input.right ? 1 : 0)) * TURN_RATE * dt;
    }
    const fx = -Math.sin(look.yaw);
    const fz = -Math.cos(look.yaw);
    const rx = -fz;
    const rz = fx;
    let mx = 0;
    let mz = 0;
    const stick = Math.hypot(input.axisX, input.axisY);
    if (control) {
      // the touch stick moves relative to the camera (strafe + forward); keys keep the tank-style turn
      const f = (input.forward ? 1 : 0) - (input.back ? 1 : 0) || input.axisY;
      const sdir = (aiming ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0) || input.axisX;
      mx = fx * f + rx * sdir;
      mz = fz * f + rz * sdir;
    }
    const len = Math.hypot(mx, mz);
    const moving = len > 0.01;
    const stickRun = stick > 0.92;
    const speed = control && (input.sprint || stickRun) ? SPRINT : stick > 0 ? WALK * Math.max(0.45, stick) : WALK;
    // touch: the camera slowly swings in behind the direction you walk, unless a finger is looking around
    if (control && stick > 0.3 && !input.touchLook && moving) {
      const want = Math.atan2(-mx / len, -mz / len);
      let dy = want - look.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      look.yaw += dy * (1 - Math.exp(-0.9 * dt)) * Math.min(1, Math.abs(input.axisX) * 1.5);
    }
    if (moving) {
      mx /= len;
      mz /= len;
    }
    const v = b.linvel();
    const { world, rapier } = physics;
    const groundHit = world.castRay(
      new rapier.Ray({ x: p.x, y: p.y + 0.15, z: p.z }, { x: 0, y: -1, z: 0 }),
      0.35,
      true,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      b,
    );
    const grounded = !!groundHit && v.y < 1.5;
    b.setLinvel({ x: mx * speed * (moving ? 1 : 0), y: v.y, z: mz * speed * (moving ? 1 : 0) }, true);

    // ----- Dodge roll: a quick dash with a forward somersault -----
    if (input.roll !== rollSeen.current) {
      rollSeen.current = input.roll;
      if (control && grounded && t - roll.current.at > ROLL_TIME + ROLL_COOLDOWN) {
        const dirX = moving ? mx : -Math.sin(facing.current);
        const dirZ = moving ? mz : -Math.cos(facing.current);
        roll.current = { at: t, x: dirX, z: dirZ };
        facing.current = Math.atan2(-dirX, -dirZ);
        sfx.roll();
        emit({ x: p.x, y: p.y + 0.1, z: p.z, count: 8, color: "#e2d2b0", speed: 2.4, up: 0.6, size: 0.1, grow: 2.2, life: 0.6 });
      }
    }
    const rollT = (t - roll.current.at) / ROLL_TIME;
    const rolling = rollT >= 0 && rollT < 1;
    if (rolling) {
      const ease = 1 - rollT * rollT * 0.6; // fast out, slows at the end
      b.setLinvel({ x: roll.current.x * ROLL_SPEED * ease, y: v.y, z: roll.current.z * ROLL_SPEED * ease }, true);
    }

    if (input.jump !== jumpSeen.current) {
      jumpSeen.current = input.jump;
      if (grounded && control) {
        b.setLinvel({ x: mx * speed, y: JUMP, z: mz * speed }, true);
        sfx.jump();
      }
    }

    // ----- Juice: footstep dust, landing squash, running lean -----
    if (!grounded) fallSpeed.current = Math.min(fallSpeed.current, v.y);
    if (grounded && !wasGrounded.current && fallSpeed.current < -5) {
      const hit = Math.min(-fallSpeed.current / 14, 1);
      squash.current.v = 1 - 0.28 * hit;
      emit({ x: p.x, y: p.y + 0.1, z: p.z, count: 10, color: "#e2d2b0", speed: 3.2, up: 0.6, size: 0.1, grow: 2.2, life: 0.7 });
      addShake(0.15 * hit);
      sfx.thud(0.5 * hit);
    }
    if (grounded) fallSpeed.current = 0;
    wasGrounded.current = grounded;

    stepTimer.current -= dt;
    if (grounded && moving && stepTimer.current <= 0) {
      const running = control && (input.sprint || stickRun);
      stepTimer.current = running ? 0.19 : 0.32;
      sfx.step(surfaceAt(p.x, p.y, p.z), running);
      emit({ x: p.x - mx * 0.3, y: p.y + 0.08, z: p.z - mz * 0.3, count: running ? 3 : 1, color: "#e2d2b0", speed: 0.6, up: 0.5, size: 0.07, grow: 2, life: 0.6 });
    }

    // spring the squash back to 1
    const sq = squash.current;
    sq.vel += (1 - sq.v) * 320 * dt;
    sq.vel *= Math.exp(-14 * dt);
    sq.v += sq.vel * dt;
    lean.current = THREE.MathUtils.lerp(lean.current, moving ? (control && input.sprint ? 0.22 : 0.08) : 0, 1 - Math.exp(-8 * dt));
    if (body2.current) {
      body2.current.scale.set(1 + (1 - sq.v) * 0.6, sq.v, 1 + (1 - sq.v) * 0.6);
      // the somersault pivots around the waist so the character doesn't dip into the ground
      const flip = rolling ? -Math.PI * 2 * (1 - Math.pow(1 - rollT, 2)) : 0;
      body2.current.rotation.x = lean.current + flip;
      body2.current.position.y = rolling ? Math.sin(rollT * Math.PI) * 0.35 : 0;
    }

    // ----- Facing -----
    // turn-in-place: standing still while the camera swings round behind you → step round to face it
    let turnDiff = look.yaw - facing.current;
    turnDiff = Math.atan2(Math.sin(turnDiff), Math.cos(turnDiff));
    if (!moving && !aiming && grounded && Math.abs(turnDiff) > 1.9) turning.current = true;
    if (moving || aiming || Math.abs(turnDiff) < 0.12) turning.current = false;
    const targetYaw = rolling ? facing.current : aiming ? look.yaw : moving ? Math.atan2(-mx, -mz) : turning.current ? look.yaw : facing.current;
    let d = targetYaw - facing.current;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    facing.current += d * (1 - Math.exp(-(turning.current ? 6 : 14) * dt));
    playerState.yaw = facing.current;
    if (visual.current) visual.current.rotation.y = facing.current + Math.PI; // model faces +z

    // ----- Fire -----
    if (input.fire !== fireSeen.current) {
      fireSeen.current = input.fire;
      if (control) {
        cam.getWorldDirection(aimDir);
        muzzle.set(p.x, p.y + 1.35, p.z).addScaledVector(aimDir, 0.9);
        fire(muzzle, aimDir);
        sfx.pop();
        shootUntil.current = t + 0.35;
        facing.current = look.yaw;
        restartAnim(anims, current, "holding-right-shoot");
      }
    }

    // ----- Animation -----
    const running = control && (input.sprint || stickRun);
    if (rolling) switchAnim(anims, current, "jump", 0.08);
    else if (!grounded) switchAnim(anims, current, v.y > 0.5 ? "jump" : "fall");
    else if (t < shootUntil.current) switchAnim(anims, current, "holding-right-shoot", 0.05);
    else if (moving) switchAnim(anims, current, running ? "sprint" : "walk", 0.25);
    else if (turning.current) switchAnim(anims, current, "walk", 0.2);
    else switchAnim(anims, current, aiming ? "holding-right" : "idle", 0.3);
    // match the stride to the actual speed so feet don't skate
    const loco = anims[current.current ?? ""];
    if (loco && (current.current === "walk" || current.current === "sprint")) {
      const actual = Math.hypot(v.x, v.z);
      loco.setEffectiveTimeScale(turning.current ? 0.7 : THREE.MathUtils.clamp(actual / (current.current === "walk" ? WALK : SPRINT), 0.5, 1.4));
    }

    // ----- Over-the-shoulder camera -----
    const pitch = look.pitch;
    const fit = viewFit(cam);
    const dist = 6.2 * fit.dist;
    easeFov(cam, fit.fov, dt);
    const cp = Math.cos(pitch);
    camTarget.set(
      p.x - fx * dist * cp + rx * 1.1,
      p.y + 2.4 - Math.sin(pitch) * dist,
      p.z - fz * dist * cp + rz * 1.1,
    );
    lookTarget.set(p.x + fx * 6 * cp + rx * 0.9, p.y + 1.6 + Math.sin(pitch) * 6, p.z + fz * 6 * cp + rz * 0.9);
    focus.set(p.x, p.y + 1.6, p.z);
    if (tour === null) followCamera(cam, focus, camTarget, lookTarget, physics, dt, 9);
  });

  return (
    <RigidBody
      ref={body}
      name="player"
      position={start}
      enabledRotations={[false, false, false]}
      colliders={false}
      canSleep={false}
      ccd
    >
      <CapsuleCollider args={[0.5, 0.35]} position={[0, 0.85, 0]} friction={0} mass={1} />
      <group ref={visual}>
        <group ref={body2}>
          <primitive object={model} />
        </group>
      </group>
    </RigidBody>
  );
}

type Actions = Record<string, THREE.AnimationAction | null>;

function switchAnim(actions: Actions, current: { current: Anim | null }, name: Anim, fade = 0.18) {
  if (current.current === name) return;
  const next = actions[name];
  if (!next) return;
  const prev = current.current ? actions[current.current] : null;
  next.reset();
  // walk ↔ sprint: keep the feet in step by starting the new cycle at the same phase
  const loco = (n: string | null) => n === "walk" || n === "sprint";
  if (prev && loco(current.current) && loco(name)) {
    next.time = (prev.time / prev.getClip().duration) * next.getClip().duration;
  }
  next.setEffectiveWeight(1).play();
  if (prev) prev.crossFadeTo(next, fade, false);
  else {
    // after a restart (e.g. shooting) nothing is tracked: fade out whatever is still playing
    Object.entries(actions).forEach(([k, a]) => k !== name && a?.isRunning() && a.fadeOut(fade));
    next.fadeIn(fade);
  }
  if (name === "jump" || name === "holding-right-shoot") {
    next.setLoop(THREE.LoopOnce, 1);
    next.clampWhenFinished = true;
  }
  current.current = name;
}

function restartAnim(actions: Actions, current: { current: Anim | null }, name: Anim) {
  actions[name]?.reset();
  current.current = null;
}

function resetLook(yaw: number) {
  look.yaw = yaw;
  look.pitch = -0.12;
}
