import type { SectionId } from "@/content/site";
import { SECTIONS } from "@/content/site";
import { JOBS } from "@/content/jobs";
import { PROJECTS, RADAR, SMALL, stepsOf, type Step } from "@/content/projects";
import { CREW, MEDAL, skillsAt, type CrewSkill, type Workplace } from "@/content/skills";
import { STORY } from "@/content/story";
import { TOLD, type Told } from "@/content/told";
import type { Stop } from "@/world/dust.js";
import type { BodyPart, Shape, Stage } from "@/world/scene.js";
import { Input } from "./input";
import { FIRST, foldOf, frameOf, isTiny, lowTop, type Fold, type Frame, type LiveState } from "./live-state";
import { isPaused, onPaused } from "./motion";
import { NoteGuide } from "./note-guide";
import { StoryGuide } from "./story-guide";
import { TourGuide } from "./tour-guide";

/** Where a finger, a pen or a mouse is, and when. */
export interface Pointer {
  x: number;
  y: number;
  t: number;
  mouse: boolean;
}
/** The window, and what words and buttons leave of it. */
export interface Room {
  w: number;
  h: number;
  frame: Frame;
  /** The line of a half open folding screen: words, faces and buttons stay off it. */
  fold: Fold;
  headBottom: number;
  dockTop: number;
  menuTop: number;
  wordsBottom: number;
  wordsLeft: number;
  cardRight: number;
}
/** broken: 3D can't run here. slow: it takes too long. missing: a part of the code didn't arrive. lost: the device took the 3D away while it ran. */
export type Trouble = "broken" | "slow" | "missing" | "lost";
interface Options {
  host: HTMLElement;
  section: SectionId;
  calm: boolean;
  typeface: string;
  /** Puts a section in the address. */
  goTo: (id: SectionId) => void;
  onReady: () => void;
  onFail: (why: Trouble) => void;
}

const SHAPE: Record<SectionId, Shape> = { home: "robot", jobs: "jobs", skills: "crew", projects: "house", about: "robot", contact: "robot" };
const ENTERS: Record<SectionId, string> = {
  home: "The robot stands in front of you",
  jobs: "Its armor becomes a staircase, one step for each job",
  skills: "It becomes a crew of six small robots, one for each kind of work",
  projects: "It opens into a house, and the robot moves in",
  about: "The robot tells the story with gold points",
  contact: "The robot wears a black jacket and a gold bow tie, and holds out a sheet of paper",
};
const LABEL: Record<SectionId, string> = {
  home: "The robot in 3D. Press Enter to change its face, and the left and right arrows to turn it.",
  jobs: "A staircase of jobs in 3D. Press the left and right arrows to climb.",
  skills: "Six small robots in 3D. Press the left and right arrows to go through the skills, and Enter to throw their cube.",
  projects: "The robot's house in 3D. Press the left and right arrows to go through the projects, and Enter to go in. In a room the arrows and numbers play, and Escape leads out.",
  about: "The robot and a story in gold points, in 3D. Press the up and down arrows to go through its parts.",
  contact: "The robot holds a sheet of paper, in 3D. Press Enter to write on it.",
};
const IN_ROOM = ["Tap a number, a sign, then a number", "Drag to turn the dish, or tap a bar", "Swipe any way to slide the tiles", "Swipe the book, or tap one on the shelf", "Tap a color, or the shirt", "Tap the pads", "Tap a pin on the map", "Drag left or right to roll the ball"];

/** A load that takes longer than this ends in the simple view, in milliseconds. */
const PATIENCE = 25_000;
/** A device that needs longer than this for the small test picture, in milliseconds, draws without a graphics chip, or with a very weak one. */
const SLOW = 2.5;
/** From the full picture down: the level of the 3D, and how sharp it is. The last two are only for devices that measured slow. */
const STEPS = [[0, 1], [0, 0.78], [1, 1], [1, 0.78], [2, 1], [2, 0.7], [2, 0.5]] as const;
/** On a slow device nothing is built in this time after the page is there, in milliseconds, so it can be read and used at once. */
const ARRIVE = 1_800;
/** How long the picture keeps moving after a touch while everything is paused, in milliseconds. */
const LIVELY = 5_000;

/**
 * Runs the 3D: it loads and builds it bit by bit, draws every frame, moves between sections, and tells React what the words should say.
 * React never touches the 3D, and this never touches the words.
 */
export class Director {
  readonly calm: boolean;
  readonly parts = STORY.length;
  stage: Stage | null = null;
  story: StoryGuide | null = null;
  note: NoteGuide | null = null;
  readonly tour: TourGuide = new TourGuide(this);
  state: LiveState;
  room: Room;

