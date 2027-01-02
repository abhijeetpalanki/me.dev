import { JOBS } from "@/content/jobs";
import { PROJECTS } from "@/content/projects";
import { CREW, MEDAL, SKILLS } from "@/content/skills";
import { STORY } from "@/content/story";
import { holdOf, TOURS, type TourId, type TourStop } from "@/content/tour";
import { countTour } from "./counts";
import type { Director, Pointer } from "./director";
import { setPaused } from "./motion";

const roomOf = (name: string) => PROJECTS.findIndex((p) => p.name === name);
const RADAR_ROOM = roomOf("Sponsor Radar");
const MUSE_ROOM = roomOf("AbhiYourPal Originals");
const SUMDAY_ROOM = roomOf("Sumday");
/** The robot takes this long between two moves of a puzzle, in milliseconds. */
const MOVE = 950;
/** "What I want next" in About: the bridge. */
const BRIDGE = STORY.findIndex((p) => p.key === "next");
/** The plan stands there in gold for this long before the robot builds it, in seconds. */
const PLAN = 1.7;
const skill = (name: string) => SKILLS.find((s) => s.name === name) ?? SKILLS[0];
/** The robot that looks after a skill, also one that is only named in the list on its card. */
const robotOf = (name: string) => CREW.findIndex((r) => r.big.some((s) => s.name === name) || r.also.includes(name));

/**
 * The one-minute tour. It walks through the sections that are there already, and holds each line long enough to read it.
 * A tap on the picture goes on, like in a story on a phone. Whoever uses the menu or the Back button has left the tour.
 */
export class TourGuide {
  /** How long the line has stood, in milliseconds. */
  private stood = 0;
  /** The second half of a line has shown its own thing. */
  private turned = false;
  /** The company the dish turns to next, or -1. */
  private company = -1;
  /** The robot turns a page of the big book as soon as it stands there. */
  private page = false;
  /** The robot is on a round of Sumday, and rests this long before its next move, in milliseconds. */
  private round: { rest: number; moved: boolean } | null = null;
  private down: Pointer | null = null;
  private wheelSum = 0;
  private wheelAt = 0;

  constructor(private readonly director: Director) {}

  get on(): boolean {
    return this.director.state.tour !== null;
  }
  /** It goes on by itself. For someone who asked for less motion it never does. */
  get plays(): boolean {
    const { tour } = this.director.state;
    return !!tour && !tour.paused && !this.director.calm && !this.director.held;
  }

  private get stops(): readonly TourStop[] {
    return TOURS[this.director.state.tour?.id ?? "main"].stops;
  }
  /** The last stop: the resume and the paper. Nothing goes on by itself from there. */
  get last(): number {
    return this.stops.length - 1;
  }
  /** The stop it is at. */
  get here(): TourStop | null {
    const { tour } = this.director.state;
    return tour ? this.stops[tour.stop] : null;
  }
  /** The step in Jobs that the stop is told on. Elsewhere 0, the ground. */
  get job(): number {
    return Math.max(0, JOBS.findIndex((j) => j.year === this.here?.year));
  }

  start(id: TourId = "main"): void {
    countTour("started", id);
    this.director.set({ tour: { id, stop: 0, line: 0, paused: false } });
    this.to(0, 0);
  }
  /** Ends it where it is. The buttons and words of that section come back. */
  end(): void {
    if (!this.on) return;
    const about = this.part;
    const shown = this.here?.signs?.[this.director.state.tour?.line ?? 0];
    this.director.set({ tour: null });
    if (about) this.director.settle(about);
    if (shown) this.director.stage?.choose(robotOf(shown), SKILLS.find((s) => s.name === shown) ?? null); // the sign says again where it was used
    this.director.stir();
    this.director.refresh();
  }
  toggle(): void {
    const { tour } = this.director.state;
    if (!tour) return;
    const plays = this.plays;
    if (!plays && this.director.held) setPaused(false);
    this.director.set({ tour: { ...tour, paused: plays } });
    this.director.stir();
  }
  nextStop(): void {
    const { tour } = this.director.state;
    if (tour && tour.stop < this.last) this.to(tour.stop + 1, 0);
  }
  /** The next line, or the one before. */
  along(step: number): void {
    const { tour } = this.director.state;
    if (!tour) return;
    const { stop, line } = tour;
    // on the last stop, and for someone who asked for less motion, all lines stand there together
    const single = stop === this.last || this.director.calm;
    if (step > 0) {
      if (!single && line < this.stops[stop].lines.length - 1) this.to(stop, line + 1);
      else if (stop < this.last) this.to(stop + 1, 0);
    } else if (!single && line > 0) this.to(stop, line - 1);
    else if (stop > 0) this.to(stop - 1, 0);
  }
  /** The visitor wants to write: the paper is theirs. */
  write(): void {
    this.end();
    this.director.note?.open();
  }
  /** The visitor goes on alone, from the robot at the start. */
  around(): void {
    this.end();
    this.director.turnTo("home");
  }

