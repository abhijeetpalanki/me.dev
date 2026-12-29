import type { Texture, Vector3, WebGLRenderer, Scene, PerspectiveCamera, Ray } from "three";
import type { CrewSkill, Workplace } from "../content/skills.ts";
import type { Told } from "../content/told.ts";

export type Shape = "logo" | "robot" | "jobs" | "crew" | "house";
export type BodyPart = "face" | "chest" | "handL" | "handR" | "bootL" | "bootR";
type Hand = "wave" | "count" | "pinch" | "look" | "point" | "show" | "cheer" | "think";

export interface Crew {
  /** The robot the camera is close to, or -1. */
  pick: number;
  skill: CrewSkill | null;
  trip: { bad: boolean } | null;
  cube: { p: Vector3 };
  finger: Vector3 | null;
  grab(p: Vector3): boolean;
  drag(p: Vector3): void;
  drop(thrown: boolean): void;
  throwIt(): void;
  wobble(direction: number): void;
}

export interface House {
  /** The room the robot is in: 0 to 7, 8 for the drawers, or -1 for the whole house. */
  view: number;
  drawer: number;
  /** Playing by itself, because nobody touched anything. */
  touring: boolean;
  showing: boolean;
  idle: number;
  found: number;
  /** Where the robot is, and its flight to another room. */
  readonly bot: { readonly where: number; readonly fly: unknown };
  leaf: { held?: boolean } | null;
  hold: () => boolean;
  /** Turns "tap" into "click" on the signs in the rooms, for someone with a mouse. */
  wording: (text: string) => string;
  onSay: ((text: string) => void) | null;
  onLine: ((text: string) => void) | null;
  onTour: (() => void) | null;
  onPad: ((pad: number, byItself: boolean) => void) | null;
  onWin: (() => void) | null;
  onPing: (() => void) | null;
  advice(): string;
  opening(room: number): string;
  touch(): void;
  /** Rolls down a picture of the live project, or puts it away. */
  screen(on: boolean, step?: number): void;
  hit(ray: Ray): { what: string };
  sweep(dx: number): void;
  roll(dx: number): void;
  drag(dx: number): void;
  let(turned?: boolean): void;
  slide(direction: "left" | "right" | "up" | "down"): boolean;
  ask(bar: number): void;
  /** The board with the first hint of this room isn't needed. */
  known(room: number): void;
  /** The novel that the big book is open at. */
  readonly novel: number;
  /** Turns the big book to a novel. False while the robot can't: it isn't there yet, or a page is still turning. */
  open(novel: number): boolean;
  press(key: number): boolean;
  /** Three numbers and a target, in Sumday's room. */
  readonly sum: { readonly solved: boolean };
  /** The robot makes its own next move in the room it is in. False while it can't: it isn't there yet, or its hands are full. */
  nudge(): boolean;
  hitPad(pad: number): void;
  stamp(): void;
  along(step: number): void;
}

export interface StageOptions {
  canvas: HTMLCanvasElement;
  makeCanvas: (width: number, height: number) => HTMLCanvasElement;
  level?: number;
  calm?: boolean;
  lazy?: boolean;
  tell?: (text: string) => void;
}

