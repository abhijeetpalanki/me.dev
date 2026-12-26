import type { ProjectReel } from "../scene/types";
import reel2048 from "../assets/projects/play-2048.webp";
import reelShirty from "../assets/projects/play-shirty.webp";
import reelSponsorRadar from "../assets/projects/play-sponsor-radar.webp";
import reelSumday from "../assets/projects/play-sumday.webp";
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

export const LAYERS = [
  { name: "Screen", text: "What people touch. Next.js on the web, React Native on the phone." },
  { name: "Components", text: "The menu, the cart, the button." },
  { name: "Core", text: "The logic underneath, in TypeScript." },
] as const;

export interface Project {
  id: string;
  name: string;
  tagline: string;
  description: string;
  technologies: readonly string[];
  live?: string;
  repo: string;
  /** Where the project plays in the 3D scene, in the same order as PROJECT_DEVICES. */
  reel: ProjectReel;
  still: string;
  stillAlt: string;
}

export const PROJECTS: readonly Project[] = [
  {
    id: "sponsor-radar",
    name: "Sponsor Radar",
    tagline: "H-1B sponsor job search",
    description:
      "Open frontend and fullstack roles at 56 companies, matched to each employer's certified H-1B filings. A GraphQL API batches the lookups, and a GitHub Action refreshes the job boards every night.",
    technologies: ["Next.js", "TypeScript", "Node.js", "GraphQL Yoga", "DataLoader"],
    live: "https://abhijeetpalanki-sponsor-radar.netlify.app",
    repo: "https://github.com/abhijeetpalanki/sponsor-radar",
    reel: { device: "laptop", src: reelSponsorRadar, frames: 3 },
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
    reel: { device: "phone", src: reelSumday, frames: 5 },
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
    reel: { device: "kiosk", src: reel2048, frames: 5 },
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
    reel: { device: "laptop", src: reelShirty, frames: 1 },
    still: stillShirty,
    stillAlt: "Shirty's 3D shirt on a laptop",
  },
];

export interface Job {
  years: string;
  role: string;
  company: string;
  summary: string;
}

export const EXPERIENCES: readonly Job[] = [
  {
    years: "Feb 2026 to now",
    role: "Lead Architect",
    company: "Tropical Smoothie Cafe",
    summary:
      "Co-lead 17 engineers on the new web ordering platform: a Next.js app, a React component library and a shared TypeScript core. Reviewer on about 1,900 merged pull requests. Built Frond, the team's Claude Code plugin.",
  },
  {
    years: "May 2024 to Jan 2026",
    role: "Senior Software Engineer",
    company: "Sam's Club (Walmart)",
    summary:
      "Improved rendering for 1M+ daily active users and cut regression run time by 40%. Built a generative-AI catalog tool on OpenAI and Pinecone.",
  },
  {
    years: "Dec 2020 to Apr 2024",
    role: "Senior Software Engineer",
    company: "Tyler Technologies",
    summary:
      "Improved First Contentful Paint by 25% on public portals with Next.js, and cut deployment time by 30% with Docker and Kubernetes.",
  },
  {
    years: "Aug 2018 to Dec 2020",
    role: "Software Engineer",
    company: "Arkansas Department of Education",
    summary:
      "Reduced Time to Interactive by 30% and manual QA cycles by 25%. Added single sign-on to MySped and MyAdmin.",
  },
  {
    years: "Jan 2017 to Jun 2018",
    role: "Programmer Analyst",
    company: "Walmart Global Tech",
    summary: "Built single-page Angular and TypeScript applications with coverage gates in CI.",
  },
];

export const SKILLS = [
  {
    area: "Frontend",
    items: "React, Next.js, React Native, TypeScript, Redux Toolkit, Storybook, Tailwind CSS",
  },
  { area: "Back end", items: "C#, REST API design, event-driven systems, WebSockets" },
  {
    area: "Delivery",
    items: "Jenkins, GitHub Actions, Bitbucket Pipelines, Docker, Kubernetes",
  },
  {
    area: "Testing",
    items: "Jest, React Testing Library, Playwright, Cypress, Detox, WCAG 2.2, Datadog",
  },
  { area: "AI", items: "Claude Code, GitHub Copilot, MCP, OpenAI APIs" },
] as const;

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
