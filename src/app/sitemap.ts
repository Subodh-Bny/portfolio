import type { MetadataRoute } from "next";
import { projects, site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const entry = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${site.url}${path}`,
    lastModified,
    changeFrequency: "monthly",
    priority,
  });
  return [
    entry("", 1),
    entry("/classic", 0.9),
    entry("/classic/about", 0.8),
    entry("/classic/projects", 0.8),
    ...projects.map((p) => entry(`/classic/projects/${p.slug}`, 0.7)),
  ];
}
