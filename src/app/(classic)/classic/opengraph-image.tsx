import { ImageResponse } from "next/og";
import { site } from "@/classic/lib/site";

export const alt = `${site.name}, ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#0b1220",
          color: "#e9eef5",
        }}
      >
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700, color: "#45d0e6" }}>
          Subodh<span style={{ color: "#4fd98a" }}>.</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 132, fontWeight: 700, letterSpacing: -6, lineHeight: 0.9 }}>Subodh</div>
          <div style={{ fontSize: 132, fontWeight: 700, letterSpacing: -6, lineHeight: 0.9, color: "#8d9bb0" }}>
            Adhikari
          </div>
          <div style={{ marginTop: 36, fontSize: 34, color: "#b4c0cf" }}>{site.description}</div>
        </div>
      </div>
    ),
    size
  );
}
