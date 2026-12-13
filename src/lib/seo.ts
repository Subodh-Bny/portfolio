import { certifications, education, experiences, site, toolkit } from "@/content/site";

/** schema.org Person for the site owner, built from the same content the world shows. */
export function personJsonLd() {
  const current = experiences.find((e) => /present/i.test(e.to));
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    jobTitle: site.role,
    description: site.description,
    url: site.url,
    image: `${site.url}/subodh-adhikari.webp`,
    email: `mailto:${site.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Kathmandu", addressCountry: "NP" },
    sameAs: [site.github, site.linkedin],
    knowsAbout: toolkit.flatMap((g) => g.items),
    ...(current && { worksFor: { "@type": "Organization", name: current.company } }),
    ...(education.length && {
      alumniOf: education.map((e) => ({ "@type": "EducationalOrganization", name: e.school })),
    }),
    ...(certifications.length && {
      hasCredential: certifications.map((c) => ({
        "@type": "EducationalOccupationalCredential",
        name: c.name,
        recognizedBy: { "@type": "Organization", name: c.issuer },
      })),
    }),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: `${site.name} · Portfolio`,
    url: site.url,
    author: { "@type": "Person", name: site.name },
  };
}

/**
 * One JSON-LD document for several entities: a single object with `@context` at the top and the
 * entities in `@graph`. (A bare array has no top-level `@context`, which trips up some readers.)
 */
export function graphJsonLd(...items: Record<string, unknown>[]) {
  return {
    "@context": "https://schema.org",
    "@graph": items.map((item) => {
      const rest = { ...item };
      delete rest["@context"];
      return rest;
    }),
  };
}

/** Serialise for a <script type="application/ld+json">, escaping `<` as the Next.js docs recommend. */
export const ldJson = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
