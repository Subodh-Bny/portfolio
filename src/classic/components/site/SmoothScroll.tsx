"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { useReducedMotion } from "@/classic/lib/useReducedMotion";

export default function SmoothScroll() {
  const reduced = useReducedMotion();

  useEffect(() => {
    // Smooth scrolling is a vestibular trigger: skip it entirely for reduced motion.
    if (reduced) return;

    const lenis = new Lenis({ lerp: 0.12, smoothWheel: true });
    let frame = requestAnimationFrame(function raf(time) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    });

    // Pause while a dialog or menu has locked page scroll.
    const lockObserver = new MutationObserver(() => {
      if (document.body.hasAttribute("data-scroll-locked")) lenis.stop();
      else lenis.start();
    });
    lockObserver.observe(document.body, { attributes: true, attributeFilter: ["data-scroll-locked"] });

    return () => {
      lockObserver.disconnect();
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, [reduced]);

  return null;
}
