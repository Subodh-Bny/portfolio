"use client";

import { useRef } from "react";
import { input } from "@/game/input";

const RADIUS = 52; // px the knob can travel
const DEAD = 0.12;

const btn =
  "grid select-none place-items-center rounded-full border border-white/30 bg-black/35 font-mono text-[10px] uppercase tracking-[0.14em] text-white backdrop-blur-md active:bg-white active:text-ink touch-none";

/** Analog stick: drag from its centre. Writes input.axisX / input.axisY (-1..1). */
function Joystick({ label }: { label: string }) {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);

  const update = (e: React.PointerEvent) => {
    const el = base.current;
    if (!el || id.current !== e.pointerId) return;
    const r = el.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > RADIUS) {
      dx = (dx / d) * RADIUS;
      dy = (dy / d) * RADIUS;
    }
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / RADIUS;
    const ny = -dy / RADIUS;
    const mag = Math.hypot(nx, ny);
    // rescale past the dead zone so small drags still start gently
    const k = mag < DEAD ? 0 : (mag - DEAD) / (1 - DEAD) / mag;
    input.axisX = nx * k;
    input.axisY = ny * k;
  };

  const release = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId) return;
    id.current = null;
    input.axisX = input.axisY = 0;
    if (knob.current) knob.current.style.transform = "";
  };

  return (
    <div
      ref={base}
      role="application"
      aria-label={label}
      className="relative size-[132px] touch-none select-none rounded-full border border-white/25 bg-black/25 backdrop-blur-md"
      onPointerDown={(e) => {
        if (id.current !== null) return;
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={update}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <span aria-hidden className="pointer-events-none absolute inset-6 rounded-full border border-white/10" />
      <div
        ref={knob}
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -ml-7 -mt-7 size-14 rounded-full border border-white/50 bg-white/80 shadow-lg transition-transform duration-75"
      />
    </div>
  );
}

/** Momentary button that holds an input flag while pressed. */
function Hold({ k, label, className = "size-16", children }: { k: "brake" | "sprint"; label: string; className?: string; children: React.ReactNode }) {
  const off = () => (input[k] = false);
  return (
    <button
      aria-label={label}
      className={`${btn} ${className}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        input[k] = true;
      }}
      onPointerUp={off}
      onPointerCancel={off}
      onLostPointerCapture={off}
    >
      {children}
    </button>
  );
}

/**
 * Phone/tablet controls: an analog stick on the left, actions on the right.
 * Dragging anywhere else on the world looks around (handled on the canvas in input.ts).
 */
export default function TouchControls({ foot }: { foot: boolean }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto">
        <Joystick label={foot ? "Walk: drag to move" : "Drive: push up to accelerate, sideways to steer"} />
      </div>
      {/* hint only in the car: on foot the action buttons need the room */}
      <p aria-hidden className={`pointer-events-none mb-3 hidden text-center font-mono text-[9px] uppercase tracking-[0.18em] text-white/70 [text-shadow:0_1px_6px_rgb(0_0_0/0.6)] ${foot ? "" : "min-[380px]:block"}`}>
        Drag the world
        <br />
        to look around
      </p>
      <div className="pointer-events-auto flex flex-col items-end gap-3">
        {foot ? (
          <>
            <div className="flex gap-3">
              <button aria-label="Dodge roll" className={`${btn} size-14`} onPointerDown={() => input.roll++}>
                Roll
              </button>
              <button aria-label="Shoot" className={`${btn} size-16`} onPointerDown={() => input.fire++}>
                Shoot
              </button>
            </div>
            <button aria-label="Jump" className={`${btn} size-[72px]`} onPointerDown={() => input.jump++}>
              Jump
            </button>
          </>
        ) : (
          <Hold k="brake" label="Handbrake: hold while steering to drift" className="size-[72px]">
            Drift
          </Hold>
        )}
      </div>
    </div>
  );
}