  private to(stop: number, line: number): void {
    const { director } = this;
    const { tour } = director.state;
    if (!tour) return;
    if (stop === this.last && tour.stop !== stop) countTour("finished", tour.id);
    this.stood = 0;
    this.turned = false;
    this.company = -1;
    this.page = false;
    if (this.stops[stop].key !== "sumday" || line === 0) this.round = null;
    director.set({ tour: { ...tour, stop, line } });
    const { section } = this.stops[stop];
    if (section !== director.state.section) director.tourTo(section); // its picture lands a moment later
    else if (!director.landing) this.show();
    director.stir();
    director.refresh();
  }
  /** What the picture does for the line. The director calls it too, once a new section is there. */
  show(): void {
    const { stage, state, calm } = this.director;
    const { tour } = state;
    if (!stage || !tour) return;
    const { stop, line } = tour;
    const { key, signs } = this.stops[stop];
    switch (key) {
      case "start":
        if (stage.goal === "logo") stage.start();
        else if (this.director.robotIsFree() && !calm) stage.gesture({ L: "wave" }, 2.6);
        break;
      case "skills":
        if (line === 0) {
          if (stage.crew.pick >= 0) stage.choose(-1);
        } else if (line === 1) stage.choose(skill("TypeScript").robot, skill("TypeScript"));
        else stage.choose(MEDAL.robot, MEDAL);
        break;
      case "speed":
      case "tests":
      case "native": {
        const name = signs?.[line] ?? "";
        const robot = robotOf(name);
        const own = SKILLS.find((s) => s.name === name) ?? { name, at: [], text: "", when: "", robot };
        stage.choose(robot, { ...own, signs: [name] }); // the words say where, so the sign says what
        break;
      }
      case "frond":
      case "catalog":
      case "ordering":
        if (stage.job !== this.job) stage.climb(this.job);
        stage.linger = 0; // it stays with the visitor, and looks at no other step
        if (line > 0) stage.feel("proud", 2.4);
        break;
      case "project":
        if (stage.house.view !== RADAR_ROOM) stage.visit(RADAR_ROOM);
        stage.house.known(RADAR_ROOM); // the board there would ask for a tap on a bar
        this.company = line * 2;
        break;
      case "muse":
        if (stage.house.view !== MUSE_ROOM) stage.visit(MUSE_ROOM);
        stage.house.known(MUSE_ROOM); // the robot would turn the pages by itself, and ask for a tap
        this.page = line > 0;
        break;
      case "sumday":
        if (stage.house.view !== SUMDAY_ROOM) stage.visit(SUMDAY_ROOM);
        stage.house.known(SUMDAY_ROOM); // the board there would ask for a tap on a number
        if (line === 0) this.round = { rest: MOVE, moved: false };
    }
  }
  /** Halfway through a line about two things, the picture goes on to the second. */
  private turn(): void {
    const { stage, state } = this.director;
    this.turned = true;
    if (!stage || !state.tour) return;
    const { stop, line } = state.tour;
    const { key } = this.stops[stop];
    if (key === "project" && line > 0) this.company = line * 2 + 1;
    if (key === "muse") this.page = true;
    if (key !== "skills" || line === 0) return;
    const next = skill(line === 1 ? "React" : "Claude Code");
    stage.choose(next.robot, next);
  }
  /** The dish turns to a company once the robot stands at it, and the sign says how many roles it has open. */
  private aim(): void {
    const house = this.director.stage?.house;
    if (this.company < 0 || !house || house.view !== RADAR_ROOM || house.bot.where !== RADAR_ROOM || house.bot.fly) return;
    house.ask(this.company);
    this.company = -1;
  }
  /** The next novel, once the robot stands at the book and no page is on its way. */
  private leaf(): void {
    const house = this.director.stage?.house;
    if (!this.page || !house || house.view !== MUSE_ROOM) return;
    if (house.open(house.novel + 1)) this.page = false;
  }
  /** One round of Sumday, move by move, until the target is made. A puzzle that someone solved before is dealt anew. */
  private solve(ms: number): void {
    const { round } = this;
    const house = this.director.stage?.house;
    if (!round || !house || house.view !== SUMDAY_ROOM || !this.plays) return;
    if (round.moved && house.sum.solved) this.round = null;
    else if ((round.rest -= ms) <= 0 && house.nudge()) this.round = { rest: MOVE, moved: true };
  }
  /** The bridge follows the words: first its plan, then the robot builds it, and with the second line it walks across to the people. */
  private cross(line: number): void {
    const about = this.director.story?.about;
    if (!about?.ready || about.part !== BRIDGE || this.director.calm) return;
    if (about.line < line + 1 && (about.line > 0 || about.clock > PLAN)) about.read(about.line + 1);
    else if (about.line > line + 1) about.read(line + 1);
  }
  /** The part of About that a stop of the tour opens. */
  get part(): number {
    return this.here?.key === "people" ? BRIDGE : 0;
  }
  step(ms: number): void {
    const { tour } = this.director.state;
    const { here } = this;
    if (!tour || !here) return;
    if (here.key === "project") this.aim();
    if (here.key === "muse") this.leaf();
    if (here.key === "sumday") this.solve(ms);
    if (here.key === "people" && !this.director.landing) this.cross(tour.line);
    if (!this.plays || this.director.landing || tour.stop === this.last) return;
    this.stood += Math.min(ms, 1000);
    const hold = holdOf(here, tour.line);
    if (this.stood > hold) this.along(1);
    else if (!this.turned && this.stood > hold * 0.55) this.turn();
  }

