import GameShell from "@/components/GameShell";
import WorldSummary from "@/components/WorldSummary";
import { site } from "@/content/site";
import { graphJsonLd, ldJson, personJsonLd, websiteJsonLd } from "@/lib/seo";

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(graphJsonLd(personJsonLd(), websiteJsonLd()))} />
      {/* Readable without JS / WebGL, and for crawlers. */}
      <noscript>
        <p style={{ padding: 24 }}>
          {site.name} — {site.role}. This page is an interactive 3D world. <a href={site.classic}>Open the classic site</a>.
        </p>
      </noscript>
      <GameShell />
      <WorldSummary />
    </>
  );
}
