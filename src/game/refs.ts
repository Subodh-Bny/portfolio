import * as THREE from "three";

/** Live positions shared between the car, the player and the camera (mutated every frame, never React state). */
export const carState = { pos: new THREE.Vector3(), yaw: 0, speed: 0 };
export const playerState = { pos: new THREE.Vector3(), yaw: 0 };

/** Third-person camera look angles, driven by the mouse (pointer lock) or touch. */
export const look = { yaw: 0, pitch: -0.12 };

/** Mouse look-around while driving: an offset from the chase camera that eases back when idle. */
export const carLook = { yaw: 0, pitch: 0, idle: 0 };

/** Names of rigid bodies that can trigger zones. */
export const ACTOR_NAMES = new Set(["car", "player"]);
