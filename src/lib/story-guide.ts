import { STORY } from "@/content/story";
import type { About } from "@/world/about.js";
import type { Stop } from "@/world/dust.js";
import type { Stage } from "@/world/scene.js";
import type { Director, Pointer } from "./director";
import { lowTop } from "./live-state";

/** Where each name stands next to its stop on the map: how far to the left, in its own widths, and how far down, in pixels. */
const BESIDE: Record<string, readonly [number, number]> = { bridgeport: [0.04, 10], albany: [-0.96, -36], bentonville: [-1.02, -30], littlerock: [-1.02, 6], atlanta: [-0.4, 14] };

interface Hold extends Pointer {
  far: number;
}

/** About: its words, its map and its fingers. The 3D side is about.js. */
export class StoryGuide {
  about: About | null = null;
  /** The visitor is in About, or on the way in. */
  here = false;
  private wanted: number | null = null;
  private down: Hold | null = null;
  private wheelSum = 0;
  private wheelAt = 0;
  private marks: { stop: Stop; index: number; button: HTMLElement; width: number }[] = [];

  constructor(
    private readonly stage: Stage,
    private readonly director: Director,
  ) {}

  /** The 3D side is fetched, but not made yet. */
  use(about: About): void {
    this.about = about;
    about.auto = !this.director.calm;
    about.onPart = (part) => {
      const { title, lines } = STORY[part];
      this.director.set({ story: { shown: this.shown, part, line: about.line, tip: about.hint }, say: `${title}. ${lines.join(" ")}` });
    };
    about.onLine = (part, line) => this.director.set({ story: { shown: this.shown, part, line, tip: about.hint } });
    about.onSay = (text, stop) => {
      if (!this.here || this.director.tour.on) return;
      this.director.set({ hint: text ?? "", ...(text ? { say: text } : {}) });
      this.marks.forEach((m) => m.button.setAttribute("aria-pressed", String(stop >= 0 && this.stops[stop]?.at === m.stop.at)));
    };
    about.onSend = () => this.director.turnTo("contact");
  }
  private stops: readonly Stop[] = [];
  /** The names on the map are buttons on the page. They follow the map from frame to frame, without React. */
  attach(stops: readonly Stop[], buttons: readonly HTMLElement[]): void {
    this.stops = stops;
    const own = stops.map((stop, index) => ({ stop, index })).filter(({ stop }) => !stop.again);
    this.marks.forEach((m) => (m.button.onclick = null));
    this.marks = own.flatMap(({ stop, index }, i) => (buttons[i] ? [{ stop, index, button: buttons[i], width: 0 }] : []));
    for (const { button, index } of this.marks)
      button.onclick = () => {
        this.director.stir();
        if (this.about?.ready) this.about.stop(index);
      };
  }

  get shown(): boolean {
    return !!this.about?.on && this.about.dir > 0;
  }
  get busy(): boolean {
    return !!this.about?.on;
  }

  /** Goes in the long way: whatever the robot is now, it becomes itself first. */
  enter(part = 0): void {
    if (this.here) return;
    this.here = true;
    this.wanted = part;
    this.stage.closer(null);
    this.stage.openGoal = 0;
    this.stage.act.until = 0;
    if (this.stage.goal === "logo") this.stage.start();
    else if (this.stage.goal !== "robot") this.stage.become("robot");
    if (this.about?.on) {
      this.wanted = null;
      this.about.open(part);
    }
  }
  /** Goes in at once. */
  arrive(part = 0): void {
    this.here = true;
    this.wanted = null;
    this.fit();
    this.about?.open(part, true);
  }
  /** Goes out, then calls back when the robot stands free again. False when there was nothing to wait for. */
  leave(then: () => void): boolean {
    this.here = false;
    this.wanted = null;
    if (!this.about?.on) return false;
    this.about.close(then);
    return true;
  }
  drop(): void {
    this.here = false;
    this.wanted = null;
    this.down = null;
    if (!this.about?.on) return;
    this.about.then = null;
    this.about.leaveStage();
  }
  /** The words keep their place, so the robot and the gold get what is left. */
  fit(): void {
    const about = this.about;
    if (!about) return;
    const { w, h, frame, fold, headBottom, dockTop, menuTop, cardRight, wordsBottom, wordsLeft } = this.director.room;
    const { tour, landing } = this.director;
    if (landing) return; // it keeps its place until the curtain hides it
    about.upright = tour.on;
    about.left = 0;
    if (tour.on) {
      // the words are on the tour's card, so the robot stands in the room that is left and holds its screen up
      about.zone = null;
      about.reach = 0;
      about.left = frame === "tall" ? 0 : cardRight;
      const top = frame === "tall" ? headBottom + 8 : frame === "low" ? lowTop(w) : 24;
      about.free = [top / h, (h - (frame === "low" ? menuTop : dockTop) + 6) / h];
      return;
    }
    const side = fold && !fold.across; // half open like a book: the robot on one half, the words and the gold on the other
    const below = fold?.across ? fold.to : 0; // half open like a small laptop: the words end over the line
    const tall = frame !== "low" && !side && w / h <= 1.05;
    const foot = h - menuTop + (tall ? 34 : 8);
    if (tall) {
      about.zone = null;
      about.reach = 0;
      about.free = [(Math.max(wordsBottom, below) + 8) / h, foot / h];
      return;
    }
    about.free = [0, 0];
    // long words reach down to where the robot points: it then sits a little smaller, so its hand stays beside them
    about.reach = frame !== "low" && (side || wordsBottom > h * 0.42) ? (side ? fold.from : wordsLeft - 8) : 0;
    if (frame === "low") about.zone = [w * (side ? 0.8 : 0.6), h * 0.05, w * 0.99, h - foot - 4];
    else about.zone = [side ? fold.to + 8 : w * 0.42, Math.max(Math.min(wordsBottom + 12, h * 0.6), below), w * 0.985, h - foot - 40];
  }

