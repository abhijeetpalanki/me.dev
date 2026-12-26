import type { Layer, SceneContent, SceneImages, SceneJob } from "../scene/types";
import playShirty from "../assets/projects/play-shirty.webp";
import playSponsorRadar from "../assets/projects/play-sponsor-radar.webp";
import stillKiosk from "../assets/stills/kiosk.webp";
import stillLaptop from "../assets/stills/laptop.webp";
import stillPhone from "../assets/stills/phone.webp";
import stillShirty from "../assets/stills/shirty.webp";

// Keep this file in step with the resume and LinkedIn. LinkedIn decides titles, employers and dates.

export const NAME = "Abhijeet Palanki";
export const HEADLINE_TITLE = "Lead Technology Architect";
export const HERO_CONTENT =
  "Most of my work is making sure an order goes through on the first tap. The rest is finding out why it didn't.";

export const RESUME = { href: "/resume.pdf", filename: "Abhijeet Palanki Resume.pdf" } as const;

export const SCENE_IMAGES: SceneImages = { sponsorRadar: playSponsorRadar, shirty: playShirty };

export const LAYERS: readonly { id: Layer; name: string; text: string }[] = [
  {
    id: "screen",
    name: "Screen",
    text: "What people touch. Next.js on the web, React Native on the phone.",
  },
  { id: "components", name: "Components", text: "The menu, the cart, the button." },
  { id: "core", name: "Core", text: "The logic underneath, in TypeScript." },
];

export interface Project {
  id: string;
  name: string;
  tagline: string;
  description: string;
  technologies: readonly string[];
  live?: string;
  repo: string;
  /** What visitors can do with it in the 3D scene. The order of PROJECTS matches PROJECT_DEVICES. */
  play: "pages" | "puzzle" | "2048" | "shirt";
  still: string;
  stillAlt: string;
}

export const PROJECTS: readonly Project[] = [
  {
    id: "sponsor-radar",
    name: "Sponsor Radar",
    tagline: "H-1B sponsor job search",
    description:
      "Open frontend and fullstack roles at 56 companies, matched to each employer's certified H-1B filings. A GitHub Action refreshes the job boards every night.",
    technologies: ["Next.js", "TypeScript", "Node.js", "GraphQL Yoga", "DataLoader"],
    live: "https://abhijeetpalanki-sponsor-radar.netlify.app",
    repo: "https://github.com/abhijeetpalanki/sponsor-radar",
    play: "pages",
    still: stillLaptop,
    stillAlt: "Sponsor Radar's list of open roles on a laptop",
  },
  {
    id: "sumday",
    name: "Sumday",
    tagline: "Daily number puzzle",
    description:
      "Five tiles, one target, a new set every day. A TypeScript engine turns the date into puzzles, solves every one and grades how hard it is. No backend, no accounts, no network calls.",
    technologies: ["React Native", "Expo", "TypeScript", "Reanimated"],
    repo: "https://github.com/abhijeetpalanki/Sumday",
    play: "puzzle",
    still: stillPhone,
    stillAlt: "A Sumday puzzle being solved on a phone",
  },
  {
    id: "2048",
    name: "2048",
    tagline: "Animated with zero animation libraries",
    description:
      "Two nested Sass loops write every tile move as a CSS animation at build time. React only picks the class name, and CSS plays it.",
    technologies: ["React", "JavaScript", "Sass", "CSS keyframes"],
    live: "https://abhijeetpalanki-2048.netlify.app/",
    repo: "https://github.com/abhijeetpalanki/2048",
    play: "2048",
    still: stillKiosk,
    stillAlt: "A game of 2048 on a kiosk",
  },
  {
    id: "shirty",
    name: "Shirty",
    tagline: "3D shirt customizer",
    description:
      "Pick a color, drop in a logo or print a design across the whole shirt, and watch it update on a lit 3D model.",
    technologies: ["React", "React Three Fiber", "Three.js", "valtio"],
    live: "https://abhijeetpalanki-shirty.netlify.app/",
    repo: "https://github.com/abhijeetpalanki/Shirty",
    play: "shirt",
    still: stillShirty,
    stillAlt: "Shirty's 3D shirt on a laptop",
  },
];

/** Something a job made smaller, drawn as a bar that shrinks. */
export interface Reduction {
  what: string;
  percent: number;
}

export type PlaceId =
  | "tropical"
  | "sams"
  | "tyler"
  | "arkansas"
  | "walmart"
  | "sponsor-radar"
  | "sumday"
  | "2048"
  | "shirty"
  | "site";