export class Stage {
  /** The pictures of the live projects that are here, or null while one is on its way. */
  readonly pictures: ReadonlyMap<number, unknown>;
  /** Fetches the picture of one project, once. */
  picture(room: number): void;
  constructor(options: StageOptions);
  readonly renderer: WebGLRenderer;
  readonly world: Scene;
  readonly camera: PerspectiveCamera;
  level: number;
  readonly waiting: boolean;
  /** Seconds the logo has waited for someone. */
  waitAt: number;
  /** Milliseconds for a small, fixed picture. Works before anything is built. */
  effort(pause: () => Promise<void>): Promise<number>;
  compile(): Promise<void>;
  waits(seconds: number): boolean;
  /** The logo and the robot can be shown. */
  readonly up: boolean;
  /** All shapes are made. */
  readonly whole: boolean;
  readonly crew: Crew;
  readonly house: House;
  readonly changes: readonly { done: boolean }[];
  readonly curtain: { readonly on: boolean; take(x: number, y: number): void };
  readonly sparks: { go(x: number, y: number): void };
  readonly melt: { on: boolean; u: number };
  readonly shift: { goal: Shape; moving: number };
  readonly walker: { at: number };
  readonly settled: boolean;
  readonly ready: boolean;
  goal: Shape;
  change: { ends: readonly string[]; u: number; hurry: number; shows(name: string): boolean } | null;
  /** The next change by gold points goes faster, because someone pressed a button for it. */
  brisk: boolean;
  w: number;
  h: number;
  level: number;
  time: number;
  idle: number;
  rise: number;
  job: number;
  worn: number;
  zoom: BodyPart | null;
  openGoal: number;
  yawGoal: number;
  yawSpeed: number;
  turning: boolean;
  script: boolean;
  awakeAt: number | null;
  act: { until: number };
  uniforms: { uDress: { value: number } } & Record<string, { value: unknown }>;
  loadPicture: ((room: number) => Promise<Texture>) | null;
  onJob: ((job: number) => void) | null;
  onPick: ((robot: number, skill: CrewSkill | null, place?: Workplace | null) => void) | null;
  onTrip: ((bad: boolean) => void) | null;
  onVisit: ((view: number, drawer?: number, byItself?: boolean) => void) | null;
  onAwake: (() => void) | null;
  onZoom: (() => void) | null;
  onOpen: (() => void) | null;
  /** Which part of the robot tells its line now. */
  onTold: ((what: Told | null) => void) | null;
  told: Told | null;
  onShape: (() => void) | null;
  onAuto: ((job: number) => void) | null;
  build(ms: number, until?: "up" | "whole"): boolean;
  finish(): boolean;
  setLevel(level: number): void;
  resize(width: number, height: number, pixels: number): void;
  /** The smallest share of the window that the 3D is made to fit in. The tour's words can take more than they do elsewhere. */
  least?: number;
  setRoom(top: number, bottom: number, left?: number): void;
  /** Where the page leaves room for the robot's board, in pixels: over its head, and beside it. */
  setSign(over: { left: number; right: number; top: number }, beside: { left: readonly (readonly [end: number, top: number])[]; right: readonly (readonly [end: number, top: number])[] }): void;
  start(at?: readonly [number, number] | null): void;
  step(seconds: number): void;
  render(): void;
  become(shape: Shape): void;
  /** job: in Jobs, the step it stands on, with the armor it has by then. */
  arrive(shape: Shape, job?: number): void;
  climb(step: number, hurry?: boolean): void;
  choose(robot: number, skill?: CrewSkill | null): void;
  gather(place: Workplace | null): void;
  visit(view: number, drawer?: number): void;
  /** How long it has stood on a step with nothing to do, in seconds. */
  linger: number;
  /** A face for a while: "proud", "joyful" and so on. */
  feel(name: string, seconds?: number): void;
  closer(part: BodyPart | null): void;
  toOpen(open: boolean): void;
  /** Starts what the robot does for one of its parts. Asked for again, it does more of it. */
  plays(what: "whole" | "hand" | "legs"): void;
  /** Makes the next of the things it can do. True when all of them are there. */
  readyMoves(): boolean;
  tells(what: Told | null): void;
  turnBy(angle: number): void;
  nextFace(): string;
  gesture(hands: Partial<Record<"L" | "R", Hand>>, seconds: number): void;
  speak(text: string, seconds?: number): void;
  hush(): void;
  hold(): void;
  glanceAt(x: number | null, y?: number): void;
  ray(x: number, y: number): Ray;
  point(x: number, y: number, active?: boolean): { who?: string; hit: Vector3; part: BodyPart | null };
  readonly move: { on: boolean; want: boolean } | null;
  tap(x: number, y: number): string;
  leave(): void;
  tellSpeed(framesPerSecond: number): void;
  drawLetters(): void;
  drawHouse(): void;
  drawWords(): void;
}

export const LEVELS: readonly { name: string; pixels: number }[];
