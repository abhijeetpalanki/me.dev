import type { Stage } from "./scene.js";

export const SHEET: object;
export class Contact {
  constructor(stage: Stage, options?: { calm?: boolean });
  readonly on: boolean;
  readonly ready: boolean;
  readonly mode: "off" | "in" | "write" | "throw" | "thanks" | "out";
  /** The whole form doesn't fit on the sheet yet, so the sheet starts small. */
  readonly compact: boolean;
  /** The whole form and the whole head don't fit on the screen together. */
  readonly small: boolean;
  /** Someone writes: the sheet comes close enough for the whole form. */
  writing: boolean;
  /** The form lies next to the robot, not on the sheet. */
  short: boolean;
  /** What the sheet says while no form lies on it. Empty: a blank sheet. */
  words: readonly string[];
  /** Both hands stay on the sheet. */
  steady: boolean;
  /** Clears the sheet and writes its words on it. */
  blank(): void;
  /** The height the menu takes, in pixels. */
  foot: number;
  then: (() => void) | null;
  point: { x: number; y: number; t: number } | null;
  readonly motes: { mode: string; scatter(): void; step(seconds: number, sheet: object): void };
  readonly sheet: { print(paint: (pen: CanvasRenderingContext2D) => void): void };
  onReady: ((mode: "write" | "thanks") => void) | null;
  onCatch: (() => void) | null;
  onThrown: (() => void) | null;
  /** quick: the robot stands there already, so the plane is caught and open in under two seconds. */
  open(quick?: boolean): void;
  close(then: () => void): void;
  leaveStage(): void;
  throwIt(): void;
  again(): void;
  hurry(): void;
  nod(): void;
  focus(on: boolean, room?: number): void;
  typed(at?: number): void;
  tap(x: number, y: number): string;
  rect(): { x: number; y: number; w: number; h: number };
  step(seconds: number): void;
}