export interface Job {
  id: PlaceId;
  years: string;
  role: string;
  company: string;
  summary: string;
  /** Shown when the row is opened. All of it is on the resume. */
  details: readonly string[];
  reductions?: readonly Reduction[];
  team?: { onshore: number; offshore: number };
  /** The job's drawer in the 3D version. `length` is in years. */
  drawer: { name: string; year: string; length: number; plates?: readonly string[] };
}

export const EXPERIENCES: readonly Job[] = [
  {
    id: "tropical",
    drawer: { name: "Tropical Smoothie Cafe", year: "2026", length: 0.9 },
    years: "Feb 2026 to now",
    role: "Lead Architect",
    company: "Tropical Smoothie Cafe",
    summary:
      "Co-lead 17 engineers on the new web ordering platform: a Next.js app, a React component library and a shared TypeScript core. Reviewer on about 1,900 merged pull requests. Built Frond, the team's Claude Code plugin.",
    team: { onshore: 5, offshore: 12 },
    details: [
      "Lead the ordering experience from menu and cart to checkout, rewards and group orders.",
      "Set the quality bar: full test coverage on changed code, and before and after evidence on every fix.",
      "Run releases across dev, stage and production, with 100+ release and hotfix pull requests so far.",
      "Proposed the step-by-step refactor that was chosen over a full rewrite.",
      "Still write code: 280+ merged pull requests, second-highest of 45 contributors.",
    ],
  },
  {
    id: "sams",
    drawer: { name: "Sam's Club", year: "2024", length: 1.7 },
    years: "May 2024 to Jan 2026",
    role: "Senior Software Engineer",
    company: "Sam's Club (Walmart)",
    summary:
      "Improved rendering for 1M+ daily active users and cut regression run time by 40%. Built a generative-AI catalog tool on OpenAI and Pinecone.",
    reductions: [{ what: "Regression run time", percent: 40 }],
    details: [
      "Used Suspense, concurrent rendering, virtualization and memoization to speed up rendering.",
      "Ran Playwright, Cypress and Detox in parallel, with code coverage above 85%.",
      "Built React Native native modules and Module Federation micro-frontends.",
      "Worked with Jenkins for CI/CD and with event-driven systems.",
    ],
  },
  {
    id: "tyler",
    drawer: { name: "Tyler Technologies", year: "2020", length: 3.4 },
    years: "Dec 2020 to Apr 2024",
    role: "Senior Software Engineer",
    company: "Tyler Technologies",
    summary:
      "Improved First Contentful Paint by 25% on public portals with Next.js, and cut deployment time by 30% with Docker and Kubernetes.",
    reductions: [
      { what: "First Contentful Paint", percent: 25 },
      { what: "Deployment time", percent: 30 },
    ],
    details: [
      "Moved public portals to Next.js with server rendering and incremental regeneration, which also helped SEO.",
      "Helped build C# web APIs that other applications use.",
      "Led code reviews and mentored junior engineers.",
    ],
  },
  {
    id: "arkansas",
    drawer: { name: "Arkansas Dept. of Education", year: "2018", length: 2.4 },
    years: "Aug 2018 to Dec 2020",
    role: "Software Engineer",
    company: "Arkansas Department of Education",
    summary:
      "Reduced Time to Interactive by 30% and manual QA cycles by 25%. Added single sign-on to MySped and MyAdmin.",
    reductions: [
      { what: "Time to Interactive", percent: 30 },
      { what: "Manual QA cycles", percent: 25 },
    ],
    details: ["Built the single sign-on for both applications in C# and ASP.NET MVC."],
  },
  {
    id: "walmart",
    drawer: {
      name: "Walmart Global Tech",
      year: "2017",
      length: 1.5,
      plates: ["Angular", "TypeScript", "CI gates"],
    },
    years: "Jan 2017 to Jun 2018",
    role: "Programmer Analyst",
    company: "Walmart Global Tech",
    summary: "Built single-page Angular and TypeScript applications with coverage gates in CI.",
    details: [
      "Used ahead-of-time compilation and lazy loading.",
      "Worked with business users and vendors through acceptance testing.",
    ],
  },
];

/** Every place a skill can point to, in the order they appear on the page. */
export const PLACES: readonly { id: PlaceId; name: string; short: string }[] = [
  { id: "tropical", name: "Tropical Smoothie", short: "Tropical" },
  { id: "sams", name: "Sam's Club", short: "Sam's" },
  { id: "tyler", name: "Tyler", short: "Tyler" },
  { id: "arkansas", name: "Arkansas", short: "Arkansas" },
  { id: "walmart", name: "Walmart", short: "Walmart" },
  { id: "sponsor-radar", name: "Sponsor Radar", short: "Radar" },
  { id: "sumday", name: "Sumday", short: "Sumday" },
  { id: "2048", name: "2048", short: "2048" },
  { id: "shirty", name: "Shirty", short: "Shirty" },
  { id: "site", name: "This site", short: "Site" },
];

