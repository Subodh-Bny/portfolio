import type { Metadata } from "next";
import { Link } from "next-view-transitions";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Github, Globe } from "lucide-react";
import TechList from "@/classic/components/site/TechList";
import { getProject, projects } from "@/classic/constants/projects";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return {
    title: project.name,
    description: project.summary,
    alternates: { canonical: `/classic/projects/${project.slug}` },
    openGraph: { title: project.name, description: project.summary, images: [project.image.src] },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const index = projects.indexOf(project);
  const next = projects[(index + 1) % projects.length];

  return (
    <article>
      <div aria-hidden className="reading-progress fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-accent" />

      <div className="container">
        <Link
          href="/classic/projects"
          className="group mt-8 inline-flex items-center gap-2 text-ink-muted transition-colors hover:text-ink md:mt-12"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
          All projects
        </Link>

        <header className="pb-12 pt-8 md:pb-16 md:pt-10">
          <h1 className="reveal-in text-5xl font-bold tracking-[-0.04em] md:text-8xl">{project.name}</h1>
          <p className="reveal-in mt-5 max-w-2xl text-xl leading-relaxed text-ink-muted md:text-2xl" style={{ "--i": 1 } as React.CSSProperties}>
            {project.summary}
          </p>

          <div className="reveal-in mt-10 flex flex-wrap gap-3" style={{ "--i": 2 } as React.CSSProperties}>
            {project.live && (
              <a
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 font-medium text-accent-on hover:opacity-90"
              >
                <Globe className="h-4 w-4" aria-hidden />
                Visit live site
              </a>
            )}
            {project.source && (
              <a
                href={project.source}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex h-12 items-center gap-2 rounded-full border border-ink-subtle/50 px-6 font-medium hover:border-ink hover:bg-surface-raised"
              >
                <Github className="h-4 w-4" aria-hidden />
                View source
              </a>
            )}
          </div>
        </header>
      </div>

      <div className="container">
        <div
          data-vt
          style={{ viewTransitionName: `shot-${project.slug}` }}
          className="rounded-[2rem] bg-surface p-2.5 md:p-5"
        >
          <Image
            src={project.image.src}
            alt={project.image.alt}
            width={project.image.width}
            height={project.image.height}
            priority
            sizes="(min-width: 1200px) 1160px, 94vw"
            className="h-auto w-full rounded-[1.4rem] border"
          />
        </div>

        <div className="mt-16 grid gap-14 md:mt-24 md:grid-cols-[14rem_1fr] md:gap-20">
          <aside className="space-y-8 md:sticky md:top-[calc(var(--header-h)+2rem)] md:self-start">
            <div>
              <h2 className="text-sm font-medium text-ink-subtle">Stack</h2>
              <TechList items={project.tech} className="mt-3" />
            </div>
            {(project.live || project.source) && (
              <div>
                <h2 className="text-sm font-medium text-ink-subtle">Links</h2>
                <ul className="mt-3 space-y-2">
                  {project.live && (
                    <li>
                      <a href={project.live} target="_blank" rel="noopener noreferrer" className="link-underline break-all text-accent">
                        {new URL(project.live).host}
                      </a>
                    </li>
                  )}
                  {project.source && (
                    <li>
                      <a href={project.source} target="_blank" rel="noopener noreferrer" className="link-underline text-accent">
                        Source on GitHub
                      </a>
                    </li>
                  )}
                </ul>
              </div>
            )}
          </aside>

          <div className="max-w-[65ch]">
            <h2 className="text-3xl font-semibold tracking-tight">Overview</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-muted">{project.description}</p>

            <h2 className="mt-14 text-3xl font-semibold tracking-tight">What I built</h2>
            <ul className="mt-6 divide-y border-y">
              {project.highlights.map((h) => (
                <li key={h} className="flex gap-4 py-4 text-lg text-ink-muted">
                  <span aria-hidden className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-signal" />
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {next.slug !== project.slug && (
          <Link
            href={`/classic/projects/${next.slug}`}
            className="group mt-24 flex items-end justify-between gap-6 border-t pt-10 md:mt-32"
          >
            <span>
              <span className="block text-ink-subtle">Next project</span>
              <span className="mt-2 block text-4xl font-semibold tracking-[-0.03em] transition-colors group-hover:text-accent md:text-6xl">
                {next.name}
              </span>
            </span>
            <ArrowRight className="mb-2 h-8 w-8 shrink-0 text-ink-subtle transition-[transform,color] duration-300 ease-out group-hover:translate-x-1 group-hover:text-accent md:h-10 md:w-10" aria-hidden />
          </Link>
        )}
      </div>
    </article>
  );
}
