import { ImageResponse } from "next/og";
import { site } from "@/content/site";

export const alt = `${site.name} — ${site.role}. A drivable 3D portfolio.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FLAGS = ["#2f5fb3", "#f4f1ea", "#c8412b", "#3f8f4a", "#e8b04a"];

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(180deg, #0a1030 0%, #3a2f66 100%)",
          color: "#f3e6cf",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, letterSpacing: 6, opacity: 0.7 }}>
          <span>PORTFOLIO</span>
          <span>27.7172° N · 85.3240° E</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 124, fontWeight: 800, letterSpacing: 8, lineHeight: 1 }}>
            {"SUBODH".split("").map((l, i) => (
              <span key={i} style={{ display: "flex", alignItems: "center" }}>
                {l}
                {i < 5 && <span style={{ color: "#e8b04a", fontSize: 40, margin: "0 18px" }}>●</span>}
              </span>
            ))}
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 30, letterSpacing: 6, opacity: 0.85 }}>
            {`${site.role.toUpperCase()} · A DRIVABLE 3D PORTFOLIO`}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {Array.from({ length: 20 }, (_, i) => (
            <div key={i} style={{ width: 44, height: 54, background: FLAGS[i % 5], transform: `rotate(${(i % 3) - 1}deg)` }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