export interface Skill {
  name: string;
  /** Where the resume, the project or this repo shows it. Left out when none of them names a place. */
  places?: readonly PlaceId[];
}

export const SKILLS: readonly { area: string; toolkit: string; skills: readonly Skill[] }[] = [
  {
    area: "Frontend",
    toolkit: "frontend",
    skills: [
      {
        name: "React",
        places: ["tropical", "sams", "tyler", "arkansas", "2048", "shirty", "site"],
      },
      { name: "Next.js", places: ["tropical", "tyler", "sponsor-radar"] },
      { name: "React Native", places: ["tropical", "sams", "sumday"] },
      { name: "TypeScript", places: ["tropical", "walmart", "sponsor-radar", "sumday", "site"] },
      { name: "Redux Toolkit" },
      { name: "Storybook" },
      { name: "Tailwind CSS", places: ["site"] },
    ],
  },
  {
    area: "Back end",
    toolkit: "back-end",
    skills: [
      { name: "C#", places: ["tyler", "arkansas"] },
      { name: "REST API design", places: ["tropical"] },
      { name: "Event-driven systems", places: ["sams"] },
      { name: "WebSockets", places: ["tropical"] },
    ],
  },
  {
    area: "Delivery",
    toolkit: "delivery",
    skills: [
      { name: "Jenkins", places: ["sams"] },
      { name: "GitHub Actions", places: ["sponsor-radar"] },
      { name: "Bitbucket Pipelines" },
      { name: "Docker", places: ["tyler"] },
      { name: "Kubernetes", places: ["tyler"] },
    ],
  },
  {
    area: "Testing",
    toolkit: "testing",
    skills: [
      { name: "Jest" },
      { name: "React Testing Library" },
      { name: "Playwright", places: ["sams"] },
      { name: "Cypress", places: ["sams"] },
      { name: "Detox", places: ["sams"] },
      { name: "WCAG 2.2" },
      { name: "Datadog" },
    ],
  },
  {
    area: "AI",
    toolkit: "AI",
    skills: [
      { name: "Claude Code", places: ["tropical"] },
      { name: "GitHub Copilot" },
      { name: "MCP" },
      { name: "OpenAI APIs", places: ["sams"] },
    ],
  },
];

export const EDUCATION = [
  { degree: "M.S., Computer Science", school: "University of Bridgeport", year: "2016" },
  { degree: "B.Tech., Electronics and Communication", school: "SRM University", year: "2015" },
] as const;

export const CERTIFICATION = {
  name: "Claude Certified Architect - Professional (CCAR-P)",
  issuer: "Anthropic",
  date: "Nov 2026",
  url: "https://www.credly.com/badges/6058fd10-ee80-4837-be5c-43c1f97aa718/public_url",
} as const;

export const GITHUB_URL = "https://github.com/abhijeetpalanki";
export const LINKEDIN_URL = "https://www.linkedin.com/in/abhijeetpalanki/";

export const CONTACT = {
  address: "Atlanta, GA",
  phoneNo: "+1 (203) 385-2663",
  email: "ajpalanki@gmail.com",
} as const;

/** The ways to get in touch, in the order of the buttons in the last scene. */
export const CONTACT_LINKS = [
  { id: "email", name: "Email" },
  { id: "phone", name: "Call" },
  { id: "linkedin", name: "LinkedIn" },
  { id: "github", name: "GitHub" },
  { id: "resume", name: "Resume" },
] as const;

/** What the 3D sections print on their objects. */
export const SCENE_CONTENT: SceneContent = {
  jobs: [
    ...EXPERIENCES.map((job): SceneJob => ({
      name: job.drawer.name,
      years: job.drawer.year,
      length: job.drawer.length,
      team: job.team
        ? Array.from(
            { length: job.team.onshore + job.team.offshore },
            (_, i) => i < (job.team?.onshore ?? 0),
          )
        : [],
      savings: job.reductions ?? [],
      plates: job.drawer.plates ?? [],
    })),
    {
      name: "Education",
      years: EDUCATION[0].year,
      length: 1,
      team: [],
      savings: [],
      plates: ["M.S.", "B.Tech.", "CCAR-P"],
    },
  ],
  skills: SKILLS.flatMap(({ skills }, area) => skills.map(({ name }) => ({ name, area }))),
  places: PLACES,
  contacts: CONTACT_LINKS,
};
