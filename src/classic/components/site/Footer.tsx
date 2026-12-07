import { Mail } from "lucide-react";
import { cacheLife } from "next/cache";
import { site } from "@/classic/lib/site";
import CopyEmail from "./CopyEmail";
import SocialLinks from "./SocialLinks";
import LocalTime from "./LocalTime";

// Cached so the page can still be prerendered; refreshed daily so the year rolls over.
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export default function Footer() {
  return (
    <footer id="contact" className="mt-28 border-t md:mt-40">
      <div className="container py-16 md:py-24">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            <h2 className="max-w-[14ch] text-4xl font-semibold leading-[1.02] tracking-[-0.03em] md:text-6xl">
              Have a project or a role in mind?
            </h2>
            <p className="mt-5 max-w-md text-lg text-ink-muted">
              Send me a note about what you&apos;re building. I usually reply
              within a day or two.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <a
              href={`mailto:${site.email}`}
              className="press inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 font-medium text-accent-on hover:opacity-90"
            >
              <Mail className="h-4 w-4" aria-hidden />
              Email me
            </a>
            <CopyEmail email={site.email} />
          </div>
        </div>
        <div className="mt-20 flex flex-col-reverse items-start justify-between gap-6 border-t pt-8 text-sm text-ink-subtle sm:flex-row sm:items-center">
          <p>© <CopyrightYear /> {site.name}</p>
          <LocalTime timeZone={site.timeZone} />
          <SocialLinks className="-ml-2.5 sm:ml-0" />
        </div>
      </div>
    </footer>
  );
}
