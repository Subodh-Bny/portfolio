"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { game } from "./store";
import { TOUR, tourView } from "./tour";
import { camLook, viewFit } from "./camera";

const target = new THREE.Vector3();
const look = new THREE.Vector3();
let lastStep: number | null = null;

/** Glides the camera between tour stops (a cut with Reduce motion). */
export default function TourCamera() {
  useFrame(({ camera }, rawDt) => {
    const { tour, reduceMotion } = game.get();
    if (tour === null) {
      lastStep = null;
      return;
    }
    const dt = Math.min(rawDt, 0.1);
    const v = tourView(TOUR[tour]);
    target.set(...v.cam);
    look.set(...v.look);
    if (reduceMotion && lastStep !== tour) {
      camera.position.copy(target);
      camLook.copy(look);
    } else {
      // slow-in, slow-out glide; rises a little when the hop is long so it reads as flying over the island
      const k = 1 - Math.exp(-1.5 * dt);
      const far = camera.position.distanceTo(target);
      target.y += Math.min(far * 0.25, 18);
      camera.position.lerp(target, k);
      camLook.lerp(look, 1 - Math.exp(-2.2 * dt));
    }
    lastStep = tour;
    camera.lookAt(camLook);
    const pc = camera as THREE.PerspectiveCamera;
    const fov = viewFit(camera).fov;
    if (pc.isPerspectiveCamera && Math.abs(pc.fov - fov) > 0.05) {
      pc.fov = THREE.MathUtils.lerp(pc.fov, fov, 1 - Math.exp(-3 * dt));
      pc.updateProjectionMatrix();
    }
  });
  return null;
}
