import type { SectionId } from "@/content/site";
import type { CrewSkill, Workplace } from "@/content/skills";
import type { Told } from "@/content/told";
import type { BodyPart } from "@/world/scene.js";

/** What the words and buttons around the 3D need to know. The director changes it, React shows it. */
export interface LiveState {
  section: SectionId;
  /** The logo has become the robot. */
  awake: boolean;
  hint: string;
  zoom: BodyPart | null;
  chestOpen: boolean;
  /** Which part of the robot tells its line about Abhijeet. */
  told: Told | null;
  job: number;
  crew: { robot: number; skill: CrewSkill | null; place: Workplace | null };
  house: { view: number; drawer: number; told: string };
  story: { shown: boolean; part: number; line: number; tip: string };
  /** card: beside the picture instead of on the paper. small: the paper has no room for everything at once. near: it fills a small screen, to write on. */
  note: { shown: boolean; mode: "compact" | "write" | "thanks"; card: boolean; small: boolean; near: boolean };
  /** For a screen reader: what just happened in the picture. */
  say: string;
}

export const FIRST: LiveState = {
  section: "home",
  awake: false,
  hint: "",
  zoom: null,
  chestOpen: false,
  told: null,
  job: 0,
  crew: { robot: -1, skill: null, place: null },
  house: { view: -1, drawer: -1, told: "" },
  story: { shown: false, part: 0, line: -1, tip: "" },
  note: { shown: false, mode: "write", card: false, small: false, near: false },
  say: "",
};

/** How the window is used: a phone upright, a phone on its side, or a laptop. */
export type Frame = "tall" | "low" | "wide";
export const frameOf = (width: number, height: number): Frame => (height <= 480 && width > height ? "low" : width >= 900 && width > height ? "wide" : "tall");
