import * as THREE from "three";
import type { useRapier } from "@react-three/rapier";

type Physics = Pick<ReturnType<typeof useRapier>, "world" | "rapier">;

const dir = new THREE.Vector3();
export const camLook = new THREE.Vector3();

/** Screen shake, added to by impacts and decayed every frame. */
const shake = { amount: 0 };
export const addShake = (a: number) => {
  shake.amount = Math.min(1.2, shake.amount + a);
};

/** Ease the field of view toward `fov` (speed kick). */
export function easeFov(cam: THREE.Camera, fov: number, dt: number) {
  const pc = cam as THREE.PerspectiveCamera;
  if (!pc.isPerspectiveCamera) return;
  const next = THREE.MathUtils.lerp(pc.fov, fov, 1 - Math.exp(-3 * dt));
  if (Math.abs(next - pc.fov) > 0.01) {
    pc.fov = next;
    pc.updateProjectionMatrix();
  }
}

/**
 * Move the camera toward `desired`, looking at `target`. If scenery (trees, walls)
 * sits between them, the camera is pulled in front of it so the player is never hidden.
 */
export function followCamera(
  cam: THREE.Camera,
  target: THREE.Vector3,
  desired: THREE.Vector3,
  lookAt: THREE.Vector3,
  { world, rapier }: Physics,
  dt: number,
  stiffness = 5,
) {
  dir.subVectors(desired, target);
  const dist = dir.length();
  if (dist > 0.001) {
    dir.divideScalar(dist);
    const ray = new rapier.Ray(target, dir);
    const flags = rapier.QueryFilterFlags.EXCLUDE_SENSORS | rapier.QueryFilterFlags.EXCLUDE_DYNAMIC;
    const hit = world.castRay(ray, dist, true, flags);
    if (hit) {
      const toi = hit.timeOfImpact;
      const safe = Math.max(toi - 0.6, 1.5);
      desired.copy(target).addScaledVector(dir, safe);
      // pull in quickly when blocked so the obstacle never covers the screen
      stiffness = Math.max(stiffness, 14);
    }
  }
  const k = 1 - Math.exp(-stiffness * dt);
  cam.position.lerp(desired, k);
  camLook.lerp(lookAt, 1 - Math.exp(-Math.max(stiffness, 6) * dt));
  cam.lookAt(camLook);

  if (shake.amount > 0.002) {
    const a = shake.amount;
    cam.position.x += (Math.random() - 0.5) * a * 0.5;
    cam.position.y += (Math.random() - 0.5) * a * 0.4;
    cam.rotateZ((Math.random() - 0.5) * a * 0.04);
    shake.amount *= Math.exp(-7 * dt);
  }
}
