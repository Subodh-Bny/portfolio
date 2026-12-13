export const site = {
  name: "Subodh Adhikari",
  role: "Frontend Engineer",
  location: "Kathmandu, Nepal",
  description:
    "Frontend engineer in Nepal building fast, dependable web apps with React and Next.js — from interface details to the APIs behind them.",
  email: "adhikarisubodh2003@gmail.com",
  github: "https://github.com/Subodh-Bny/",
  linkedin: "https://linkedin.com/in/subodh-adh",
  /** The regular, non-animated portfolio — served from this app at /classic. */
  classic: "/classic",
  /**
   * Path to a downloadable résumé in /public (e.g. "/subodh-adhikari-resume.pdf").
   * Leave empty to hide every résumé button.
   */
  resume: "/subodh-adhikari-resume.pdf" as string,
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
};

export const about = {
  intro:
    "I build reliable, efficient and easy-to-use web apps, mostly with React, Next.js and the MERN stack. I enjoy the whole path from a rough idea to a polished product.",
  body:
    "I've built e-commerce platforms, personal finance tools and content sites — including auth systems, payment gateway integrations and data-heavy dashboards. I keep up with the ecosystem and ship code the next person can maintain.",
  values: [
    { title: "Performance is a feature", text: "Fast loads, responsive interactions, no layout jumps — measured before and after." },
    { title: "Clean, maintainable code", text: "Small reusable components and a clear data flow." },
    { title: "Built for real people", text: "Accessible markup, clear feedback, behaviour people expect." },
  ],
};

export type Experience = {
  role: string;
  company: string;
  from: string;
  to: string;
  summary: string;
  tech: string[];
};

/** Newest first. */
export const experiences: Experience[] = [
  {
    role: "Jr. Frontend Engineer",
    company: "SUBISU Ltd.",
    from: "Feb 2026",
    to: "Present",
    summary:
      "Building and maintaining internal enterprise apps — dashboards, lead and task management. Reusable React + Material UI components, API integration, responsiveness and performance work, alongside backend and DevOps teams.",
    tech: ["TypeScript", "React", "MUI", "Axios", "React Query"],
  },
  {
    role: "Frontend Developer Intern",
    company: "SUBISU Ltd.",
    from: "Jul 2025",
    to: "Feb 2026",
    summary:
      "Internal systems for task management, lead management, dashboards and knowledge platforms. Role-based access control, data visualisation and Markdown-based documentation.",
    tech: ["TypeScript", "React", "MUI", "Axios", "React Query"],
  },
  {
    role: "Frontend Developer Intern",
    company: "Void Nepal Pvt. Ltd.",
    from: "May 2024",
    to: "Sep 2024",
    summary:
      "UI development with React, React Query and Next.js — performance, responsiveness, server-state management, testing and refactoring.",
    tech: ["TypeScript", "React", "Next.js", "Tailwind CSS"],
  },
];

export type Project = {
  slug: string;
  name: string;
  summary: string;
  description: string;
  highlights: string[];
  tech: string[];
  image: string;
  /** Extra screenshots (paths in /public) for the pavilion screen to cycle through. Optional. */
  images?: string[];
  live?: string;
  source?: string;
  /** Accent used for the project's pavilion in the world. */
  color: string;
};

export const projects: Project[] = [
  {
    slug: "spend-mentor",
    name: "Spend Mentor",
    summary: "Personal finance platform for budgets, savings goals and spending insights.",
    description:
      "A personal finance platform built with Next.js and MongoDB. People track expenses, manage budgets and set savings goals, and the app turns their own history into personalised recommendations and reports.",
    highlights: [
      "Expense tracking and budget management",
      "Savings goals with progress tracking",
      "Personalised insights from spending history",
      "Detailed reports and spending trends",
    ],
    tech: ["Next.js", "TypeScript", "MongoDB", "Tailwind CSS"],
    image: "/spend-mentor.webp",
    live: "https://spend-mentor.vercel.app",
    source: "https://github.com/Subodh-Bny/SpendMentor",
    color: "#e8b04a",
  },
  {
    slug: "brushstroke",
    name: "BrushStroke",
    summary: "E-commerce store for discovering and buying curated artworks.",
    description:
      "An e-commerce platform for art lovers to explore and buy curated artworks — a responsive storefront with admin-managed content and secure checkout through the Khalti payment gateway.",
    highlights: [
      "Admin-managed catalogue and content",
      "Responsive storefront for curated artworks",
      "Secure checkout with Khalti",
    ],
    tech: ["Next.js", "Node.js", "TypeScript", "MongoDB", "Khalti", "Tailwind CSS"],
    image: "/brushstroke.webp",
    source: "https://github.com/Subodh-Bny/BrushStroke",
    color: "#d9573b",
  },
  {
    slug: "personal-blog",
    name: "Personal Blog",
    summary: "Blog and portfolio site with a block-based editor.",
    description:
      "A personal blog built with Next.js, with a portfolio section alongside the writing. Editing moved from plain Markdown to Editor.js for a richer, block-based experience.",
    highlights: [
      "Blog with a built-in portfolio section",
      "Block-based editing with Editor.js",
      "Content stored in MongoDB",
    ],
    tech: ["Next.js", "TypeScript", "Editor.js", "MongoDB", "Tailwind CSS"],
    image: "/blog.webp",
    live: "https://subodh-next-blog.vercel.app",
    color: "#3d8c84",
  },
];

export type Education = {
  /** e.g. "BSc CSIT" */
  degree: string;
  school: string;
  from: string;
  to: string;
  note?: string;
};

export type Certification = { name: string; issuer: string; year: string; url?: string };

/**
 * Newest first. The Education spot in the world and the panel only appear once at least one
 * entry exists here (or in `certifications`).
 */
export const education: Education[] = [
  {
    degree: "Bachelor in Computer Application (BCA)",
    school: "Southwestern State College, Kathmandu",
    from: "Oct 2021",
    to: "Present",
  },
];
export const certifications: Certification[] = [];
export const hasEducation = () => education.length > 0 || certifications.length > 0;

export const toolkit = [
  { group: "Interface", items: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Material UI"] },
  { group: "Data & state", items: ["React Query", "Axios", "REST APIs"] },
  { group: "Backend", items: ["Node.js", "Express", "MongoDB"] },
  { group: "Integrations", items: ["Khalti", "Editor.js", "RBAC"] },
];
