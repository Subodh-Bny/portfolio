"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/classic/lib/utils";

type Item = { id: number; message: string; leaving?: boolean };

const VISIBLE_MS = 2400;
const EXIT_MS = 160;

export default function Toaster() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let id = 0;
    const onToast = (e: Event) => {
      const item = { id: ++id, message: (e as CustomEvent<string>).detail };
      setItems((list) => [...list.slice(-2), item]);
      setTimeout(() => {
        setItems((list) => list.map((i) => (i.id === item.id ? { ...i, leaving: true } : i)));
        setTimeout(() => setItems((list) => list.filter((i) => i.id !== item.id)), EXIT_MS);
      }, VISIBLE_MS);
    };
    window.addEventListener("app:toast", onToast);
    return () => window.removeEventListener("app:toast", onToast);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex flex-col items-center gap-2 px-4"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className={cn(
            "flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-canvas shadow-lg",
            item.leaving
              ? "animate-out fade-out-0 slide-out-to-bottom-1 fill-mode-forwards duration-150 ease-[cubic-bezier(0.7,0,0.84,0)]"
              : "animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-3 duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          )}
        >
          <Check className="h-4 w-4" aria-hidden />
          {item.message}
        </div>
      ))}
    </div>
  );
}
