import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope, Unbounded } from "next/font/google";
import "./globals.css";
import { site } from "@/content/site";

const body = Manrope({ variable: "--font-body", subsets: ["latin"], display: "swap" });
const display = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: ["600", "700"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} · ${site.role}`, template: `%s · ${site.name}` },
  description: site.description,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  keywords: ["Subodh Adhikari", "frontend engineer", "React", "Next.js", "TypeScript", "Kathmandu", "Nepal", "portfolio", "3D portfolio"],
  alternates: { canonical: "/" },
  openGraph: { title: site.name, description: site.description, type: "profile", siteName: site.name, url: "/", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#070b1f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
