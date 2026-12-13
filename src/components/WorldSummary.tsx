import { about, certifications, education, experiences, projects, site, toolkit } from "@/content/site";

/**
 * A plain-text version of everything placed in the 3D world. Visually hidden, but read by
 * screen readers and crawlers — the canvas itself carries no readable content.
 */
export default function WorldSummary() {
  return (
    // Hidden until keyboard focus reaches one of its links: then it shows as a readable panel,
    // so no tab stop is ever invisible.
    <section
      aria-label="Text version of the 3D portfolio"
      className="sr-only text-sm focus-within:not-sr-only focus-within:fixed focus-within:inset-4 focus-within:z-[60] focus-within:space-y-3 focus-within:overflow-auto focus-within:rounded-2xl focus-within:bg-paper focus-within:p-6 focus-within:text-ink focus-within:shadow-2xl [&_a]:underline [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-lg"
    >
      <p>
        This page is a drivable 3D island. Everything in it is also listed here and on the <a href={site.classic}>classic site</a>.
      </p>
      <h2>About</h2>
      <p>
        {site.name}, {site.role} in {site.location}. {about.intro} {about.body}
      </p>
      <h2>Experience</h2>
      <ol>
        {experiences.map((e) => (
          <li key={e.role + e.from}>
            {e.role} at {e.company}, {e.from} to {e.to}. {e.summary} Tech: {e.tech.join(", ")}.
          </li>
        ))}
      </ol>
      {(education.length > 0 || certifications.length > 0) && (
        <>
          <h2>Education and certifications</h2>
          <ul>
            {education.map((e) => (
              <li key={e.degree + e.school}>
                {e.degree}, {e.school}, {e.from} to {e.to}.
              </li>
            ))}
            {certifications.map((c) => (
              <li key={c.name}>
                {c.name}, {c.issuer}, {c.year}.
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>Projects</h2>
      <ul>
        {projects.map((p) => (
          <li key={p.slug}>
            <a href={`${site.classic}/projects/${p.slug}`}>{p.name}</a>: {p.description} Built with {p.tech.join(", ")}.
          </li>
        ))}
      </ul>
      <h2>Toolkit</h2>
      <ul>
        {toolkit.map((g) => (
          <li key={g.group}>
            {g.group}: {g.items.join(", ")}.
          </li>
        ))}
      </ul>
      <h2>Contact</h2>
      <p>
        Email <a href={`mailto:${site.email}`}>{site.email}</a>, <a href={site.github}>GitHub</a>, <a href={site.linkedin}>LinkedIn</a>.
        {site.resume && (
          <>
            {" "}
            <a href={site.resume}>Download the résumé (PDF)</a>.
          </>
        )}
      </p>
    </section>
  );
}
