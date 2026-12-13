"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import * as Dialog from "@radix-ui/react-dialog";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { actions, game, useGame, type PanelId } from "@/game/store";
import Facts, { ResumeLink } from "./Facts";
import { sfx } from "@/game/audio";
import { captureMouse } from "@/game/input";

/** Close from a click: that click also lets us capture the mouse again (only once the drive has started). */
const closeAndCapture = () => {
  actions.close();
  if (game.get().phase === "playing") captureMouse();
};

const TITLES: Record<PanelId, string> = {
  facts: "The facts: CV, projects and contact",
  about: "About",
  "project-0": "Project",
  "project-1": "Project",
  "project-2": "Project",
  experience: "Experience",
  toolkit: "Toolkit",
  contact: "Contact",
  spider: "The web: day and night",
  education: "Education and certifications",
};
import { about, certifications, education, experiences, projects, site, toolkit } from "@/content/site";

function Label({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-clay">{children}</p>;
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((t) => (
        <li key={t} className="rounded-full border border-ink/15 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider">
          {t}
        </li>
      ))}
    </ul>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 font-mono text-xs uppercase tracking-wider text-paper transition-colors hover:bg-clay"
    >
      {children} <span aria-hidden>↗</span>
    </a>
  );
}

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(site.email);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {}
      }}
      className="rounded-full border border-ink/20 px-4 py-2 font-mono text-xs uppercase tracking-wider transition-colors hover:border-ink"
    >
      {copied ? "Copied ✓" : "Copy email"}
    </button>
  );
}