  // ---------- fingers, wheel and keys on the picture
  press(p: Pointer): void {
    this.down = p;
  }
  move(p: Pointer): void {
    this.director.stage?.point(p.x, p.y, false);
  }
  lift(p: Pointer): void {
    const was = this.down;
    this.down = null;
    if (!was) return;
    const dx = p.x - was.x;
    const dy = p.y - was.y;
    const far = Math.max(Math.abs(dx), Math.abs(dy));
    if (far < 14 && this.onPaper(p)) this.write();
    else if (far < 14) this.along(1);
    else if (far > 46) this.along((Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? 1 : -1);
  }
  /** On the last stop the paper is there to be written on, so a tap on it does what its words say. */
  private onPaper(p: Pointer): boolean {
    const contact = this.director.note?.contact;
    if (this.director.state.tour?.stop !== this.last || !contact?.ready) return false;
    const r = contact.rect();
    return p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
  }
  off(): void {
    this.down = null;
    this.director.stage?.leave();
  }
  wheel(deltaY: number, t: number): void {
    if (t - this.wheelAt < 650) return;
    this.wheelSum += deltaY;
    if (Math.abs(this.wheelSum) <= 60) return;
    this.along(Math.sign(this.wheelSum));
    this.wheelSum = 0;
    this.wheelAt = t;
  }
  key(key: string): boolean {
    if (key === "Escape") this.end();
    else if (/^(ArrowRight|ArrowDown|PageDown|Enter| )$/.test(key)) this.along(1);
    else if (/^(ArrowLeft|ArrowUp|PageUp)$/.test(key)) this.along(-1);
    else return false;
    return true;
  }
}
