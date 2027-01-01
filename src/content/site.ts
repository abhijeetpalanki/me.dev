/** The one place for the site's address. The canonical links, the share card, the sitemap and robots.txt all read it. */
export const SITE_URL = "https://abhijeetpalanki.netlify.app";

export const PERSON = {
  name: "Abhijeet Palanki",
  role: "Frontend Tech Lead",
  employer: "Tropical Smoothie Cafe",
  place: "Atlanta, Georgia",
  email: "ajpalanki@gmail.com",
  github: "https://github.com/abhijeetpalanki",
  linkedin: "https://www.linkedin.com/in/abhijeetpalanki/",
  resume: `${process.env.NEXT_PUBLIC_PREVIEW === "1" ? "." : ""}/abhijeet-palanki-resume.pdf`,
} as const;

export const CERTIFICATE = {
  name: "Claude Certified Architect - Professional",
  code: "CCAR-P",
  by: "Anthropic",
  year: "2026",
} as const;

export type SectionId = "home" | "jobs" | "skills" | "projects" | "about" | "contact";

export interface Section {
  id: SectionId;
  /** The word on the menu. */
  label: string;
  path: string;
  /** What search engines and the browser tab show. */
  title: string;
  description: string;
}

/** In the order of the menu. */
export const SECTIONS: readonly Section[] = [
  {
    id: "home",
    label: "Home",
    path: "/",
    title: "Abhijeet Palanki, Frontend Tech Lead",
    description:
      "Frontend tech lead near Atlanta, working with React, Next.js, React Native and TypeScript. Meet the robot that shows my jobs, skills and 23 projects in 3D.",
  },
  {
    id: "jobs",
    label: "Jobs",
    path: "/jobs",
    title: "Work experience",
    description:
      "Where I have worked: Tropical Smoothie Cafe, Sam's Club, Tyler Technologies, the Arkansas Department of Education and Walmart Global Tech.",
  },
  {
    id: "skills",
    label: "Skills",
    path: "/skills",
    title: "Skills",
    description:
      "React, Next.js, React Native, TypeScript, Node.js, C#, Claude Code, MCP, Playwright, Docker and more, and the jobs where I used the main ones.",
  },
  {
    id: "projects",
    label: "Projects",
    path: "/projects",
    title: "Projects",
    description:
      "23 finished projects you can open, from the number puzzle Sumday to Sponsor Radar. Eight of them can be played here, inside a robot's house.",
  },
  {
    id: "about",
    label: "About",
    path: "/about",
    title: "About",
    description:
      "How I went from a master's in Connecticut to leading web, app and kiosk ordering in Atlanta, what I do outside work, and what I want next.",
  },
  {
    id: "contact",
    label: "Contact",
    path: "/contact",
    title: "Contact",
    description: "Reach me by email, on LinkedIn or on GitHub, or read my resume.",
  },
];

const at = (path: string): Section | undefined => {
  const clean = path.replace(/(\/index)?\.html$/, "").replace(/\/+$/, "") || "/";
  return SECTIONS.find((s) => s.path === clean);
};
export const sectionOf = (path: string): Section => at(path) ?? SECTIONS[0];
export const isSection = (path: string): boolean => !!at(path);
export const section = (id: SectionId): Section => SECTIONS.find((s) => s.id === id) ?? SECTIONS[0];
