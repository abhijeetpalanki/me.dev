import type { SectionId } from "@/content/site";
import type { CrewSkill, Workplace } from "@/content/skills";
import type { Told } from "@/content/told";
import type { TourId } from "@/content/tour";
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
  /** built: which step of how it was built is told, -1 for none. */
  house: { view: number; drawer: number; told: string; built: number };
  story: { shown: boolean; part: number; line: number; tip: string };
  /** card: beside the picture instead of on the paper. small: the paper has no room for everything at once. near: it fills a small screen, to write on. */
  note: { shown: boolean; mode: "compact" | "write" | "thanks"; card: boolean; small: boolean; near: boolean };
  /** The one-minute tour: which stop, and which of its lines. null while nobody takes it. */
  tour: { id: TourId; stop: number; line: number; paused: boolean } | null;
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
  house: { view: -1, drawer: -1, told: "", built: -1 },
  story: { shown: false, part: 0, line: -1, tip: "" },
  note: { shown: false, mode: "write", card: false, small: false, near: false },
  tour: null,
  say: "",
};

/**
 * How the window is used. wide: the picture stands next to its card, as on a laptop, a tablet on its side or an open folding phone.
 * low: a phone on its side. tall: the card lies under the picture. The same rules stand in app/globals.css.
 */
export type Frame = "tall" | "low" | "wide";
export const frameOf = (width: number, height: number, fold: Fold = null): Frame => {
  if (height <= 480) return width >= 560 && width >= height ? "low" : "tall";
  return fold?.across === false || (width >= 900 && width >= height) || (width >= 680 && width >= height * 1.2) ? "wide" : "tall";
};
/** The line of a folding screen that's half open. across: it runs from left to right, like on a phone that stands like a small laptop. from, to: where it is, in pixels. */
export type Fold = { across: boolean; from: number; to: number } | null;
/** Only some browsers tell, and only while the screen is half open. */
export const foldOf = (): Fold => {
  const segments = (window as { viewport?: { segments?: readonly DOMRect[] | null } }).viewport?.segments;
  if (segments?.length !== 2) return null;
  const [a, b] = segments;
  return b.left >= a.right - 1 ? { across: false, from: a.right, to: b.left } : { across: true, from: a.bottom, to: b.top };
};
/** Too small for a picture and its words. The page then shows the words of the simple view, until the window grows. Not under someone who writes a note: some browsers make the window smaller for the keyboard. */
export const isTiny = (width: number, height: number): boolean => ((height < 450 && width < 560) || height < 260) && !("typing" in document.documentElement.dataset);
/** On its side a small phone has the buttons at the top right over the robot's head, so it starts under them. */
export const lowTop = (width: number): number => (width < 760 ? 40 : 10);
