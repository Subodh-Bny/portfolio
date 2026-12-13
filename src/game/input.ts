"use client";

import { actions, game } from "./store";
import { carLook, look } from "./refs";

/** Mutable input, read every frame by the car/player (never React state). */
export const input = {
  forward: false,
  back: false,
  left: false,
  right: false,
  brake: false,
  sprint: false,
  reset: 0,
  jump: 0,
  fire: 0,
  /** Toggle between driving and walking. */
  swap: 0,
  /** Dodge roll (on foot). */
  roll: 0,
  /** Analog stick (touch joystick): x right +, y forward +, each -1..1. */
  axisX: 0,
  axisY: 0,
  /** A finger is dragging to look around (pauses camera auto-recentre). */
  touchLook: false,
};

type Key = "forward" | "back" | "left" | "right" | "brake" | "sprint";

const KEYMAP: Record<string, Key> = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "back",
  ArrowDown: "back",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  Space: "brake",
  ShiftLeft: "sprint",
  ShiftRight: "sprint",
};

/** Keys that count as "playing" — pressing one re-captures the mouse. */
const GAME_KEYS = new Set([...Object.keys(KEYMAP), "KeyE", "KeyF", "KeyR", "KeyN", "KeyM", "KeyK", "KeyC", "Enter"]);

const isTyping = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
};

