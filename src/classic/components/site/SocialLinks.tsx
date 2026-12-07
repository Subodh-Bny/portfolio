import { Github, Linkedin, Mail } from "lucide-react";
import { cn } from "@/classic/lib/utils";
import { site } from "@/classic/lib/site";

const items = [
  { label: "GitHub", href: site.github, icon: Github, external: true },
  { label: "LinkedIn", href: site.linkedin, icon: Linkedin, external: true },
  { label: "Email", href: `mailto:${site.email}`, icon: Mail, external: false },
];

export default function SocialLinks({ className }: { className?: string }) {
  return (
    <ul className={cn("flex items-center gap-1", className)}>
      {items.map(({ label, href, icon: Icon, external }) => (
        <li key={label}>
          <a
            href={href}
            aria-label={label}
            title={label}
            {...(external && { target: "_blank", rel: "noopener noreferrer" })}
            className="grid h-10 w-10 place-items-center rounded-full text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
          >
            <Icon className="h-5 w-5" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
