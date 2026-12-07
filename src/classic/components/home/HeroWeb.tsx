"use client";

import { useEffect, useRef } from "react";
import { originFromEvent, toggleTheme } from "@/classic/lib/theme";
import { useReducedMotion } from "@/classic/lib/useReducedMotion";

const HUB = { x: 0.6, y: 0.34 };
const SPOKES = 15;
const RINGS = 9;
const REACH = 110;

type Node = { rx: number; ry: number; x: number; y: number; vx: number; vy: number; f: number };

// Deterministic jitter so the web looks hand-spun but identical on every load.
const jitter = (seed: number) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export default function HeroWeb() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tugRef = useRef<() => void>(() => {});
  const strandRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const stretchStrand = () => {
    const el = strandRef.current;
    if (!el) return;
    el.dataset.state = "";
    void el.offsetWidth; // restart the keyframes
    el.dataset.state = "tug";
  };

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let hub = { x: 0, y: 0 };
    let nodes: Node[][] = [];
    let anchors: { x: number; y: number }[] = [];
    let color = "141 155 176";
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    let running = false;
    let inView = true;

    const readColor = () => {
      color = getComputedStyle(document.documentElement).getPropertyValue("--ink-subtle").trim() || color;
    };

    const build = () => {
      const rect = wrap.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      hub = { x: w * HUB.x, y: h * HUB.y };
      anchors = [];
      nodes = [];
      for (let i = 0; i < SPOKES; i++) {
        const angle = (i / SPOKES) * Math.PI * 2 + (jitter(i) - 0.5) * 0.28;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        // Extend each spoke to just past the canvas edge.
        const tx = dx > 0 ? (w * 1.05 - hub.x) / dx : dx < 0 ? (-w * 0.05 - hub.x) / dx : Infinity;
        const ty = dy > 0 ? (h * 1.05 - hub.y) / dy : dy < 0 ? (-h * 0.05 - hub.y) / dy : Infinity;
        const len = Math.min(tx, ty);
        anchors.push({ x: hub.x + dx * len, y: hub.y + dy * len });

        const spoke: Node[] = [];
        const ringLen = Math.min(len, Math.max(w, h) * 0.62);
        for (let k = 0; k < RINGS; k++) {
          const f = 0.1 + k * 0.1 + (jitter(i * 31 + k) - 0.5) * 0.025;
          const x = hub.x + dx * ringLen * f;
          const y = hub.y + dy * ringLen * f;
          spoke.push({ rx: x, ry: y, x, y, vx: 0, vy: 0, f });
        }
        nodes.push(spoke);
      }
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createRadialGradient(hub.x, hub.y, 0, hub.x, hub.y, Math.max(w, h) * 0.75);
      grad.addColorStop(0, `rgb(${color} / 0.75)`);
      grad.addColorStop(0.55, `rgb(${color} / 0.4)`);
      grad.addColorStop(1, `rgb(${color} / 0.08)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1;
      ctx.lineCap = "round";

      ctx.beginPath();
      nodes.forEach((spoke, i) => {
        ctx.moveTo(hub.x, hub.y);
        spoke.forEach((n) => ctx.lineTo(n.x, n.y));
        ctx.lineTo(anchors[i].x, anchors[i].y);
      });
      ctx.stroke();

      ctx.beginPath();
      for (let k = 0; k < RINGS; k++) {
        for (let i = 0; i < SPOKES; i++) {
          const a = nodes[i][k];
          const b = nodes[(i + 1) % SPOKES][k];
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(mx + (hub.x - mx) * 0.1, my + (hub.y - my) * 0.1, b.x, b.y);
        }
      }
      ctx.stroke();
    };

    const step = () => {
      let energy = 0;
      for (const spoke of nodes) {
        for (const n of spoke) {
          let fx = (n.rx - n.x) * 0.055;
          let fy = (n.ry - n.y) * 0.055;
          if (pointer) {
            const dx = n.x - pointer.x;
            const dy = n.y - pointer.y;
            const d = Math.hypot(dx, dy);
            if (d < REACH && d > 0.01) {
              const push = (1 - d / REACH) ** 2 * 2.4;
              fx += (dx / d) * push;
              fy += (dy / d) * push;
            }
          }
          n.vx = (n.vx + fx) * 0.84;
          n.vy = (n.vy + fy) * 0.84;
          n.x += n.vx;
          n.y += n.vy;
          energy += Math.abs(n.vx) + Math.abs(n.vy) + Math.abs(n.rx - n.x) * 0.05;
        }
      }
      draw();
      if (energy > 0.05 || pointer) {
        frame = requestAnimationFrame(step);
      } else {
        running = false;
      }
    };

    const wake = () => {
      if (reduced || running || !inView) return;
      running = true;
      frame = requestAnimationFrame(step);
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const near = x > -REACH && y > -REACH && x < rect.width + REACH && y < rect.height + REACH;
      pointer = near ? { x, y } : null;
      if (near) wake();
    };
    const onLeave = () => {
      pointer = null;
    };

    tugRef.current = () => {
      if (reduced) return;
      for (const spoke of nodes) {
        for (const n of spoke) {
          n.vy += (7 - n.f * 6) * (0.6 + jitter(n.rx) * 0.4);
        }
      }
      wake();
    };

    const onTheme = () => {
      readColor();
      draw();
    };

    readColor();
    build();

    const ro = new ResizeObserver(build);
    ro.observe(wrap);
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView) {
        cancelAnimationFrame(frame);
        running = false;
      }
    });
    io.observe(wrap);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    window.addEventListener("themechange", onTheme);
    media.addEventListener("change", onTheme);
    if (!reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("themechange", onTheme);
      media.removeEventListener("change", onTheme);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [reduced]);

  return (
    <div
      ref={wrapRef}
      className="pointer-events-none absolute -right-[30%] top-0 aspect-square w-[min(56rem,130vw)] opacity-60 md:-right-[8%] md:w-[min(56rem,64vw)] md:opacity-100"
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full animate-in fade-in duration-1000" />
      <div
        ref={strandRef}
        data-state="drop"
        className="strand absolute hidden h-[30%] w-12 -translate-x-1/2 md:block"
        style={{ left: `${HUB.x * 100}%`, top: `${HUB.y * 100}%` }}
      >
        <div className="strand-line absolute left-[calc(50%-0.5px)] top-0 h-full w-px origin-top bg-ink-subtle/70" />
        <div className="strand-spider absolute left-[calc(50%-21px)] top-full -mt-1">
          <button
            type="button"
            onClick={(e) => {
              stretchStrand();
              tugRef.current();
              toggleTheme(originFromEvent(e));
            }}
            aria-label="Toggle light and dark theme"
            title="Give it a tug"
            className="press pointer-events-auto block rounded-full p-1.5 text-ink hover:text-accent"
          >
            <svg width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
              <path d="M16 3v6" />
              <ellipse cx="16" cy="13" rx="3.2" ry="3" fill="currentColor" />
              <ellipse cx="16" cy="20.5" rx="4.6" ry="5.5" fill="currentColor" />
              <path d="M12.5 17 6 12.5 4 7M12 20H5l-2.5 3M12.5 22.5 7 27l-1 3M13.5 24.5 11 30" />
              <path d="M19.5 17 26 12.5 28 7M20 20h7l2.5 3M19.5 22.5 25 27l1 3M18.5 24.5 21 30" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
