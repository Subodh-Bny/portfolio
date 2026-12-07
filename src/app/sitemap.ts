import type { MetadataRoute } from "next";
import { projects } from "@/classic/constants/projects";
import { site } from "@/classic/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    "/classic",
    "/classic/projects",
    "/classic/about",
    ...projects.map((p) => `/classic/projects/${p.slug}`),
  ];
  return paths.map((path) => ({ url: `${site.url}${path}` }));
}
