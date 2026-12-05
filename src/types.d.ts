interface Experience {
  designation: string;
  from: string;
  to: string;
  description: React.ReactNode;
  tech: string[];
  company?: string;
}

interface Project {
  slug: string;
  name: string;
  summary: string;
  description: string;
  highlights: string[];
  tech: string[];
  image: { src: string; alt: string; width: number; height: number };
  live?: string;
  source?: string;
  featured?: boolean;
}