  step(seconds: number): void {
    const { about, stage } = this;
    if (this.wanted !== null && about && !about.on && this.director.robotIsFree()) {
      const part = this.wanted;
      this.wanted = null;
      this.fit();
      about.open(part);
    }
    if (!about?.on) return stage.step(seconds);
    const was = this.shown;
    // it doesn't move on under someone who is reading with the keyboard
    about.auto = !this.director.calm && !this.director.held && !document.activeElement?.matches(".story :focus-visible, .names :focus-visible");
    about.step(seconds);
    if (about.on) this.place();
    if (was !== this.shown || this.shown !== this.director.state.story.shown) this.director.set({ story: { ...this.director.state.story, shown: this.shown } });
  }
  /** Puts each name next to its stop. Two names never lie on each other: the later one moves up or down. */
  private place(): void {
    const about = this.about;
    if (!about || !this.marks.length) return;
    const map = this.shown && about.part === 1;
    const taken: { x: number; y: number; w: number }[] = [];
    const edge = Math.min(this.stage.w - 4, about.edge());
    for (const m of this.marks) {
      const visible = map && about.dust.travel > m.index - 0.02 && about.dust.settled && about.dust.travel + about.dust.travelGoal > 0;
      m.button.hidden = !visible;
      if (!visible) continue;
      if (m.stop.at === "bentonville") {
        const name = about.dust.travel > 3.98 ? "Bentonville, twice" : "Bentonville";
        if (m.button.textContent !== name) {
          m.button.textContent = name;
          m.width = 0;
        }
      }
      m.width ||= m.button.offsetWidth;
      const [x, y] = about.screen(m.stop.at);
      const [side, dy] = BESIDE[m.stop.at] ?? [0, 0];
      const left = Math.min(Math.max(x + m.width * side, 4), edge - m.width);
      let top = y + dy;
      for (const t of taken) if (left < t.x + t.w + 4 && left + m.width + 4 > t.x && Math.abs(top - t.y) < 28) top = top < t.y ? t.y - 28 : t.y + 28;
      taken.push({ x: left, y: top, w: m.width });
      m.button.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
    }
  }

  jump(part: number): void {
    if (!this.about?.ready) return;
    this.about.idle = 9;
    this.about.enter(part);
  }
  /** The next part, or out of About at either end. */
  along(step: number): void {
    const about = this.about;
    if (!about?.ready) {
      if (step < 0) this.director.turn(-1);
      return;
    }
    const to = about.part + step;
    if (to < 0 || to >= this.director.parts) this.director.turn(step);
    else this.jump(to);
  }

  move(p: Pointer): void {
    const about = this.about;
    if (!about?.ready) return;
    const d = this.down;
    if (d) {
      d.far = Math.max(d.far, Math.hypot(p.x - d.x, p.y - d.y));
    }
    if (d || p.mouse) {
      about.move(p.x, p.y, true);
      if (!d) about.idle = Math.max(about.idle, 2);
    }
  }
  press(p: Pointer): void {
    this.down = { ...p, far: 0 };
    if (this.about?.ready) this.about.move(p.x, p.y, true);
  }
  lift(p: Pointer): void {
    const d = this.down;
    const about = this.about;
    if (!d) return;
    this.down = null;
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    const ms = p.t - d.t;
    const turned = about?.turning;
    if (about?.ready) about.leave();
    if (about?.ready && d.far < 9 && ms < 600) {
      if (about.tap(p.x, p.y) !== "none") navigator.vibrate?.(8);
      return;
    }
    if (turned || ms > 420) return;
    const flat = Math.abs(dx) > 1.6 * Math.abs(dy);
    if (Math.abs(dy) > 56 && Math.abs(dy) > 1.3 * Math.abs(dx)) this.along(dy < 0 ? 1 : -1);
    else if (this.director.room.frame === "tall" && flat && Math.abs(dx) > 90) this.along(dx < 0 ? 1 : -1);
  }
  off(): void {
    this.down = null;
    this.about?.leave();
  }
  wheel(deltaY: number, t: number): void {
    if (t - this.wheelAt < 650) return;
    this.wheelSum += deltaY;
    if (Math.abs(this.wheelSum) <= 60) return;
    this.along(Math.sign(this.wheelSum));
    this.wheelSum = 0;
    this.wheelAt = t;
  }
  /** True when the key did something. */
  key(key: string): boolean {
    const step = ({ ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 } as Record<string, number>)[key];
    if (step) this.along(step);
    else if (key !== "Enter" && key !== " ") return false;
    else if (this.about?.ready) {
      if (this.about.part === this.director.parts - 1 && this.about.bridge.built === 1) this.about.onSend?.();
      else this.about.react("face");
    }
    return true;
  }
}
