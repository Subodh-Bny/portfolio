export const site = {
  name: "Subodh Adhikari",
  role: "Frontend Engineer",
  description:
    "Frontend engineer building fast, accessible web apps with React and Next.js.",
  email: "adhikarisubodh2003@gmail.com",
  github: "https://github.com/Subodh-Bny/",
  linkedin: "https://linkedin.com/in/subodh-adh",
  timeZone: "Asia/Kathmandu",
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
};

export const navLinks = [
  { name: "Home", href: "/classic" },
  { name: "Projects", href: "/classic/projects" },
  { name: "About", href: "/classic/about" },
];

export const toolkit = [
  { group: "Interface", items: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Material UI"] },
  { group: "Data & state", items: ["React Query", "Axios", "REST APIs"] },
  { group: "Backend", items: ["Node.js", "Express", "MongoDB"] },
  { group: "Integrations", items: ["Khalti payments", "Editor.js", "Role-based access"] },
];