function Content({ id }: { id: PanelId }) {
  if (id === "facts") return <Facts />;
  if (id.startsWith("project-")) {
    const i = Number(id.split("-")[1]);
    const p = projects[i];
    return (
      <>
        <Label>Project {String(i + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</Label>
        <h2 className="font-display text-3xl leading-tight">{p.name}</h2>
        <div className="overflow-hidden rounded-lg border border-ink/10">
          <Image src={p.image} alt={`${p.name} screenshot`} width={1200} height={620} className="h-auto w-full" />
        </div>
        <p className="text-lg leading-snug">{p.summary}</p>
        <p className="text-ink/75">{p.description}</p>
        <ul className="space-y-1.5 text-ink/80">
          {p.highlights.map((h) => (
            <li key={h} className="flex gap-2">
              <span className="text-clay">—</span>
              {h}
            </li>
          ))}
        </ul>
        <Chips items={p.tech} />
        <div className="flex flex-wrap gap-2 pt-2">
          {p.live && <ExternalLink href={p.live}>Live site</ExternalLink>}
          {p.source && <ExternalLink href={p.source}>Source</ExternalLink>}
        </div>
      </>
    );
  }

  switch (id) {
    case "about":
      return (
        <>
          <Label>About</Label>
          <div className="flex items-center gap-4">
            <Image src="/subodh-adhikari.webp" alt="Portrait of Subodh Adhikari" width={96} height={96} className="size-20 rounded-full object-cover" />
            <div>
              <h2 className="font-display text-2xl leading-tight">{site.name}</h2>
              <p className="font-mono text-xs uppercase tracking-wider text-ink/60">
                {site.role} · {site.location}
              </p>
            </div>
          </div>
          <p className="text-lg leading-snug">{about.intro}</p>
          <p className="text-ink/75">{about.body}</p>
          <div className="space-y-4 border-t border-ink/10 pt-5">
            {about.values.map((v, i) => (
              <div key={v.title} className="grid grid-cols-[2rem_1fr] gap-2">
                <span className="font-mono text-xs text-clay">0{i + 1}</span>
                <div>
                  <h3 className="font-medium">{v.title}</h3>
                  <p className="text-sm text-ink/70">{v.text}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      );
    case "experience":
      return (
        <>
          <Label>Experience</Label>
          <h2 className="font-display text-3xl leading-tight">The road so far</h2>
          <ol className="relative space-y-8 border-l border-clay/40 pl-6">
            {experiences.map((e) => (
              <li key={e.role + e.from} className="relative">
                <span className="absolute -left-[29px] top-2 size-2.5 rounded-full bg-clay" />
                <p className="font-display text-4xl leading-none tabular-nums">{e.from.match(/\d{4}/)?.[0]}</p>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-ink/60">
                  {e.from} — {e.to}
                </p>
                <h3 className="mt-1 text-lg font-medium">
                  {e.role} · <span className="text-ink/70">{e.company}</span>
                </h3>
                <p className="mt-1 text-sm text-ink/75">{e.summary}</p>
                <div className="mt-3">
                  <Chips items={e.tech} />
                </div>
              </li>
            ))}
          </ol>
        </>
      );
    case "toolkit":
      return (
        <>
          <Label>Toolkit</Label>
          <h2 className="font-display text-3xl leading-tight">What I build with</h2>
          <p className="text-ink/70">Every crate outside is one of these. Feel free to knock them over.</p>
          <div className="space-y-5">
            {toolkit.map((g) => (
              <div key={g.group}>
                <h3 className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-ink/60">{g.group}</h3>
                <Chips items={g.items} />
              </div>
            ))}
          </div>
        </>
      );
    case "contact":
      return (
        <>
          <Label>Contact</Label>
          <h2 className="font-display text-3xl leading-tight">Have a project or a role in mind?</h2>
          <p className="text-ink/75">Send me a note about what you&apos;re building. I usually reply within a day or two.</p>
          <a href={`mailto:${site.email}`} className="block break-all font-display text-xl underline decoration-clay decoration-2 underline-offset-4">
            {site.email}
          </a>
          <div className="flex flex-wrap gap-2">
            <CopyEmail />
            <ResumeLink />
            <ExternalLink href={site.github}>GitHub</ExternalLink>
            <ExternalLink href={site.linkedin}>LinkedIn</ExternalLink>
          </div>
        </>
      );
    case "education":
      return (
        <>
          <Label>Education</Label>
          <h2 className="font-display text-3xl leading-tight">What I studied</h2>
          {education.length > 0 && (
            <ol className="relative space-y-6 border-l border-clay/40 pl-6">
              {education.map((e) => (
                <li key={e.degree + e.school} className="relative">
                  <span className="absolute -left-[29px] top-2 size-2.5 rounded-full bg-clay" />
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink/60">
                    {e.from} — {e.to}
                  </p>
                  <h3 className="mt-1 text-lg font-medium">{e.degree}</h3>
                  <p className="text-ink/70">{e.school}</p>
                  {e.note && <p className="mt-1 text-sm text-ink/70">{e.note}</p>}
                </li>
              ))}
            </ol>
          )}
          {certifications.length > 0 && (
            <div className="space-y-3 border-t border-ink/10 pt-5">
              <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-ink/60">Certifications</h3>
              <ul className="space-y-2">
                {certifications.map((c) => (
                  <li key={c.name} className="flex flex-wrap items-baseline justify-between gap-x-3">
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noreferrer" className="font-medium underline decoration-clay/50 underline-offset-2">
                        {c.name} <span aria-hidden>↗</span>
                      </a>
                    ) : (
                      <span className="font-medium">{c.name}</span>
                    )}
                    <span className="font-mono text-[11px] uppercase tracking-wider text-ink/55">
                      {c.issuer} · {c.year}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <ResumeLink />
          </div>
        </>
      );
    case "spider":
      return (
        <>
          <Label>The web</Label>
          <h2 className="font-display text-3xl leading-tight">Night falls. Or lifts.</h2>
          <p className="text-ink/75">
            The spider from my old site moved into 3D. Bump the web (or click the spider) to switch between day and night — or press{" "}
            <kbd className="rounded border border-ink/20 px-1.5 font-mono text-xs">N</kbd> anywhere.
          </p>
          <button
            onClick={actions.toggleNight}
            className="self-start rounded-full bg-ink px-4 py-2 font-mono text-xs uppercase tracking-wider text-paper hover:bg-clay"
          >
            Toggle day / night
          </button>
        </>
      );
  }
}

export default function Panel() {
  const panel = useGame((s) => s.panel);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  const wasOpen = useRef(false);
  useEffect(() => {
    if (panel) sfx.open();
    else if (wasOpen.current) sfx.close();
    wasOpen.current = !!panel;
  }, [panel]);

  // Radix handles the modal behaviour: focus trap, Esc, focus return, background made inert.
  return (
    <Dialog.Root open={!!panel} onOpenChange={(open) => !open && closeAndCapture()}>
      <AnimatePresence>
        {panel && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                key="scrim"
                className="fixed inset-0 z-50 bg-night/30"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.aside
                key="panel"
                className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-2xl bg-paper text-ink shadow-2xl outline-none md:inset-y-3 md:left-auto md:right-3 md:max-h-none md:w-[460px] md:rounded-2xl"
                initial={reduced ? { opacity: 0 } : { y: "100%" }}
                animate={reduced ? { opacity: 1 } : { y: 0 }}
                exit={reduced ? { opacity: 0 } : { y: "100%", transition: { duration: 0.3, ease: [0.7, 0, 0.84, 0] } }}
                transition={reduced ? { duration: 0.15 } : { type: "spring", damping: 30, stiffness: 260 }}
              >
                <Dialog.Title className="sr-only">{TITLES[panel]}</Dialog.Title>
                <div className="sticky top-0 z-10 flex items-center justify-between bg-paper/90 px-6 py-4 backdrop-blur">
                  <span aria-hidden className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink/50">
                    Esc to close
                  </span>
                  <Dialog.Close className="rounded-full border border-ink/15 px-3 py-1 font-mono text-xs uppercase tracking-wider hover:border-ink">
                    Close <span aria-hidden>✕</span>
                  </Dialog.Close>
                </div>
                <div key={panel} className="stagger flex flex-col gap-5 px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
                  <Content id={panel} />
                </div>
              </motion.aside>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
