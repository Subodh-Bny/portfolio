import type { Metadata } from "next";
import { Link } from "next-view-transitions";
import { ArrowUpRight } from "lucide-react";
import HeroWeb from "@/classic/components/home/HeroWeb";
import SelectedWork from "@/classic/components/home/SelectedWork";
import NowAndToolkit from "@/classic/components/home/NowAndToolkit";

export const metadata: Metadata = { alternates: { canonical: "/classic" } };

const delay = (i: number) => ({ "--i": i }) as React.CSSProperties;

export default function Home() {
  return (
    <>
      <section className="relative -mt-[var(--header-h)] select-none overflow-hidden pt-[var(--header-h)]">
        <HeroWeb />
        <div className="container pointer-events-none relative flex min-h-[calc(100svh-var(--header-h))] flex-col justify-center py-16 [&>*]:pointer-events-auto">
          <h1 className="w-fit text-[clamp(3.75rem,14vw,11.5rem)] font-bold leading-[0.86] tracking-[-0.05em]">
            <span className="block overflow-hidden pb-[0.06em]">
              <span className="mask-up block">Subodh</span>
            </span>
            <span className="block overflow-hidden pb-[0.06em]">
              <span className="mask-up block text-ink-subtle" style={delay(1)}>
                Adhikari
              </span>
            </span>
          </h1>

          <p className="reveal-in mt-10 max-w-xl text-lg leading-relaxed text-ink-muted md:text-xl" style={delay(3)}>
            Frontend engineer in Nepal. I build fast, dependable web apps with
            React and Next.js, from the interface details to the APIs behind
            them.
          </p>

          <div className="reveal-in mt-10 flex w-fit flex-wrap gap-3" style={delay(4)}>
            <Link
              href="/classic/projects"
              className="press group inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 font-medium text-accent-on hover:opacity-90"
            >
              See my projects
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <a
              href="#contact"
              className="press inline-flex h-12 items-center rounded-full border border-ink-subtle/50 bg-canvas/60 px-6 font-medium backdrop-blur-xs hover:border-ink hover:bg-surface-raised"
            >
              Get in touch
            </a>
          </div>
        </div>
      </section>

      <div className="mt-12 md:mt-20">
        <SelectedWork />
        <NowAndToolkit />
      </div>
    </>
  );
}