/** Keys a focused button/link/slider needs for itself (activate, move between items). */
const CONTROL_KEYS = new Set(["Space", "Enter", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);
const onControl = (e: KeyboardEvent) =>
  CONTROL_KEYS.has(e.code) &&
  !!(e.target as HTMLElement | null)?.closest?.("button, a, input, select, textarea, [role=application], [role=switch]");

/* ------------------------------------------------------------------ */
/* Mouse capture (pointer lock)                                        */
/* While playing, the mouse is captured: the cursor is hidden and      */
/* can't leave the window. Holding Option/Alt releases it. Browsers    */
/* only allow capturing from a click or key press, and Esc always      */
/* releases it — the next click/key press captures it again.           */
/* ------------------------------------------------------------------ */

let canvasEl: HTMLElement | null = null;
let altHeld = false;

const finePointer = () => typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;
const isLocked = () => !!canvasEl && document.pointerLockElement === canvasEl;

/** Should the mouse be captured right now? */
const wantsLock = () => {
  const { phase, panel, tour } = game.get();
  return phase === "playing" && !panel && tour === null && !altHeld && finePointer();
};

/** Try to capture the mouse. Must run inside a click/keydown handler or the browser refuses. */
export function captureMouse() {
  if (!canvasEl || isLocked() || !finePointer()) return;
  try {
    const p = canvasEl.requestPointerLock?.() as Promise<void> | undefined;
    p?.catch?.(() => {});
  } catch {
    /* refused (no user gesture, or cooling down after Esc): the next click/key retries */
  }
}

const releaseMouse = () => {
  if (isLocked()) document.exitPointerLock();
};

/** Keeps the store's `locked`/`aiming` flags in sync with the real pointer-lock state. */
const syncLockState = () => {
  const locked = isLocked();
  const { mode, aiming } = game.get();
  const nextAiming = locked && mode === "foot";
  if (game.get().locked !== locked || aiming !== nextAiming) game.set({ locked, aiming: nextAiming });
};

export function bindInput(canvas: HTMLElement) {
  canvasEl = canvas;

  const down = (e: KeyboardEvent) => {
    if (e.key === "Alt") {
      e.preventDefault();
      if (!altHeld) {
        altHeld = true;
        game.set({ altHeld: true });
        releaseMouse();
      }
      return;
    }
    if (isTyping(e) || onControl(e)) return;
    const { phase, panel, mode } = game.get();
    if (phase !== "playing") return;

    if (e.code === "Escape" && panel) {
      actions.close();
      return;
    }
    if (panel) return; // a panel is open: keys belong to it
    if (game.get().tour !== null) return; // the tour handles its own keys (see TourCaption)

    // any game key re-captures the mouse (key presses count as a user gesture)
    if (GAME_KEYS.has(e.code) && wantsLock()) captureMouse();

    const key = KEYMAP[e.code];
    if (key) {
      if (key === "brake" && mode === "foot" && !e.repeat) input.jump++;
      input[key] = true;
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    if (e.code === "KeyE" || e.code === "Enter") actions.open();
    if (e.code === "KeyF") input.swap++;
    if (e.code === "KeyR") input.reset++;
    if (e.code === "KeyN") actions.toggleNight();
    if (e.code === "KeyM") actions.toggleSound();
    if (e.code === "KeyK" && mode === "foot") input.fire++;
    if (e.code === "KeyC" && mode === "foot") input.roll++;
  };

  const up = (e: KeyboardEvent) => {
    if (e.key === "Alt") {
      altHeld = false;
      game.set({ altHeld: false });
      // Some browsers accept this (recent activation); otherwise the next click/key captures.
      if (wantsLock()) captureMouse();
      return;
    }
    const key = KEYMAP[e.code];
    if (key) input[key] = false;
  };

  const clear = () => {
    input.forward = input.back = input.left = input.right = input.brake = input.sprint = false;
    input.axisX = input.axisY = 0;
    if (altHeld) {
      altHeld = false;
      game.set({ altHeld: false });
    }
  };

  // While captured, the mouse aims (on foot) or looks around (in the car).
  const onMouse = (e: MouseEvent) => {
    if (!isLocked()) return;
    if (game.get().mode === "foot") {
      look.yaw -= e.movementX * 0.0026;
      look.pitch = Math.max(-0.9, Math.min(0.5, look.pitch - e.movementY * 0.002));
    } else {
      carLook.yaw = Math.max(-2.6, Math.min(2.6, carLook.yaw - e.movementX * 0.003));
      carLook.pitch = Math.max(-0.35, Math.min(0.6, carLook.pitch + e.movementY * 0.002));
      carLook.idle = 0;
    }
  };

  // Click in the world: capture if free, shoot if already captured on foot.
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    if (!isLocked()) {
      if (wantsLock()) captureMouse();
      return;
    }
    if (game.get().mode === "foot") input.fire++;
  };

  // Touch: drag anywhere on the world to look around (the joystick and buttons sit above the canvas).
  let lookId: number | null = null;
  let lastX = 0;
  let lastY = 0;
  const onTouchDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" || lookId !== null) return;
    lookId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    input.touchLook = true;
  };
  const onTouchMove = (e: PointerEvent) => {
    if (e.pointerId !== lookId) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    if (game.get().mode === "foot") {
      look.yaw -= dx * 0.006;
      look.pitch = Math.max(-0.9, Math.min(0.5, look.pitch - dy * 0.004));
    } else {
      carLook.yaw = Math.max(-2.6, Math.min(2.6, carLook.yaw - dx * 0.007));
      carLook.pitch = Math.max(-0.35, Math.min(0.6, carLook.pitch + dy * 0.004));
      carLook.idle = 0;
    }
  };
  const onTouchUp = (e: PointerEvent) => {
    if (e.pointerId !== lookId) return;
    lookId = null;
    input.touchLook = false;
  };

  const onLockChange = () => syncLockState();
  const onLockError = () => syncLockState();

  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", clear);
  document.addEventListener("mousemove", onMouse);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerdown", onTouchDown);
  window.addEventListener("pointermove", onTouchMove);
  window.addEventListener("pointerup", onTouchUp);
  window.addEventListener("pointercancel", onTouchUp);
  document.addEventListener("pointerlockchange", onLockChange);
  document.addEventListener("pointerlockerror", onLockError);

  const unsub = game.subscribe(() => {
    const s = game.get();
    if (s.panel || s.tour !== null) {
      clear();
      releaseMouse(); // panels and the tour need a cursor for their buttons
    }
    syncLockState();
  });

  return () => {
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", clear);
    document.removeEventListener("mousemove", onMouse);
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointerdown", onTouchDown);
    window.removeEventListener("pointermove", onTouchMove);
    window.removeEventListener("pointerup", onTouchUp);
    window.removeEventListener("pointercancel", onTouchUp);
    document.removeEventListener("pointerlockchange", onLockChange);
    document.removeEventListener("pointerlockerror", onLockError);
    releaseMouse();
    canvasEl = null;
    unsub();
  };
}
