import { PROJECTS } from "@/content/projects";
import { MEDAL, SKILLS } from "@/content/skills";
import { holdOf, TOUR } from "@/content/tour";
import { countTour } from "./counts";
import type { Director, Pointer } from "./director";
import { setPaused } from "./motion";

const LAST = TOUR.length - 1;
const RADAR_ROOM = PROJECTS.findIndex((p) => p.name === "Sponsor Radar");
const skill = (name: string) => SKILLS.find((s) => s.name === name) ?? SKILLS[0];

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

  start(): void {
    countTour("started");
    this.to(0, 0);
  }
  /** Ends it where it is. The buttons and words of that section come back. */
  end(): void {
    if (!this.on) return;
    this.director.set({ tour: null });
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
    if (tour && tour.stop < LAST) this.to(tour.stop + 1, 0);
  }
  /** The next line, or the one before. */
  along(step: number): void {
    const { tour } = this.director.state;
    if (!tour) return;
    const { stop, line } = tour;
    // on the last stop, and for someone who asked for less motion, all lines stand there together
    const single = stop === LAST || this.director.calm;
    if (step > 0) {
      if (!single && line < TOUR[stop].lines.length - 1) this.to(stop, line + 1);
      else if (stop < LAST) this.to(stop + 1, 0);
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
    const paused = director.state.tour?.paused ?? false;
    if (stop === LAST && director.state.tour?.stop !== LAST) countTour("finished");
    this.stood = 0;
    this.turned = false;
    this.company = -1;
    director.set({ tour: { stop, line, paused } });
    if (TOUR[stop].section !== director.state.section) director.tourTo(TOUR[stop].section); // its picture lands a moment later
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
    switch (TOUR[stop].key) {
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
      case "project":
        if (stage.house.view !== RADAR_ROOM) stage.visit(RADAR_ROOM);
        stage.house.known(RADAR_ROOM); // the board there would ask for a tap on a bar
        this.company = line * 2;
    }
  }
  /** Halfway through a line about two things, the picture goes on to the second. */
  private turn(): void {
    const { stage, state } = this.director;
    this.turned = true;
    if (!stage || !state.tour) return;
    const { stop, line } = state.tour;
    if (TOUR[stop].key === "project" && line > 0) this.company = line * 2 + 1;
    if (TOUR[stop].key !== "skills" || line === 0) return;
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
  step(ms: number): void {
    const { tour } = this.director.state;
    if (tour && TOUR[tour.stop].key === "project") this.aim();
    if (!tour || !this.plays || this.director.landing || tour.stop === LAST) return;
    this.stood += Math.min(ms, 1000);
    const hold = holdOf(tour.stop, tour.line);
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
    if (this.director.state.tour?.stop !== LAST || !contact?.ready) return false;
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
