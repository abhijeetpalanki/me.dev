import type { SectionId } from "./site.ts";

/** The one-minute tour: the robot leads a visitor through four stops. */
export interface TourStop {
  key: "start" | "job" | "skills" | "project" | "finish";
  /** Where in the 3D view it is told. */
  section: SectionId;
  title: string;
  lines: readonly string[];
  /** The same for the simple view, where there is no robot to point at. Without it, the lines are the same. */
  plain?: readonly string[];
}
export const TOUR_NAME = "One-minute tour";
export const TOUR_BUTTON = "Take the one-minute tour";
export const TOUR: readonly TourStop[] = [
  { key: "start", section: "home", title: TOUR_NAME, lines: ["Here’s my work in one minute."] },
  {
    key: "job",
    section: "jobs",
    title: "Best job",
    lines: ["I’m the only onshore tech lead at Tropical Smoothie Cafe, leading 12 offshore engineers.", "We build the web, app and kiosk ordering for nearly 1,800 cafes."],
  },
  {
    key: "skills",
    section: "skills",
    title: "Skills",
    lines: ["Each robot in this crew looks after one kind of work.", "I’ve used TypeScript at every job since 2017, and React since 2018.", "I’m a Claude Certified Architect, and I built an AI plugin that helps my team review code."],
    plain: ["I’ve used TypeScript at every job since 2017, and React since 2018.", "I’m a Claude Certified Architect, and I built an AI plugin that helps my team review code."],
  },
  {
    key: "project",
    section: "projects",
    title: "Best project",
    lines: ["This is Sponsor Radar, one of my 28 finished projects.", "It shows which companies hiring frontend engineers really sponsor visas.", "It checks 56 job boards every night, so you never wait for them."],
  },
  {
    key: "finish",
    section: "contact",
    title: "Finish",
    lines: ["My resume is one tap away, or write to me on this paper.", "You can also look around on your own."],
    plain: ["My resume is one tap away, or write to me."],
  },
];
/** The stops with a number. The first line on Home only opens the tour. */
export const STOPS = TOUR.length - 1;
/** How long a line stands, in milliseconds: three words a second, a breath after it, and a moment more where the picture changes. */
export const holdOf = (stop: number, line: number): number => 900 + TOUR[stop].lines[line].split(" ").length * 333 + (line === 0 ? 1200 : 0);