  private readonly canvas = document.createElement("canvas");
  private readonly listeners = new Set<() => void>();
  private readonly stops: (() => void)[] = [];
  private readonly touch = matchMedia("(pointer: coarse)").matches;
  private stopNames: readonly Stop[] = [];
  private names: readonly HTMLElement[] = [];
  private form: HTMLFormElement | null = null;
  private pending: { id: SectionId; at: { x: number; y: number }; part: number; frames: number } | null = null;
  private frameId = 0;
  private lastFrame = 0;
  private livelyUntil = 0;
  private calmFor = 0;
  private greeted = false;
  private alive = true;
  /** The same as stage, but from the first moment, so that leaving halfway cleans up too. */
  private making: Stage | null = null;
  private stumbles = 0;
  private warm = false;
  private sound: Promise<typeof import("@/world/sound.js")> | null = null;
  private levels: readonly { pixels: number }[] = [];
  /** Where this device is in STEPS. */
  private step = 0;
  /** It measured slow, so it gets a lighter picture, and none at all while nothing moves. */
  private slow = false;
  /** Ends the wait of a slow device. */
  private hurry: (() => void) | null = null;
  /** Someone touched the logo before the robot was built. */
  private early = false;
  /** The 3D has taken over from the drawn logo. */
  private shown = false;
  private readonly times: number[] = [];
  private skip = 30;
  private slower = 0;
  private steady = false;
  private raised = false;

  constructor(private readonly options: Options) {
    this.calm = options.calm;
    this.state = { ...FIRST, section: options.section, hint: "Getting the blocks ready" };
    this.room = this.look();
    const c = this.canvas;
    c.id = "stage";
    c.tabIndex = 0;
    c.setAttribute("role", "application");
    c.setAttribute("aria-label", LABEL[options.section]);
    options.host.append(c);
    const lost = (e: Event) => {
      e.preventDefault();
      this.fail("lost");
    };
    const away = () => document.visibilityState === "hidden" && this.rest();
    c.addEventListener("webglcontextlost", lost);
    document.addEventListener("visibilitychange", away);
    this.stops.push(
      () => c.removeEventListener("webglcontextlost", lost),
      () => document.removeEventListener("visibilitychange", away),
    );
    void this.load();
  }

  // ---------- what React sees
  subscribe = (tell: () => void): (() => void) => {
    this.listeners.add(tell);
    return () => void this.listeners.delete(tell);
  };
  snapshot = (): LiveState => this.state;
  set(change: Partial<LiveState>): void {
    this.state = { ...this.state, ...change };
    this.listeners.forEach((tell) => tell());
  }
  /** With a mouse you click and drag. */
  words(text: string): string {
    return this.touch ? text : text.replace(/\bTap\b/g, "Click").replace(/\btap\b/g, "click").replace(/\bSwipe\b/g, "Drag").replace(/\bTouch\b/g, "Click");
  }

