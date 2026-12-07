import { Link } from "next-view-transitions";

export default function NotFound() {
  return (
    <section className="container flex min-h-[60vh] flex-col justify-center py-20">
      <p className="text-ink-subtle">404</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight md:text-6xl">
        This page doesn&apos;t exist.
      </h1>
      <p className="mt-4 max-w-md text-ink-muted">
        The link may be broken or the page may have moved.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/classic"
          className="press inline-flex h-12 items-center rounded-full bg-accent px-6 font-medium text-accent-on hover:opacity-90"
        >
          Go home
        </Link>
        <Link
          href="/classic/projects"
          className="press inline-flex h-12 items-center rounded-full border border-ink-subtle/50 px-6 font-medium hover:bg-surface-raised"
        >
          See projects
        </Link>
      </div>
    </section>
  );
}
