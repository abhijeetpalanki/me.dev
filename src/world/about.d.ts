import type { Stage } from "./scene.js";

export interface Beat { hint?: string }
export interface Part { key: string; title: string; hint: string; lines: readonly (readonly [text: string, beat: Beat])[] }
export const PARTS: readonly Part[];

export class About {
  constructor(stage: Stage, options?: { calm?: boolean; live?: boolean; lazy?: boolean });
  /** On the stage right now, also on the way in or out. */
  readonly on: boolean;
  readonly dir: number;
  readonly ready: boolean;
  readonly part: number;
  readonly line: number;
  /** How long the line has been told, in seconds. */
  readonly clock: number;
  readonly hint: string;
  readonly turning: boolean;
  readonly dust: { travel: number; travelGoal: number; settled: boolean };
  readonly bridge: { readonly built: number };
  /** Moves on by itself. */
  auto: boolean;
  idle: number;
  then: (() => void) | null;
  /** The parts of the height that words and buttons take, top and bottom. */
  free: [number, number];
  /** Something else covers this much of the left side, in pixels. The robot and the gold take what is right of it. */
  left: number;
  /** It stands and holds its screen, also in a wide window. */
  upright: boolean;
  /** Wide: the robot's hand stays left of this, in pixels. 0: nothing in its way. */
  reach: number;
  /** The box the gold may use on a wide screen, in pixels. */
  zone: [number, number, number, number] | null;
  onPart: ((part: number) => void) | null;
  onLine: ((part: number, line: number) => void) | null;
  onSay: ((text: string | null, stop: number) => void) | null;
  onSend: (() => void) | null;
  prepare(ms: number): boolean;
  open(part?: number, now?: boolean): void;
  close(then: () => void): void;
  leaveStage(): void;
  enter(part: number): void;
  /** Tells one line of the part it is in. */
  read(line: number): void;
  stop(stop: number): void;
  react(name: string): string;
  tap(x: number, y: number): string;
  move(x: number, y: number, down?: boolean): void;
  leave(): void;
  screen(place: string): [number, number];
  edge(): number;
  step(seconds: number): void;
}
