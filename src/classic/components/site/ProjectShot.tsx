import Image from "next/image";
import { cn } from "@/classic/lib/utils";

export default function ProjectShot({
  project,
  sizes,
  priority,
  className,
  morph,
}: {
  project: Project;
  morph?: boolean;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div
      data-vt={morph ? "" : undefined}
      style={morph ? { viewTransitionName: `shot-${project.slug}` } : undefined}
      className={cn("overflow-hidden rounded-[1.75rem] bg-surface p-2.5 md:p-4", className)}
    >
      <div className="overflow-hidden rounded-[1.2rem] border bg-surface-raised">
        <Image
          src={project.image.src}
          alt={project.image.alt}
          width={project.image.width}
          height={project.image.height}
          sizes={sizes}
          priority={priority}
          className="aspect-[16/9] h-auto w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.025]"
        />
      </div>
    </div>
  );
}