  // ---------- loading
  private async load(): Promise<void> {
    // a tab in the background draws nothing, so only the time in front of someone counts
    let left = PATIENCE;
    const slow = setInterval(() => {
      if (document.visibilityState !== "hidden" && (left -= 500) <= 0) this.fail("slow");
    }, 500);
    this.stops.push(() => clearInterval(slow));
    const code = await Promise.all([import("@/world/scene.js"), import("@/world/type.js"), Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))])]).catch(() => null);
    if (!code) return this.fail("missing");
    if (!this.alive) return;
    try {
      const [{ Stage, LEVELS }, { TYPE }] = code;
      TYPE.family = this.options.typeface;
      this.levels = LEVELS;
      const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
      const weak = memory <= 3 || (navigator.hardwareConcurrency ?? 8) <= 3;
      const stage = new Stage({
        canvas: this.canvas,
        calm: this.calm,
        lazy: true,
        level: 0,
        makeCanvas: (width, height) => Object.assign(document.createElement("canvas"), { width, height }),
        tell: (say) => this.set({ say }),
      });
      this.making = stage;
      const from = performance.now();
      const effort = await stage.effort(breathe);
      if (!this.alive) return;
      this.slow = effort > SLOW;
      this.step = effort > 2 * SLOW ? 6 : this.slow ? 5 : weak ? 4 : 0;
      stage.level = STEPS[this.step][0];
      if (this.slow) {
        // the visitor and the words come first. The time counts, so the robot still wakes when it should
        await this.arrive();
        if (!this.alive) return;
      }
      // the logo and the robot come first. The rest is made later, between frames
      while (!stage.build(5, "up")) {
        await breathe();
        if (!this.alive) return;
      }
      clearInterval(slow);
      this.stage = stage;
      this.story = new StoryGuide(stage, this);
      this.note = new NoteGuide(stage, this, this.story);
      this.listen(stage);
      this.fit();
      stage.step(1 / 60);
      const home = this.state.section === "home";
      // the first picture waits for its shaders, and the page goes on meanwhile
      const shaders = stage.compile().catch(() => undefined);
      // on a slow device the drawn logo that is there already stays until something moves
      this.shown = !(this.slow && home);
      if (this.shown) {
        await Promise.race([shaders, new Promise((r) => setTimeout(r, 4000))]);
        if (!this.alive) return;
        stage.render();
        this.options.onReady();
      }
      this.refresh();
      if (!home) this.jump(this.state.section, null);
      else if (this.slow) {
        if (this.early) stage.start();
        else stage.waitAt = Math.min((performance.now() - from) / 1000, 4);
      }
      this.frameId = requestAnimationFrame((now) => {
        this.lastFrame = now;
        this.frame(now);
      });
      this.prepare(stage).catch(() => this.fail("missing"));
    } catch (error) {
      console.error(error);
      this.fail("broken");
    }
  }
  /** Until the page has been there for a moment, or someone does something. */
  private arrive(): Promise<void> {
    const signs = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;
    return new Promise((done) => {
      const go = (e?: Event) => {
        if (e?.target === this.canvas && (e.type === "pointerdown" || e.type === "keydown")) this.early = true;
        for (const sign of signs) removeEventListener(sign, go);
        removeEventListener("load", soon);
        clearTimeout(timer);
        this.hurry = null;
        done();
      };
      let timer: ReturnType<typeof setTimeout> | undefined;
      const soon = () => (timer = setTimeout(() => go(), ARRIVE));
      for (const sign of signs) addEventListener(sign, go, { passive: true });
      if (document.readyState === "complete") soon();
      else addEventListener("load", soon);
      this.hurry = () => go();
      this.stops.push(() => go());
    });
  }
  private fail(why: Trouble): void {
    if (!this.alive) return;
    this.alive = false;
    this.options.onFail(why);
  }

  /** Fetches and makes the other sections while Home is on, so that a jump to any of them has nothing left to wait for. */
  private async prepare(stage: Stage): Promise<void> {
    const [{ About }, { STOPS }, { Contact }] = await Promise.all([import("@/world/about.js"), import("@/world/dust.js"), import("@/world/contact.js")]);
    if (!this.alive) return;
    const quiet = async () => {
      // a piece at a time, and never in the middle of a change
      do await breathe();
      while (this.alive && !this.pending && (stage.melt.on || !stage.settled || stage.curtain.on || performance.now() < this.livelyUntil - LIVELY + 250));
    };
    while (this.alive && !stage.whole) {
      await quiet();
      stage.build(4);
    }
    if (!this.alive) return;
    this.listenHouse(stage);
    const about = new About(stage, { live: true, calm: this.calm, lazy: true });
    while (this.alive && !about.prepare(4)) await quiet();
    if (!this.alive) return;
    this.stopNames = STOPS;
    this.story?.use(about);
    this.story?.attach(STOPS, this.names);
    await quiet();
    if (!this.alive) return;
    this.note?.use(new Contact(stage, { calm: this.calm }));
    this.note?.attach(this.form);
    await quiet();
    while (this.alive && !stage.readyMoves()) await quiet();
    if (!this.alive) return;
    await quiet();
    if (this.alive) await stage.compile().catch(() => undefined);
    this.warm = true;
  }
  /** Everything a section needs is made. */
  private has(id: SectionId): boolean {
    if (id === "about") return !!this.story?.about;
    if (id === "contact") return !!this.note?.contact;
    return id === "home" || id === "jobs" || !!this.stage?.whole;
  }

  // ---------- frames
  private readonly frame = (now: number): void => {
    const stage = this.stage;
    if (!this.alive || !stage) return;
    this.frameId = requestAnimationFrame(this.frame);
    const ms = now - this.lastFrame;
    this.lastFrame = now;
    try {
      this.draw(stage, now, ms);
      this.stumbles = 0;
    } catch (error) {
      // whatever went wrong, nobody should be left with a picture that stands still: it's built again
      console.error(error);
      if (++this.stumbles > 2) this.fail("lost");
    }
  };
  private draw(stage: Stage, now: number, ms: number): void {
    const seconds = Math.min(ms, 50) / 1000;
    if (this.pending && ++this.pending.frames > 1 && this.has(this.pending.id)) this.land();
    if (isTiny(innerWidth, innerHeight)) return; // the words stand there instead
    this.tour.step(ms);
    // on a slow device the drawn logo waits in place of the 3D. It wakes on time, and at once when someone does something
    if (!this.shown) {
      if (!this.held && stage.waiting && !this.pending && !stage.curtain.on && now > this.livelyUntil && !stage.waits(ms / 1000)) return;
      this.shown = true;
      stage.render();
      this.options.onReady();
    }
    if (this.held && now > this.livelyUntil && !this.pending && !stage.curtain.on) return; // paused: the picture stands still
    this.note?.step(seconds);
    stage.render();
    this.greet(stage, seconds);
    this.measureSpeed(stage, ms);
  }
  /** Once, soon after it woke up, the robot says who this is and where to start. */
  private greet(stage: Stage, seconds: number): void {
    if (this.tour.on) this.greeted = true; // the tour says it
    if (this.greeted) return;
    const home = this.state.section === "home" && stage.goal === "robot" && stage.awakeAt !== null && !this.pending;
    this.calmFor = home && stage.settled && !stage.zoom && !stage.openGoal ? this.calmFor + seconds : 0;
    if (this.calmFor < 2.2) return;
    this.greeted = true;
    stage.speak(this.words("Meet Abhijeet Palanki,\nfrontend tech lead.\nStart with Jobs, or tap me."), 10);
    this.set({ say: "The robot waves and holds up a board: Meet Abhijeet Palanki, frontend tech lead. Start with Jobs." });
  }
  /** Steps the quality down on a slow device, and only when that helps. Back up when it keeps up again. */
  private measureSpeed(stage: Stage, ms: number): void {
    if (ms >= 1500) return;
    if (this.skip > 0) {
      this.skip--;
      return;
    }
    this.times.push(ms);
    if (this.times.length > 300) this.times.shift();
    if (this.state.section === "skills" && this.times.length > 20 && this.times.length % 30 === 0) {
      const near = this.times.slice(-60);
      stage.tellSpeed((1000 * near.length) / near.reduce((a, b) => a + b, 0));
    }
    const count = this.times.length;
    // a picture that takes this long needs no long look
    const crawls = count >= 8 && count < 90 && this.times.every((t) => t > 90);
    if (this.steady || !((this.warm && count >= 90) || crawls)) return;
    const typical = [...this.times].sort((a, b) => a - b)[count >> 1];
    if (typical < 21) {
      if (count < 300) return;
      // it keeps up. Where that means no rebuilding, it gets one step of its sharpness back
      const higher = STEPS[this.step - 1];
      if (typical < 17.6 && higher?.[0] === stage.level && !this.raised) this.take(stage, this.step - 1);
      else this.steady = true;
      return;
    }
    if (this.slower && typical > this.slower * 0.92 && !crawls) {
      this.steady = true; // a lower quality no longer helps: the screen itself is slow
      return;
    }
    if (!stage.settled || stage.change || stage.melt.on || stage.curtain.on) return; // not while pieces are on their way
    this.slower = typical;
    if (this.step > 0 && this.step < STEPS.length - 1 && this.slow) this.raised = true;
    let next = this.step + 1;
    if (crawls) next = STEPS.length - 1;
    else if (STEPS[next]?.[1] !== 1 && devicePixelRatio <= 1.2 && !this.slow) next++;
    if (next >= STEPS.length || (next > 5 && !crawls && !this.slow)) this.steady = true;
    else this.take(stage, next);
  }
  private take(stage: Stage, step: number): void {
    this.step = step;
    if (step >= 5) this.slow = true;
    if (stage.level !== STEPS[step][0]) stage.setLevel(STEPS[step][0]);
    this.fit();
    this.times.length = 0;
    this.skip = 20;
  }
  /** Everything that moves by itself is on hold. */
  get held(): boolean {
    return isPaused();
  }
  /** Someone does something, so the picture answers even while it is paused. */
  stir(): void {
    this.livelyUntil = performance.now() + LIVELY;
    if (this.stage) this.stage.idle = 0;
  }

  // ---------- room
  private look(): Room {
    const w = innerWidth;
    const h = innerHeight;
    const at = (selector: string) => {
      const r = document.querySelector(selector)?.getBoundingClientRect();
      return r && r.height > 0 ? r : null;
    };
    const menuTop = at(".menu")?.top ?? h - 60;
    const fold = foldOf();
    const frame = frameOf(w, h, fold);
    const hintTop = at(".hint-row")?.top ?? menuTop - 30;
    return {
      w,
      h,
      frame,
      fold,
      headBottom: at(".head")?.bottom ?? 0,
      menuTop,
      dockTop: frame === "low" ? hintTop : Math.min(hintTop, at(frame === "tall" ? ".card" : ".card.line")?.top ?? h, fold?.across ? fold.from - 10 : h),
      wordsBottom: this.room?.wordsBottom ?? h * 0.4,
      wordsLeft: this.room?.wordsLeft ?? w * 0.42,
      // on its side a phone keeps its left part for the words, whatever they are
      cardRight: Math.max(frame === "low" ? w * 0.46 : (at(".card:not(.slim)")?.right ?? 0), fold && !fold.across ? fold.to : 0),
    };
  }
  /** The words of the longest part of the story end here, so the robot never moves when a part changes. */
  setWords(left: number, bottom: number): void {
    if (Math.abs(this.room.wordsBottom - bottom) < 1 && Math.abs(this.room.wordsLeft - left) < 1) return;
    this.room = { ...this.room, wordsBottom: bottom, wordsLeft: left };
    this.story?.fit();
  }
  /** The words or the window changed: the 3D takes the room that is left. */
  fit(): void {
    this.room = this.look();
    const stage = this.stage;
    if (!stage) return;
    const { w, h, frame, headBottom, dockTop, menuTop, cardRight } = this.room;
    if (isTiny(w, h)) return;
    stage.least = this.tour.on ? 0.24 : 0.4;
    const pixels = Math.min(devicePixelRatio || 1, this.levels[stage.level]?.pixels ?? 2) * STEPS[this.step][1];
    if (stage.w !== w || stage.h !== h || this.canvas.width !== Math.floor(w * pixels)) stage.resize(w, h, pixels);
    if (this.note?.here) this.note.fit();
    else if (this.story?.here) this.story.fit();
    // the crew's top head fills the middle, where a small header ends right over it
    else if (frame === "tall") stage.setRoom(headBottom - (this.state.section === "skills" && h <= 620 ? -16 : this.state.section === "projects" && h <= 620 ? -13 : 6), h - dockTop + 4);
    // the robot's sign hangs at the top of a room, so there it stays below the buttons
    else if (frame === "low") stage.setRoom(this.state.section === "projects" ? 42 : lowTop(w), h - menuTop + 6, cardRight);
    else stage.setRoom(24, h - dockTop + 6, cardRight);
    this.fitSign(stage);
  }
  /** The robot's board stays clear of the name, the links, the buttons and the list of parts, at any size of the window or the letters. */
  private fitSign(stage: Stage): void {
    const { w, headBottom, fold } = this.room;
    const start = fold && !fold.across ? fold.to : 0; // never over the line of a half open screen
    const at = (selector: string) => {
      const r = document.querySelector(selector)?.getBoundingClientRect();
      return r && r.height > 0 ? r : null;
    };
    const words = [at(".name a"), at(".role"), at(".head .links li:last-child")].filter((r) => r !== null);
    const who = { right: Math.max(0, ...words.map((r) => r.right)), bottom: Math.max(0, ...words.map((r) => r.bottom)) };
    const buttons = [at(".view-switch"), at(".pause")].filter((r) => r !== null);
    const controls = { left: Math.min(w, ...buttons.map((r) => r.left)), bottom: Math.max(0, ...buttons.map((r) => r.bottom)) };
    const list = at(".near");
    const right = (list?.left ?? w) - 8;
    // between the name and the buttons there can be room up to the top of the window
    const gap = { left: Math.max(who.right, start) + 12, right: Math.min(right, controls.left - 12) };
    const over = gap.right - gap.left > Math.max(340, w * 0.4) ? { ...gap, top: 14 } : { left: start + 10, right, top: headBottom + 4 };
    stage.setSign(over, {
      left: [
        [Math.max(who.right, start) + 12, 10],
        [start + 14, who.bottom + 6],
      ],
      right: [
        [gap.right, 10],
        [right, controls.bottom + 6],
      ],
    });
  }
  attachNames(names: readonly HTMLElement[]): void {
    this.names = names;
    if (this.stopNames.length) this.story?.attach(this.stopNames, names);
  }
  attachForm(form: HTMLFormElement | null): void {
    this.form = form;
    this.note?.attach(form);
  }

  // ---------- from section to section
  /** The plain robot stands there, with nothing left in the air. */
  robotIsFree(): boolean {
    const s = this.stage;
    if (!s) return false;
    s.act.until = 0;
    s.openGoal = 0;
    s.tells(null);
    s.yawGoal = 0;
    s.yawSpeed = 0;
    return s.goal === "robot" && s.awakeAt !== null && !s.change && !s.melt.on && !s.melt.u && s.rise === 0 && s.ready;
  }
  /** The address changed, by the menu, a link or the Back button. at: where it was pressed. */
  go(id: SectionId, at: { x: number; y: number } | null): void {
    if (id === this.state.section) return;
    this.tour.end(); // someone else than the tour chose this
    this.jump(id, at);
  }
  /** The tour goes on to its next section, the quick way. */
  tourTo(id: SectionId): void {
    this.jump(id, null);
    this.options.goTo(id);
  }
  /** The tour left About to the visitor. Behind the curtain the robot takes the place it has there without the tour. */
  settle(part: number): void {
    this.jump("about", null, part);
  }
  /** A section was asked for, and its picture is not there yet. */
  get landing(): boolean {
    return !!this.pending;
  }
  /** The words answer at once. The picture follows in the next frames. */
  private jump(id: SectionId, at: { x: number; y: number } | null, part = this.tour.part): void {
    const { w, h } = this.room;
    this.pending = { id, at: at ?? { x: w / 2, y: h }, part, frames: 0 };
    this.show(id);
    this.stir();
    this.hurry?.();
    // someone waits for it, so what is missing is made now
    const stage = this.stage;
    if (stage && !stage.whole && (id === "skills" || id === "projects")) requestAnimationFrame(() => setTimeout(() => this.alive && stage.finish() && this.listenHouse(stage)));
  }
  private land(): void {
    const stage = this.stage;
    const jump = this.pending;
    if (!stage || !jump) return;
    this.pending = null;
    const { id, at, part } = jump;
    const shape = SHAPE[id];
    stage.hold();
    const fromHome = stage.goal === "robot" && !this.story?.busy && !this.note?.contact?.on && !stage.openGoal && !stage.zoom;
    if (!this.tour.on && fromHome && (id === "skills" || id === "projects") && !this.calm && stage.ready && stage.changes.every((c) => c.done)) {
      stage.brisk = true;
      stage.sparks.go(at.x, at.y);
      stage.become(shape);
    } else {
      stage.curtain.take(at.x, at.y);
      this.story?.drop();
      this.note?.drop();
      // the tour goes straight to the step it talks about
      const job = id === "jobs" ? this.tour.job : 0;
      stage.arrive(shape, job);
      if (job) this.set({ job });
      if (id === "about") this.story?.arrive(part);
      if (id === "contact") this.note?.arrive();
    }
    if (this.tour.on) this.tour.show();
    this.refresh();
    this.fit();
  }
  /** The words of a section, before its picture is there. */
  private show(id: SectionId): void {
    if (this.stage?.whole) this.stage.house.screen(false);
    this.canvas.setAttribute("aria-label", LABEL[id]);
    this.set({
      section: id,
      say: ENTERS[id],
      zoom: null,
      chestOpen: false,
      told: null,
      job: id === "jobs" ? 0 : this.state.job,
      crew: { robot: -1, skill: null, place: null },
      house: { view: -1, drawer: -1, told: "", built: -1 },
      ...(id === "about" ? {} : { story: { ...this.state.story, shown: false } }),
      ...(id === "contact" ? {} : { note: { ...this.state.note, shown: false } }),
    });
    this.refresh();
  }
  /** One section on or back, the long way: the robot changes in front of the visitor. */
  turn(step: number): void {
    const at = SECTIONS.findIndex((s) => s.id === this.state.section);
    const to = SECTIONS[Math.min(SECTIONS.length - 1, Math.max(0, at + Math.sign(step)))].id;
    if (to !== this.state.section) this.turnTo(to, step < 0 ? this.parts - 1 : 0);
  }
  turnTo(id: SectionId, part = 0): void {
    if (this.calm || !this.has(id) || this.dressing) this.jump(id, null);
    else {
      this.stage?.hold();
      if (this.stage) this.stage.brisk = false;
      this.become(id, part);
      this.show(id);
    }
    this.options.goTo(id);
  }
  /** Its armor is on the way to the steps, or back. Whoever turns round now goes behind the curtain, so that no two pieces meet in the air. */
  private get dressing(): boolean {
    const s = this.stage;
    return !!s && !s.change && !s.melt.on && s.shift.goal !== "logo" && s.shift.moving > 0;
  }
  private become(id: SectionId, part: number): void {
    const { story, note, stage } = this;
    if (!story || !note || !stage) return;
    if (id === "contact") return note.enter();
    if (note.leave(() => this.become(id, part))) return;
    if (id === "about") return story.enter(part);
    if (story.leave(() => this.become(id, part))) return;
    stage.become(SHAPE[id]);
    this.refresh();
  }

  // ---------- what the 3D reports
  private listen(stage: Stage): void {
    const again = () => this.refresh();
    stage.onAwake = again;
    stage.onZoom = again;
    stage.onOpen = again;
    stage.onTold = (told) => {
      this.set({ told, ...(told ? { say: `${TOLD[told].seen} ${TOLD[told].line}`.trim() } : {}) });
      this.refresh();
    };
    stage.onShape = again;
    stage.onTrip = again;
    stage.onJob = (job) => {
      const j = JOBS[job];
      this.set({ job, ...(this.state.section === "jobs" ? { say: `${j.role}, ${j.place}, ${j.dates}. ${j.text}` } : {}) });
      this.refresh();
    };
    stage.onPick = (robot, skill, place = null) => {
      const r = CREW[robot];
      const say = place ? `Hands up: who worked at ${place.place}. ${skillsAt(place.year)}` : skill && r ? `${skill.name}, ${skill.when}. ${skill.text}` : r ? `${r.name}. ${r.trait}` : "All six robots";
      this.set({ crew: { robot, skill, place }, say });
      this.refresh();
    };
    const input = new Input(this, this.canvas, stage);
    this.stops.push(() => input.stop());
    const resized = () => {
      this.stir();
      this.fit();
    };
    addEventListener("resize", resized);
    // a screen that folds or opens a little may keep the size of its window
    const bends = ["(horizontal-viewport-segments: 2)", "(vertical-viewport-segments: 2)"].map((q) => matchMedia(q));
    const bent = () => dispatchEvent(new Event("resize"));
    for (const q of bends) q.addEventListener("change", bent);
    const seen = new ResizeObserver(() => this.fit());
    for (const el of document.querySelectorAll(".head, .menu")) seen.observe(el);
    const away = onPaused(() => {
      if (this.held) stage.hold();
      else this.stir();
      if (this.held) this.livelyUntil = 0;
    });
    this.stops.push(
      () => removeEventListener("resize", resized),
      () => bends.forEach((q) => q.removeEventListener("change", bent)),
      () => seen.disconnect(),
      away,
    );
    void document.fonts.ready.then(() => {
      if (!this.alive) return;
      stage.drawLetters();
      if (stage.whole) stage.drawHouse();
    });
  }
  private heardHouse = false;
  private listenHouse(stage: Stage): void {
    if (this.heardHouse) return;
    this.heardHouse = true;
    const house = stage.house;
    stage.onVisit = (view, drawer = -1, byItself = false) => {
      const project = view === 8 ? SMALL[drawer] : PROJECTS[view];
      const told = view === 0 ? house.advice() : view === 1 ? `${RADAR.all} open roles in all.` : view > 2 && view < 8 ? house.opening(view) : "";
      this.set({ house: { view, drawer, told: this.words(told), built: -1 }, ...(project && !byItself ? { say: `${project.name}. ${project.line}` } : {}) });
      if (view >= 0 && view < 8) stage.picture(view);
      this.refresh();
    };
    house.wording = (text) => this.words(text);
    house.onSay = (said) => {
      const text = this.words(said);
      if (house.view < 0 || house.view === 8) return;
      this.set({ house: { ...this.state.house, told: text }, ...(house.showing || house.touring || this.tour.on ? {} : { say: text }) });
    };
    house.onLine = (text) => {
      if (!house.touring) this.set({ say: text });
    };
    house.onTour = () => {
      this.set({ say: "Left alone, the robot shows the projects by itself. Touch the screen or press a key to take over" });
      this.refresh();
    };
    house.onPad = (pad, byItself) => {
      if (byItself) return;
      navigator.vibrate?.(8);
      void this.play((s) => s.play(pad));
    };
    house.onWin = () => navigator.vibrate?.([12, 40, 12]);
    house.onPing = () => navigator.vibrate?.(6);
    // it doesn't play on while everything is paused, a list is open, or someone has a button picked with the keyboard
    house.hold = () => this.held || this.tour.on || this.state.house.built >= 0 || !!document.querySelector("dialog[open]") || !!document.activeElement?.matches(".card :focus-visible");
    stage.loadPicture = async (room) => {
      const { TextureLoader } = await import("three");
      return new TextureLoader().loadAsync(`${this.options.host.dataset.pictures}${room}.webp`);
    };
  }
  async play(use: (sound: typeof import("@/world/sound.js")) => void): Promise<void> {
    this.sound ??= import("@/world/sound.js");
    await this.sound.then(use).catch(() => undefined);
  }
  /** The sound stops while the page is out of sight. */
  private rest(): void {
    void this.sound?.then((s) => s.sleep()).catch(() => undefined);
  }

  /** The hint over the menu, and the few things that follow from the picture. */
  refresh(): void {
    const stage = this.stage;
    if (!stage) return;
    const awake = stage.awakeAt !== null;
    this.set({ awake, zoom: stage.zoom, chestOpen: !!stage.openGoal, hint: this.words(this.hint(stage, awake)), job: stage.goal === "jobs" ? stage.job : this.state.job });
  }
  private hint(stage: Stage, awake: boolean): string {
    const { tour } = this.state;
    if (tour) return tour.stop === this.tour.last ? "" : this.calm ? "Tap the picture for the next stop" : "Tap the picture for the next line";
    switch (this.state.section) {
      case "about":
      case "contact":
        return "";
      case "jobs":
        return this.state.job >= JOBS.length - 1 ? "Swipe right to go back down, or tap a step" : "Swipe left to climb, or tap a step";
      case "skills": {
        const { crew } = this.state;
        if (crew.robot >= 0) return "Tap it for its skills, or beside it to see all six";
        if (crew.place) return "Tap a robot to meet it";
        const trip = stage.whole ? stage.crew.trip : null;
        return trip ? (trip.bad ? "One side is cracked. Test will catch it" : "They finish the cube together") : "Flick the cube up, or tap a robot";
      }
      case "projects": {
        const touring = stage.whole && stage.house.touring;
        const { view, built } = this.state.house;
        if (built >= 0) return built < 2 ? "Tap the screen for the next step" : "Tap the screen to see the room again";
        if (view < 0) return touring ? "It'll show you around. Touch to choose" : "Tap a room, or a drawer below";
        if (view === 8) return "Tap another drawer, or the arrows";
        return touring ? "Playing by itself. Touch to take over" : IN_ROOM[view];
      }
      default:
        if (stage.goal === "logo") return "Touch the logo to meet the robot";
        if (!awake || stage.shift.goal === "logo") return "Here comes the robot";
        if (stage.told === "whole") return "Tap Whole again for a higher throw";
        if (stage.told === "hand") return "Tap its hand for a higher bounce";
        if (stage.told === "legs") return "Tap its legs for three quick ones";
        if (stage.told === "face") return "Tap its face for the next one";
        if (stage.openGoal) return "Drag to look around inside";
        return stage.zoom ? "Double tap to step back" : "Tap any part of it, or drag to turn it";
    }
  }

  // ---------- what the buttons do
  climb(step: number): void {
    this.act((s) => {
      s.hold();
      s.climb(step);
    });
  }
  choose(robot: number, skill: CrewSkill | null = null): void {
    this.act((s) => s.choose(robot, skill));
  }
  showMedal(): void {
    this.choose(MEDAL.robot, MEDAL);
  }
  gather(place: Workplace | null): void {
    this.act((s) => s.gather(place));
  }
  visit(view: number, drawer = -1): void {
    this.act((s) => s.visit(view, drawer));
  }
  /** The next project, or the one before: first the rooms, then the drawers. */
  along(step: number): void {
    this.act((s) => {
      const { view, drawer } = s.house;
      const all = PROJECTS.length + SMALL.length;
      const at = view < 0 ? (step > 0 ? -1 : all) : view === 8 ? 8 + drawer : view;
      const to = (at + step + all) % all;
      if (to < 8) s.visit(to);
      else s.visit(8, to - 8);
    });
  }
  /** How the project of this room was built. Empty where that isn't told. */
  get steps(): readonly Step[] {
    const project = PROJECTS[this.stage?.house.view ?? -1];
    return project ? stepsOf(project) : [];
  }
  /** Tells how the project of this room was built, one step at a time, with a drawing. -1 and the one after the last lead back to the room. */
  tellBuilt(step: number): void {
    this.act((s) => {
      const { steps } = this;
      if (!s.whole || !steps.length) return;
      const built = step >= 0 && step < steps.length ? step : -1;
      s.house.screen(built >= 0, built);
      this.set({ house: { ...this.state.house, built }, say: built < 0 ? "Back in the room" : `${steps[built].title}. ${steps[built].text}` });
    });
  }
  /** Rolls down a picture of the live project. True when there is one, so the link can wait for it. */
  picture(): boolean {
    const stage = this.stage;
    if (!stage?.whole || this.calm || !stage.pictures.get(stage.house.view)) return false;
    this.stir();
    stage.house.screen(true);
    return true;
  }
  /** Chooses a part of the robot: it does something, and tells its line. */
  closer(part: BodyPart | null, tells?: Told): void {
    this.act((s) => {
      if (tells === "whole" || tells === "hand" || tells === "legs") return s.plays(tells);
      if (tells !== "chest") s.toOpen(false);
      s.closer(part);
      if (tells === "chest") s.toOpen(true);
      if (tells !== "face") return;
      s.tells("face");
      s.nextFace();
    });
  }
  toggleChest(): void {
    this.act((s) => {
      s.toOpen(!s.openGoal);
      if (!s.openGoal) this.set({ say: "The chest closes" });
    });
  }
  /** The robot looks at a button of the menu. */
  glance(x: number | null, y = 0): void {
    if (this.held || this.story?.here || this.note?.here || !this.stage?.whole) return;
    this.stage.glanceAt(x, y);
  }
  private act(what: (stage: Stage) => void): void {
    this.stir();
    this.stage?.hush();
    if (this.stage) what(this.stage);
    this.refresh();
  }

  stop(): void {
    this.alive = false;
    cancelAnimationFrame(this.frameId);
    this.stops.forEach((stop) => stop());
    this.rest();
    const stage = this.making;
    if (stage) {
      const dispose = (things: Iterable<unknown>) => {
        for (const thing of things) if (thing && typeof (thing as { dispose?: unknown }).dispose === "function") (thing as { dispose: () => void }).dispose();
      };
      stage.world.traverse((o) => {
        const mesh = o as { geometry?: unknown; material?: unknown };
        dispose([mesh.geometry, ...(Array.isArray(mesh.material) ? mesh.material : [mesh.material])]);
      });
      dispose(Object.values(stage.uniforms).map((u) => u.value));
      stage.renderer.dispose();
      stage.renderer.forceContextLoss();
    }
    // whoever used the keyboard on the picture goes on at the same place
    if (document.activeElement === this.canvas) document.getElementById("content")?.focus({ preventScroll: true });
    this.canvas.remove();
    this.listeners.clear();
  }
}

/** Lets the browser draw and answer before the next piece of work. */
const breathe = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
