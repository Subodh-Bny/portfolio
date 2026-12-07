"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, [role='button'], summary, label";

export default function Cursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!fine || reduced || !ring || !dot) return;

    const target = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    let frame = 0;
    let visible = false;

    const loop = () => {
      pos.x += (target.x - pos.x) * 0.18;
      pos.y += (target.y - pos.y) * 0.18;
      ring.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      dot.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
      frame = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (!visible) {
        visible = true;
        pos.x = target.x;
        pos.y = target.y;
        ring.dataset.visible = dot.dataset.visible = "true";
      }
    };
    const onOver = (e: PointerEvent) => {
      const hit = (e.target as Element | null)?.closest?.(INTERACTIVE);
      ring.dataset.active = hit ? "true" : "false";
    };
    const onLeave = () => {
      visible = false;
      ring.dataset.visible = dot.dataset.visible = "false";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const base =
    "pointer-events-none fixed left-0 top-0 z-[60] opacity-0 transition-opacity duration-200 data-[visible=true]:opacity-100";

  return (
    <div aria-hidden>
      <div ref={ringRef} className={base}>
        <div className="-ml-4 -mt-4 h-8 w-8 rounded-full border border-ink-subtle transition-transform duration-200 [[data-active=true]>&]:scale-150 [[data-active=true]>&]:border-accent" />
      </div>
      <div ref={dotRef} className={base}>
        <div className="-ml-1 -mt-1 h-2 w-2 rounded-full bg-ink-subtle" />
      </div>
    </div>
  );
}
