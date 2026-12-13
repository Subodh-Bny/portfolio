import type { Metadata } from "next";
import { Link } from "next-view-transitions";
import { ArrowUpRight } from "lucide-react";
import PageIntro from "@/classic/components/site/PageIntro";
import ProjectShot from "@/classic/components/site/ProjectShot";
import TechList from "@/classic/components/site/TechList";
import { projects } from "@/classic/constants/projects";

export const metadata: Metadata = {
  title: "Projects",
  description: "Web apps I've designed and built end to end with Next.js, React and MongoDB.",
  alternates: { canonical: "/classic/projects" },
};

export default function ProjectsPage() {
  return (
    <div className="container">
      <PageIntro
        title="Projects"
        lead="Things I've designed and built end to end, from the data model to the interface. Open one for the details."
      />

      <ul className="space-y-24 md:space-y-32">
        {projects.map((project, i) => (
          <li key={project.slug} className={i === 0 ? undefined : "reveal-on-scroll"}>
            <Link
              href={`/classic/projects/${project.slug}`}
              className="group grid items-center gap-8 md:grid-cols-12 md:gap-12"
            >
              <ProjectShot
                morph
                project={project}
                priority={i === 0}
                sizes="(min-width: 768px) 58vw, 92vw"
                className={i % 2 ? "md:order-2 md:col-span-7" : "md:col-span-7"}
              />
              <div className={i % 2 ? "md:order-1 md:col-span-5" : "md:col-span-5"}>
                {project.featured && <p className="mb-3 text-sm font-medium text-accent">Featured</p>}
                <h2 className="flex items-center gap-2 text-3xl font-semibold tracking-tight md:text-4xl">
                  {project.name}
                  <ArrowUpRight
                    className="h-6 w-6 text-ink-subtle transition-[transform,color] duration-300 ease-out group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent"
                    aria-hidden
                  />
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-ink-muted">{project.summary}</p>
                <TechList items={project.tech} className="mt-6" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
