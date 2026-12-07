import { Link } from "next-view-transitions";
import { experiences } from "@/classic/constants/experiences";
import { toolkit } from "@/classic/lib/site";

export default function NowAndToolkit() {
  const current = experiences[experiences.length - 1];

  return (
    <section aria-label="Current role and toolkit" className="container mt-28 md:mt-40">
      <div className="grid gap-14 rounded-[2rem] bg-surface p-6 sm:p-10 md:grid-cols-[1fr_1.3fr] md:gap-16 md:p-14">
        <div className="reveal-on-scroll">
          <h2 className="text-sm font-medium text-accent">Right now</h2>
          <p className="mt-4 text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
            {current.designation} at {current.company}
          </p>
          <p className="mt-2 text-ink-subtle">
            Since {current.from}
          </p>
          <p className="mt-6 max-w-md leading-relaxed text-ink-muted">
            Building internal tools: dashboards, lead and task management, and
            knowledge platforms, with React, Material UI and React Query.
          </p>
          <Link href="/classic/about" className="link-underline mt-8 inline-block font-medium">
            Experience and background
          </Link>
        </div>

        <div className="reveal-on-scroll">
          <h2 className="text-sm font-medium text-accent">Toolkit</h2>
          <dl className="mt-4 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {toolkit.map(({ group, items }) => (
              <div key={group}>
                <dt className="border-b pb-2 font-semibold">{group}</dt>
                <dd className="mt-3">
                  <ul className="space-y-1.5 text-ink-muted">
                    {items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
