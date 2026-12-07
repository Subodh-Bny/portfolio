import { Link } from "next-view-transitions";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import ProjectShot from "@/classic/components/site/ProjectShot";
import TechList from "@/classic/components/site/TechList";
import { projects } from "@/classic/constants/projects";

export default function SelectedWork() {
  const [featured, ...rest] = [...projects].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));

  return (
    <section aria-labelledby="work" className="container">
      <div className="flex items-end justify-between gap-6">
        <h2 id="work" className="text-4xl font-semibold tracking-[-0.03em] md:text-6xl">
          Selected work
        </h2>
        <Link href="/classic/projects" className="link-underline hidden pb-2 font-medium text-ink-muted hover:text-ink sm:inline">
          All projects
        </Link>
      </div>

      <Link
        href={`/classic/projects/${featured.slug}`}
        className="reveal-on-scroll group mt-12 grid items-center gap-8 md:grid-cols-[1.35fr_1fr] md:gap-14"
      >
        <ProjectShot morph project={featured} sizes="(min-width: 768px) 60vw, 92vw" />
        <div>
          <h3 className="flex items-center gap-2 text-3xl font-semibold tracking-tight md:text-4xl">
            {featured.name}
            <ArrowUpRight className="h-6 w-6 text-ink-subtle transition-[transform,color] duration-300 ease-out group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent" aria-hidden />
          </h3>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-muted">{featured.summary}</p>
          <TechList items={featured.tech} className="mt-6" />
        </div>
      </Link>

      <div className="mt-16 grid gap-14 md:mt-24 md:grid-cols-2 md:gap-10">
        {rest.map((project) => (
          <Link key={project.slug} href={`/classic/projects/${project.slug}`} className="reveal-on-scroll group block">
            <ProjectShot morph project={project} sizes="(min-width: 768px) 45vw, 92vw" />
            <h3 className="mt-6 flex items-center gap-2 text-2xl font-semibold tracking-tight">
              {project.name}
              <ArrowUpRight className="h-5 w-5 text-ink-subtle transition-[transform,color] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden />
            </h3>
            <p className="mt-2 max-w-md leading-relaxed text-ink-muted">{project.summary}</p>
          </Link>
        ))}
      </div>

      <Link href="/classic/projects" className="mt-12 inline-flex items-center gap-2 font-medium text-accent sm:hidden">
        All projects <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </section>
  );
}
