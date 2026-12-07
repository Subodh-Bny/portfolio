"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { Search } from "lucide-react";

const CommandMenu = dynamic(() => import("./CommandMenu"), { ssr: false });

const noopSubscribe = () => () => {};

export default function CommandTrigger() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Read the platform on the client only; the server renders the Mac hint.
  const mac = useSyncExternalStore(
    noopSubscribe,
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => true
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setLoaded(true);
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setLoaded(true);
          setOpen(true);
        }}
        onPointerEnter={() => setLoaded(true)}
        aria-label="Open command menu"
        aria-keyshortcuts="Meta+K Control+K"
        className="group inline-flex h-10 items-center gap-2 rounded-full px-3 text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
      >
        <Search className="h-[1.1rem] w-[1.1rem]" aria-hidden />
        <kbd className="hidden rounded border px-1.5 py-0.5 font-sans text-[0.7rem] leading-none text-ink-subtle sm:inline">
          {mac ? "⌘" : "Ctrl"} K
        </kbd>
      </button>
      {loaded && <CommandMenu open={open} onOpenChange={setOpen} />}
    </>
  );
}
