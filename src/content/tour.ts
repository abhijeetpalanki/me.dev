import type { SectionId } from "./site.ts";

/** A stop of a tour: where the robot stands, and what it says there. */
export interface TourStop {
  /** What the robot shows there. lib/tour-guide.ts knows how. */
  key: "start" | "job" | "skills" | "project" | "finish" | "frond" | "catalog" | "people" | "ordering" | "speed" | "tests" | "muse" | "native" | "sumday";
  /** Where in the 3D view it is told. */
  section: SectionId;
  title: string;
  lines: readonly string[];
  /** The same for the simple view, where there is no robot to point at. Without it, the lines are the same. */
  plain?: readonly string[];
  /** In Jobs: the year of the step it stands on. */
  year?: string;
  /** In Skills: the skill that each line shows, on the robot that looks after it. */
  signs?: readonly string[];
  /** How much longer each line stands, in milliseconds, where the picture needs time to finish. */
  more?: readonly number[];
}
export interface TourPlan {
  /** The address that opens Home with this tour behind its button. */
  path: string;
  stops: readonly TourStop[];
}
export const TOUR_NAME = "One-minute tour";
export const TOUR_BUTTON = "Take the one-minute tour";

const FINISH: TourStop = {
  key: "finish",
  section: "contact",
  title: "Finish",
  lines: ["My resume is one tap away, or write to me on this paper.", "You can also look around on your own."],
  plain: ["My resume is one tap away, or write to me."],
};
const MAIN: readonly TourStop[] = [
  { key: "start", section: "home", title: TOUR_NAME, lines: ["Here’s my work in one minute."] },
  {
    key: "job",
    section: "jobs",
    title: "Best job",
    year: "2026",
    lines: ["I’m the only onshore tech lead at Tropical Smoothie Cafe, leading 12 offshore engineers.", "We build the web, app and kiosk ordering for nearly 1,800 cafes."],
  },
  {
    key: "skills",
    section: "skills",
    title: "Skills",
    lines: ["Each robot in this crew looks after one kind of work.", "I’ve used TypeScript at every job since 2017, and React since 2018.", "I’m a Claude Certified Architect, and I built an AI plugin my team uses from code to deployment."],
    plain: ["I’ve used TypeScript at every job since 2017, and React since 2018.", "I’m a Claude Certified Architect, and I built an AI plugin my team uses from code to deployment."],
  },
  {
    key: "project",
    section: "projects",
    title: "Best project",
    lines: ["This is Sponsor Radar, one of my 23 finished projects.", "It shows which companies hiring frontend engineers really sponsor visas.", "It checks 56 job boards every night, so you never wait for them."],
  },
  FINISH,
];
const BUILD: readonly TourStop[] = [
  { key: "start", section: "home", title: TOUR_NAME, lines: ["Here’s how I build with AI, in one minute."] },
  {
    key: "frond",
    section: "jobs",
    title: "Frond",
    year: "2026",
    lines: ["At Tropical Smoothie Cafe I built Frond, a Claude Code plugin that covers the work from code to deployment.", "My team uses it for stories, bugs, escaped defects and accessibility fixes."],
  },
  {
    key: "catalog",
    section: "jobs",
    title: "Catalog tool",
    year: "2024",
    lines: ["At Sam’s Club I built a product catalog tool with OpenAI and Pinecone.", "I’m also a Claude Certified Architect."],
  },
  {
    key: "people",
    section: "about",
    title: "People",
    lines: ["I like designing the answer and building it myself.", "And I like doing it right beside the people who have the problem."],
    more: [2600, 2200], // the bridge is built while the first line stands, and crossed with the second
  },
  FINISH,
];
const WEB: readonly TourStop[] = [
  { key: "start", section: "home", title: TOUR_NAME, lines: ["Here’s my frontend work, in one minute."] },
  {
    key: "ordering",
    section: "jobs",
    title: "Ordering",
    year: "2026",
    lines: ["At Tropical Smoothie Cafe I lead the ordering experience, from menu to checkout.", "One TypeScript core runs behind both web and mobile ordering.", "I’m also the team’s top code contributor."],
  },
  {
    key: "speed",
    section: "skills",
    title: "Speed",
    lines: ["At Sam’s Club I made React screens faster for more than a million people a day.", "At Tyler Technologies I moved portals to Next.js, so pages showed their first content 25% faster."],
    signs: ["React", "Next.js"],
  },
  {
    key: "tests",
    section: "skills",
    title: "Tests",
    lines: ["At Sam’s Club I cut regression test time by 40%.", "At Tropical Smoothie Cafe, changed code ships only with full test coverage."],
    signs: ["Playwright", "Jest"],
  },
  {
    key: "muse",
    section: "projects",
    title: "AbhiYourPal Originals",
    lines: ["I built AbhiYourPal Originals in Next.js for the 14 novels I’ve written.", "A 3D scene beside the text changes with the paragraph you’re reading."],
  },
  FINISH,
];
const APPS: readonly TourStop[] = [
  { key: "start", section: "home", title: TOUR_NAME, lines: ["Here’s my mobile work, in one minute."] },
  {
    key: "ordering",
    section: "jobs",
    title: "Ordering",
    year: "2026",
    lines: ["I lead mobile app and kiosk ordering at Tropical Smoothie Cafe, along with the web.", "The website and the app share one TypeScript core.", "I also coach the team on React Native performance."],
  },
  {
    key: "native",
    section: "skills",
    title: "React Native",
    lines: ["At Sam’s Club I built native iPhone and Android modules for React Native.", "I ran app tests in parallel with Detox, which helped cut regression time by 40%."],
    signs: ["React Native", "Detox"],
  },
  {
    key: "sumday",
    section: "projects",
    title: "Sumday",
    lines: ["This is Sumday, the daily number puzzle I built with Expo and React Native.", "Everyone gets the same five puzzles each day.", "It needs no account, and it collects nothing about the player."],
  },
  {
    key: "muse",
    section: "projects",
    title: "AbhiYourPal Originals",
    lines: ["This is AbhiYourPal Originals, my second Expo app: 14 novels, and they open offline.", "It keeps your place in every book, and it can read a chapter aloud."],
  },
  FINISH,
];
/** The tours. Each takes about a minute, starts on Home and ends at the resume and Contact. */
export const TOURS = {
  main: { path: "/", stops: MAIN },
  build: { path: "/tour/build", stops: BUILD },
  web: { path: "/tour/web", stops: WEB },
  apps: { path: "/tour/apps", stops: APPS },
} as const satisfies Record<string, TourPlan>;
export type TourId = keyof typeof TOURS;

/** The skills that a tour shows by name on a robot's chest. */
export const SIGNS: readonly string[] = Object.values(TOURS).flatMap(({ stops }) => (stops as readonly TourStop[]).flatMap(({ signs }) => signs ?? []));

/** The tour at an address, or null where there is none of its own. */
export const tourAt = (path: string): TourId | null => {
  const clean = path.replace(/\.html$/, "").replace(/\/+$/, "");
  return (Object.keys(TOURS) as TourId[]).find((id) => id !== "main" && TOURS[id].path === clean) ?? null;
};
/** How long a line stands, in milliseconds: three words a second, a breath after it, and a moment more where the picture changes. */
export const holdOf = ({ lines, more }: TourStop, line: number): number => 900 + lines[line].split(" ").length * 333 + (line === 0 ? 1200 : 0) + (more?.[line] ?? 0);
