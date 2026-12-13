import { certifications, education, experiences, projects, site, toolkit } from "@/content/site";

/** Plain links/buttons shared by the facts sheet. */
const pill =
  "inline-flex items-center gap-1.5 rounded-full border border-ink/20 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors hover:border-ink hover:bg-ink hover:text-paper";
const solid =
  "inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-paper transition-colors hover:bg-clay";

function H({ children }: { children: React.ReactNode }) {
  return <h3 className="border-b border-ink/10 pb-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-clay">{children}</h3>;
}

export function ResumeLink({ className = solid }: { className?: string }) {
  if (!site.resume) return null;
  return (
    <a href={site.resume} download className={className}>
      Résumé (PDF) <span aria-hidden>↓</span>
    </a>
  );
}

/**
 * "Skip to the facts": the whole CV on one compact sheet for people short on time.
 * Static content only, so it renders the same in the panel and anywhere else.
 */
export default function Facts() {
  return (
    <>
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-clay">The facts</p>
        <h2 className="mt-1 font-display text-2xl leading-tight">{site.name}</h2>
        <p className="font-mono text-xs uppercase tracking-wider text-ink/60">
          {site.role} · {site.location}
        </p>
        <p className="mt-3 text-ink/80">{site.description}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <ResumeLink />
          <a href={`mailto:${site.email}`} className={site.resume ? pill : solid}>
            Email
          </a>
          <a href={site.linkedin} target="_blank" rel="noreferrer" className={pill}>
            LinkedIn <span aria-hidden>↗</span>
          </a>
          <a href={site.github} target="_blank" rel="noreferrer" className={pill}>
            GitHub <span aria-hidden>↗</span>
          </a>
        </div>
      </div>

      <section className="space-y-3" aria-labelledby="facts-exp">
        <H>
          <span id="facts-exp">Experience</span>
        </H>
        <ol className="space-y-3">
          {experiences.map((e) => (
            <li key={e.role + e.from} className="grid grid-cols-[5.5rem_1fr] gap-3 text-sm">
              <span className="pt-0.5 font-mono text-[11px] uppercase leading-snug text-ink/55">
                {e.from}
                <br />– {e.to}
              </span>
              <div>
                <p className="font-medium leading-snug">
                  {e.role} · <span className="text-ink/70">{e.company}</span>
                </p>
                <p className="mt-0.5 text-ink/70">{e.summary}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {(education.length > 0 || certifications.length > 0) && (
        <section className="space-y-3" aria-labelledby="facts-edu">
          <H>
            <span id="facts-edu">Education{certifications.length ? " & certifications" : ""}</span>
          </H>
          <ul className="space-y-2 text-sm">
            {education.map((e) => (
              <li key={e.degree + e.school} className="grid grid-cols-[5.5rem_1fr] gap-3">
                <span className="font-mono text-[11px] uppercase text-ink/55">
                  {e.from} – {e.to}
                </span>
                <span>
                  <span className="font-medium">{e.degree}</span> · <span className="text-ink/70">{e.school}</span>
                  {e.note && <span className="block text-ink/60">{e.note}</span>}
                </span>
              </li>
            ))}
            {certifications.map((c) => (
              <li key={c.name} className="grid grid-cols-[5.5rem_1fr] gap-3">
                <span className="font-mono text-[11px] uppercase text-ink/55">{c.year}</span>
                <span>
                  {c.url ? (
                    <a href={c.url} target="_blank" rel="noreferrer" className="font-medium underline decoration-clay/50 underline-offset-2">
                      {c.name}
                    </a>
                  ) : (
                    <span className="font-medium">{c.name}</span>
                  )}{" "}
                  · <span className="text-ink/70">{c.issuer}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3" aria-labelledby="facts-proj">
        <H>
          <span id="facts-proj">Selected projects</span>
        </H>
        <ul className="space-y-3">
          {projects.map((p) => (
            <li key={p.slug} className="text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-medium">{p.name}</p>
                <p className="flex gap-3 font-mono text-[11px] uppercase tracking-wider">
                  {p.live && (
                    <a href={p.live} target="_blank" rel="noreferrer" className="underline decoration-clay/50 underline-offset-2 hover:text-clay">
                      Live<span className="sr-only"> site for {p.name}</span> ↗
                    </a>
                  )}
                  {p.source && (
                    <a href={p.source} target="_blank" rel="noreferrer" className="underline decoration-clay/50 underline-offset-2 hover:text-clay">
                      Code<span className="sr-only"> for {p.name}</span> ↗
                    </a>
                  )}
                </p>
              </div>
              <p className="text-ink/70">{p.summary}</p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-ink/50">{p.tech.join(" · ")}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2" aria-labelledby="facts-skills">
        <H>
          <span id="facts-skills">Skills</span>
        </H>
        <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1.5 text-sm">
          {toolkit.map((g) => (
            <div key={g.group} className="contents">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-ink/55">{g.group}</dt>
              <dd>{g.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="border-t border-ink/10 pt-4 text-sm text-ink/60">
        Prefer a regular page?{" "}
        <a href={site.classic} className="underline decoration-clay underline-offset-2">
          Open the classic site
        </a>
        .
      </p>
    </>
  );
}
