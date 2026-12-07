export const projects: Project[] = [
  {
    slug: "spend-mentor",
    name: "Spend Mentor",
    summary: "Personal finance platform for budgets, savings goals and spending insights.",
    description:
      "Spend Mentor is a personal finance management platform built with Next.js and MongoDB. People track expenses, manage budgets and set savings goals, and the app turns their own history into personalised recommendations and reports.",
    highlights: [
      "Expense tracking and budget management",
      "Savings goals with progress tracking",
      "Personalised financial insights based on spending history",
      "Detailed reports and spending trends",
    ],
    tech: ["Next.js", "TypeScript", "MongoDB", "Tailwind CSS"],
    image: {
      src: "/spend-mentor.webp",
      alt: "Spend Mentor dashboard with expense and budget overview",
      width: 1148,
      height: 621,
    },
    live: "https://spend-mentor.vercel.app",
    source: "https://github.com/Subodh-Bny/SpendMentor",
    featured: true,
  },
  {
    slug: "brushstroke",
    name: "BrushStroke",
    summary: "E-commerce store for discovering and buying curated artworks.",
    description:
      "BrushStroke is an e-commerce platform for art lovers to explore and purchase curated artworks. It pairs a responsive storefront with admin-managed content and a secure checkout through the Khalti payment gateway.",
    highlights: [
      "Admin-managed catalogue and content",
      "Responsive storefront for browsing curated artworks",
      "Secure checkout with Khalti payment gateway integration",
    ],
    tech: ["Next.js", "Node.js", "TypeScript", "MongoDB", "Khalti", "Tailwind CSS"],
    image: {
      src: "/brushstroke.webp",
      alt: "BrushStroke storefront showing featured artworks",
      width: 1300,
      height: 600,
    },
    source: "https://github.com/Subodh-Bny/BrushStroke",
  },
  {
    slug: "personal-blog",
    name: "Personal Blog",
    summary: "Blog and portfolio site with a rich, block-based editor.",
    description:
      "A personal blog built with Next.js, with a portfolio section alongside the writing. Editing moved from plain Markdown to Editor.js, giving a richer, block-based writing experience.",
    highlights: [
      "Blog with a built-in portfolio section",
      "Block-based editing with Editor.js, replacing Markdown",
      "Content stored in MongoDB",
    ],
    tech: ["Next.js", "TypeScript", "Editor.js", "MongoDB", "Tailwind CSS"],
    image: {
      src: "/blog.webp",
      alt: "Personal blog home page with recent posts",
      width: 1299,
      height: 621,
    },
    live: "https://subodh-next-blog.vercel.app",
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
