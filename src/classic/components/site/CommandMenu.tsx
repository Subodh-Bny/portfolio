"use client";

import { useTransitionRouter } from "next-view-transitions";
import { Command } from "cmdk";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowUpRight,
  Copy,
  FileText,
  Gamepad2,
  Github,
  House,
  Linkedin,
  Mail,
  SunMoon,
  User,
} from "lucide-react";
import { projects } from "@/classic/constants/projects";
import { site } from "@/classic/lib/site";
import { toggleTheme } from "@/classic/lib/theme";
import { copyText, toast } from "@/classic/lib/toast";

const itemClass =
  "flex cursor-pointer select-none items-center gap-3 rounded-lg px-3 py-2.5 text-[0.95rem] text-ink-muted transition-colors duration-100 data-[selected=true]:bg-surface-raised data-[selected=true]:text-ink";
const groupClass =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-ink-subtle";

export default function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useTransitionRouter();

  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };
  const go = (href: string) => run(() => router.push(href));
  const openTab = (href: string) => run(() => window.open(href, "_blank", "noopener,noreferrer"));

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-scrim/50 backdrop-blur-xs data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[14vh] z-[90] w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-2xl border bg-surface shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.97] data-[state=open]:slide-in-from-top-2 data-[state=open]:duration-200 data-[state=open]:ease-[cubic-bezier(0.16,1,0.3,1)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97] data-[state=closed]:duration-150 data-[state=closed]:ease-[cubic-bezier(0.7,0,0.84,0)]"
        >
          <Dialog.Title className="sr-only">Command menu</Dialog.Title>
          <Command loop>
            <Command.Input
              autoFocus
              placeholder="Jump to a page or run an action…"
              className="h-14 w-full border-b bg-transparent px-5 text-base text-ink outline-none placeholder:text-ink-subtle"
            />
            <Command.List data-lenis-prevent className="max-h-[min(60vh,26rem)] overflow-y-auto overscroll-contain p-2">
              <Command.Empty className="px-3 py-8 text-center text-sm text-ink-subtle">
                Nothing matches that. Try “projects” or “email”.
              </Command.Empty>

              <Command.Group heading="Pages" className={groupClass}>
                <Command.Item className={itemClass} onSelect={() => go("/classic")}>
                  <House className="h-4 w-4" aria-hidden /> Home
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => go("/classic/projects")}>
                  <FileText className="h-4 w-4" aria-hidden /> Projects
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => go("/classic/about")}>
                  <User className="h-4 w-4" aria-hidden /> About
                </Command.Item>
                <Command.Item className={itemClass} value="3D world interactive game" onSelect={() => go("/")}>
                  <Gamepad2 className="h-4 w-4" aria-hidden /> 3D world
                </Command.Item>
              </Command.Group>

              <Command.Group heading="Projects" className={groupClass}>
                {projects.map((p) => (
                  <Command.Item
                    key={p.slug}
                    value={`${p.name} ${p.tech.join(" ")}`}
                    className={itemClass}
                    onSelect={() => go(`/classic/projects/${p.slug}`)}
                  >
                    <ArrowUpRight className="h-4 w-4" aria-hidden />
                    {p.name}
                    <span className="ml-auto truncate text-xs text-ink-subtle">{p.tech.slice(0, 2).join(", ")}</span>
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="Actions" className={groupClass}>
                <Command.Item
                  className={itemClass}
                  onSelect={() =>
                    run(() => {
                      toggleTheme();
                      toast("Theme switched");
                    })
                  }
                >
                  <SunMoon className="h-4 w-4" aria-hidden /> Switch theme
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(() => copyText(site.email, "Email address copied"))}>
                  <Copy className="h-4 w-4" aria-hidden /> Copy email address
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(() => (window.location.href = `mailto:${site.email}`))}>
                  <Mail className="h-4 w-4" aria-hidden /> Write an email
                </Command.Item>
              </Command.Group>

              <Command.Group heading="Elsewhere" className={groupClass}>
                <Command.Item className={itemClass} onSelect={() => openTab(site.github)}>
                  <Github className="h-4 w-4" aria-hidden /> GitHub
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => openTab(site.linkedin)}>
                  <Linkedin className="h-4 w-4" aria-hidden /> LinkedIn
                </Command.Item>
              </Command.Group>
            </Command.List>
            <div className="flex items-center justify-between border-t px-4 py-2.5 text-xs text-ink-subtle">
              <span>
                <Kbd>↑</Kbd> <Kbd>↓</Kbd> to move, <Kbd>↵</Kbd> to open
              </span>
              <span>
                <Kbd>esc</Kbd> to close
              </span>
            </div>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border bg-surface-raised px-1.5 py-0.5 font-sans text-[0.7rem] text-ink-muted">
      {children}
    </kbd>
  );
}
