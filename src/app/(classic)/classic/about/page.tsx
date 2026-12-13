import type { Metadata } from "next";
import Image from "next/image";
import TechList from "@/classic/components/site/TechList";
import PageIntro from "@/classic/components/site/PageIntro";
import { experiences } from "@/classic/constants/experiences";
import { toolkit } from "@/classic/lib/site";

const values = [
  {
    title: "Performance is a feature",
    body: "Fast first loads, responsive interactions and no layout jumps. I measure before and after, not just by feel.",
  },
  {
    title: "Clean, maintainable code",
    body: "Small, reusable components and clear data flow, so the next change is as easy as the first one.",
  },
  {
    title: "Built for real people",
    body: "Accessible markup, clear feedback and interfaces that behave the way people expect them to.",
  },
];

export const metadata: Metadata = {
  title: "About",
  description: "Background, experience and the tools I use to build web applications.",
  alternates: { canonical: "/classic/about" },
};

export default function AboutPage() {
  const timeline = [...experiences].reverse();

  return (
    <div className="container">
      <PageIntro
        title="About me"
        lead="I build reliable, efficient and easy-to-use web applications, mostly with React, Next.js and the MERN stack."
      />

      <section className="grid items-start gap-12 md:grid-cols-[1fr_minmax(0,20rem)] md:gap-16">
        <div className="max-w-[65ch] space-y-5 text-lg leading-relaxed text-ink-muted">
          <p>
            I enjoy the whole path from a rough idea to a polished product:
            clean, maintainable code on the inside and a smooth, predictable
            experience on the outside. Most of my work is full-stack, with a
            focus on <span className="text-ink">React</span> and{" "}
            <span className="text-ink">Next.js</span>.
          </p>
          <p>
            I&apos;ve built e-commerce platforms, personal finance tools and
            content sites, including authentication systems, payment gateway
            integrations and data-heavy dashboards. I keep up with the
            ecosystem and apply what holds up in practice, so the things I ship
            stay easy to maintain.
          </p>
        </div>
        <Image
          src="/subodh-adhikari.webp"
          alt="Portrait of Subodh Adhikari"
          width={640}
          height={640}
          priority
          sizes="(min-width: 768px) 320px, 80vw"
          className="aspect-square w-full max-w-xs rounded-[2rem] object-cover md:max-w-none"
        />
      </section>

      <section aria-labelledby="values" className="mt-24 md:mt-32">
        <h2 id="values" className="text-3xl font-semibold tracking-tight md:text-5xl">
          What I care about
        </h2>
        <ul className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
          {values.map((v) => (
            <li key={v.title} className="reveal-on-scroll border-t pt-6">
              <h3 className="text-xl font-semibold tracking-tight">{v.title}</h3>
              <p className="mt-3 leading-relaxed text-ink-muted">{v.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="experience" className="mt-24 md:mt-32">
        <h2 id="experience" className="text-3xl font-semibold tracking-tight md:text-5xl">
          Experience
        </h2>
        <ol className="mt-10 border-l">
          {timeline.map((exp) => (
            <li
              key={`${exp.company}-${exp.designation}-${exp.from}`}
              className="reveal-on-scroll relative grid gap-3 pb-14 pl-8 last:pb-0 md:grid-cols-[11rem_1fr] md:gap-10 md:pl-10"
            >
              <span
                aria-hidden
                className="absolute -left-[5px] top-2 h-[9px] w-[9px] rounded-full bg-accent ring-4 ring-canvas"
              />
              <p className="pt-0.5 text-sm text-ink-subtle md:text-base">
                {exp.from} – {exp.to}
              </p>
              <div className="max-w-[65ch]">
                <h3 className="text-xl font-semibold tracking-tight md:text-2xl">
                  {exp.designation}
                </h3>
                {exp.company && <p className="mt-1 text-ink-muted">{exp.company}</p>}
                <p className="mt-4 leading-relaxed text-ink-muted">{exp.description}</p>
                <TechList items={exp.tech} className="mt-5" />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="toolkit" className="mt-24 md:mt-32">
        <h2 id="toolkit" className="text-3xl font-semibold tracking-tight md:text-5xl">
          Toolkit
        </h2>
        <dl className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {toolkit.map(({ group, items }) => (
            <div key={group}>
              <dt className="border-b pb-3 font-semibold">{group}</dt>
              <dd className="mt-4">
                <ul className="space-y-2 text-ink-muted">
                  {items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
