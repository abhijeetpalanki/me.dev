import { JOBS } from "./jobs.ts";
import { CERTIFICATE } from "./site.ts";

const TSC = "Tropical Smoothie Cafe";

export interface Skill {
  name: string;
  /** The years of the jobs that used it, as on the steps in Jobs. */
  at: readonly string[];
  /** Used at every job since then. */
  since?: string;
  /** What was done with it. Empty when where it was used says it all. */
  text: string;
}
export interface CrewMember {
  name: string;
  /** What the robot is like. */
  trait: string;
  /** What kind of work it stands for, in plain words. */
  kind: string;
  big: readonly Skill[];
  also: readonly string[];
}

/** The crew of six. Each robot looks after one kind of work. */
export const CREW: readonly CrewMember[] = [
  { name: "Front", kind: "Front end and mobile", trait: "Eager. It adds the white sides", big: [
    { name: "React", at: ["2018", "2020", "2024", "2026"], since: "2018", text: "Faster screens for more than a million people a day at Sam's Club." },
    { name: "Next.js", at: ["2020", "2026"], text: "Pages showed their first content 25% faster at Tyler Technologies." },
    { name: "React Native", at: ["2024", "2026"], text: "Native iPhone and Android modules at Sam's Club." },
    { name: "TypeScript", at: ["2017", "2018", "2020", "2024", "2026"], since: "2017", text: `One shared core behind web and mobile ordering at ${TSC}.` }],
    also: ["JavaScript", "HTML5", "CSS", "Tailwind CSS", "Redux Toolkit", "RTK Query", "Storybook", "Expo", "Module Federation", "Hermes", "Angular", "RxJS", "Vue.js", "offline web apps", "jQuery", "Sass", "Three.js", "Framer Motion", "Leaflet"] },
  { name: "Back", kind: "Back end", trait: "Quiet and strong. It switches on the light inside", big: [
    { name: "Node.js", at: ["2024", "2026"], text: "The layer between the ordering apps and the services behind them." },
    { name: "REST APIs", at: ["2026"], text: "API contracts agreed with the backend team." },
    { name: "C#", at: ["2017", "2018", "2020"], text: "Single sign-on for two Arkansas Department of Education apps." }],
    also: ["Web API", "ASP.NET MVC", "GraphQL", "event-driven systems", "Kafka", "Redis", "WebSockets", "push notifications", "single sign-on", "Snowflake", "MongoDB", "Python"] },
  { name: "AI", kind: "AI", trait: "A daydreamer. It draws every gold line at once", big: [
    { name: "Claude Code", at: ["2026"], text: "Built Frond, a plugin the team uses from code to deployment." },
    { name: "MCP", at: ["2026"], text: "" },
    { name: "OpenAI APIs", at: ["2024"], text: "A generative AI catalog tool and personalization at Sam's Club." }],
    also: ["GitHub Copilot", "Pinecone", "embeddings"] },
  { name: "Test", kind: "Testing", trait: "Doubts everything. It checks all six sides", big: [
    { name: "Playwright", at: ["2024"], text: "Regression time cut by 40% at Sam's Club." },
    { name: "Jest", at: ["2018", "2020", "2024", "2026"], since: "2018", text: `Changed code at ${TSC} ships only with full test coverage.` },
    { name: "React Testing Library", at: ["2018", "2020", "2024", "2026"], since: "2018", text: "" },
    { name: "WCAG 2.2", at: ["2026"], text: "" }],
    also: ["Cypress", "Detox", "SonarCloud", "Chromatic", "Mocha", "Enzyme", "Lighthouse", "Jasmine", "Karma"] },
  { name: "Ship", kind: "Shipping", trait: "Impatient. It snaps on the gold frame", big: [
    { name: "Docker", at: ["2020"], text: "Deployment time cut by 30% at Tyler Technologies." },
    { name: "Kubernetes", at: ["2020"], text: "Deployment time cut by 30% at Tyler Technologies." },
    { name: "GitHub Actions", at: ["2020", "2024"], text: "Also refreshes Sponsor Radar's data every night." }],
    also: ["Jenkins", "Bitbucket Pipelines", "Firebase"] },
  { name: "Watch", kind: "Watching it run", trait: "Always looks at you. Its sign shows how fast this page runs", big: [
    { name: "Datadog", at: ["2026"], text: "" },
    { name: "CloudWatch", at: ["2026"], text: "" },
    { name: "Quantum Metric", at: ["2026"], text: "" }],
    also: ["Braze", "Mixpanel", "mParticle", "Sentry", "GA4", "OpenTelemetry"] },
];

const listed = (names: readonly string[]): string => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
const jobOf = (year: string) => JOBS.find((j) => j.year === year);

/** Where a skill was used, in words. */
export const whereUsed = (skill: Skill): string => {
  if (skill.since) return `At every job since ${skill.since}`;
  return `At ${listed(skill.at.map((y) => (jobOf(y)?.place ?? y).replace(" (Walmart)", "").replace(/^Arkansas/, "the Arkansas")))}`;
};

/** A skill as the crew shows it: with its robot, and what the sign on the robot's chest says. */
export interface CrewSkill extends Skill {
  robot: number;
  when: string;
  signs: readonly string[];
}
/** What the signs can say besides names. A line break splits a long one. */
const TWO_LINES: Readonly<Record<string, string>> = { "2018": "State of\nArkansas", "2026": "Tropical\nSmoothie" };
export const signOf = (year: string): string => TWO_LINES[year] ?? jobOf(year)?.short ?? year;
/** All big skills in one row, with the robot each belongs to. */
export const SKILLS: readonly CrewSkill[] = CREW.flatMap((r, robot) =>
  r.big.map((s) => ({ ...s, robot, when: whereUsed(s), signs: s.since ? [`Since\n${s.since}`] : s.at.map(signOf) })),
);
/** The gold medal on the AI robot. It is picked like a skill. */
export const MEDAL: CrewSkill = { name: CERTIFICATE.name, at: [], robot: 2, when: `Certified by ${CERTIFICATE.by}, ${CERTIFICATE.year}`, text: `The certification's short name is ${CERTIFICATE.code.replace("-", "\u2060-\u2060")}.`, signs: [CERTIFICATE.code] };

export interface Workplace {
  year: string;
  short: string;
  place: string;
  /** Which robots worked there. */
  robots: readonly number[];
}
/** The newest first, like on a resume. */
export const WORKPLACES: readonly Workplace[] = JOBS.slice(1)
  .map(({ year, short, place }) => ({ year, short, place, robots: CREW.flatMap((r, i) => (r.big.some((s) => s.at.includes(year)) ? [i] : [])) }))
  .reverse();
/** Main skills of one job that no robot shows big. */
const ONLY_THERE: Readonly<Record<string, readonly string[]>> = { "2017": ["Angular"] };
/** The main skills used at a workplace, as a sentence for a line under it. */
export const skillsAt = (year: string): string => listed([...(ONLY_THERE[year] ?? []), ...SKILLS.filter((s) => s.at.includes(year)).map((s) => s.name)]);
