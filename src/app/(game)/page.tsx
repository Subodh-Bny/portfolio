import GameShell from "@/components/GameShell";
import { site } from "@/content/site";

export default function Home() {
  return (
    <>
      {/* Readable without JS / WebGL, and for crawlers. Hidden visually once the game is up. */}
      <noscript>
        <p style={{ padding: 24 }}>
          {site.name} — {site.role}. This page is an interactive 3D world. <a href={site.classic}>Open the classic site</a>.
        </p>
      </noscript>
      <GameShell />
    </>
  );
}
