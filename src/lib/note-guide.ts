import { SHEET, type Contact } from "@/world/contact.js";
import { isTiny, lowTop } from "./live-state";
import type { Stage } from "@/world/scene.js";
import { TYPE } from "@/world/type.js";
import type { Director, Pointer } from "./director";
import { SENDS } from "./note";
import type { StoryGuide } from "./story-guide";

/** Contact: a real form that lies on the robot's sheet of paper. The 3D side is contact.js. */
export class NoteGuide {
  contact: Contact | null = null;
  /** The visitor is in Contact, or on the way in. */
  here = false;
  private wanted = false;
  private form: HTMLFormElement | null = null;
  private last = "";
  private shown = false;
  private down: Pointer | null = null;
  private wheelSum = 0;
  private wheelAt = 0;

  constructor(
    private readonly stage: Stage,
    private readonly director: Director,
    private readonly story: StoryGuide,
  ) {}

  use(contact: Contact): void {
    this.contact = contact;
    contact.onReady = (mode) => {
      this.fit();
      this.lay(true);
      const say = mode === "thanks" ? SENDS ? this.director.state.say : "Thank you. The paper was for show, so here is a button that sends your note by email." : "Contact me. Write on the paper, or use the email, LinkedIn, GitHub or resume link.";
      this.director.set({ say });
    };
    contact.onCatch = () => this.director.set({ say: "The robot catches the paper plane" });
    contact.onThrown = () => {
      this.director.set({ say: "The robot throws your note, and takes a small bow" });
      navigator.vibrate?.(10);
    };
  }
  attach(form: HTMLFormElement | null): void {
    this.form?.removeEventListener("focusin", this.typing);
    this.form?.removeEventListener("focusout", this.typing);
    this.form = form;
    this.last = "";
    form?.addEventListener("focusin", this.typing);
    form?.addEventListener("focusout", this.typing);
    this.typing();
  }
  /** While the cursor is in the form, a window that gets small is only making room for the keyboard. */
  private readonly typing = (): void => {
    requestAnimationFrame(() => {
      const root = document.documentElement;
      const was = "typing" in root.dataset;
      const now = !!this.form?.contains(document.activeElement);
      if (was === now) return;
      root.toggleAttribute("data-typing", now);
      if (isTiny(innerWidth, innerHeight) || was) dispatchEvent(new Event("resize"));
    });
  };

  get mode(): "compact" | "write" | "thanks" {
    const c = this.contact;
    if (c?.mode === "thanks") return "thanks";
    return c && !c.short && c.compact ? "compact" : "write";
  }
  /** Shows or hides the form. It only lies on the paper while the paper is still. */
  private lay(on: boolean): void {
    this.shown = on;
    this.last = "";
    const { mode, contact: c } = this;
    this.director.set({ note: { shown: on, mode, card: !!c?.short, small: !!c?.small && !c?.short, near: on && mode === "write" && !c?.short && !!c?.small } });
  }
  /** The paper comes closer, so there is room for the whole form. */
  open(): void {
    if (!this.contact) return;
    this.contact.writing = true;
    this.lay(true);
  }
  throwIt(note: string): void {
    if (!this.contact) return;
    this.print(note);
    this.lay(false);
    this.contact.writing = false;
    this.director.set({ say: "The robot folds your note into a paper plane" });
    this.contact.throwIt();
  }
  again(): void {
    if (this.contact) this.contact.writing = true;
    this.contact?.again();
  }

  /** The long way in: the robot becomes itself first, then the paper plane comes. */
  enter(): void {
    if (this.here) return;
    this.here = true;
    if (this.contact) this.contact.then = null;
    this.story.leave(() => undefined);
    this.wanted = true;
    if (this.stage.goal === "logo") this.stage.start();
    else if (this.stage.goal !== "robot") this.stage.become("robot");
    this.stage.closer(null);
  }
  /** Goes in at once: the robot stands there already, and the plane comes in quickly. */
  arrive(): void {
    this.here = true;
    this.wanted = false;
    this.fit();
    this.contact?.open(true);
  }
  leave(then: () => void): boolean {
    this.here = false;
    this.wanted = false;
    const c = this.contact;
    if (this.shown) this.lay(false);
    if (c?.motes.mode === "gather" && !c.on) c.motes.scatter();
    if (!c?.on) return false;
    if (c.mode === "out") c.then = then;
    else c.close(then);
    return true;
  }
  drop(): void {
    this.here = false;
    this.wanted = false;
    if (this.shown) this.lay(false);
    const c = this.contact;
    if (c?.on) {
      c.then = null;
      c.leaveStage();
    }
    this.stage.uniforms.uDress.value = 0;
  }

  fit(): void {
    const { w, h, frame, fold, menuTop, dockTop, cardRight } = this.director.room;
    const tour = this.director.tour.on; // its card needs room beside or under the paper
    const side = !!fold && !fold.across;
    const c = this.contact;
    const beside = frame === "low" || side; // the form stands next to the robot, not on its paper
    if (c) {
      const words = tour ? ["Write", "to me"] : beside ? ["Contact", "me"] : [];
      const other = c.words.join() !== words.join();
      // a phone that opens or folds under someone who writes: the paper stays close, with the words on it
      const field = this.shown && this.director.state.note.mode === "write" ? this.form?.querySelector("textarea") : null;
      if (field && (field.value || document.activeElement === field)) c.writing = true;
      c.short = beside;
      c.foot = Math.max(h - menuTop + 10, fold?.across && fold.from > 400 ? h - fold.from : 0, tour && frame === "tall" ? h - dockTop + 10 : 0); // a smaller half has no room for the paper and its buttons
      c.words = words;
      c.steady = tour;
      if (other) c.blank();
    }
    this.stage.setRoom(frame === "low" ? Math.max(20, lowTop(w)) : 20, frame === "low" ? h - menuTop : h - menuTop + 16, side ? fold.to : beside ? Math.min(w * 0.5, 430) : tour && frame === "wide" ? cardRight : 0);
    this.last = "";
    // a phone that turns or unfolds with the paper up: the same paper, laid out for the new window
    const { note } = this.director.state;
    if (this.shown && (note.mode !== this.mode || note.card !== !!c?.short || note.small !== (!!c?.small && !c?.short))) this.lay(true);
  }

  /** Is the robot out of sight, or still in pieces? Then it can come back in its jacket. */
  private get unseen(): boolean {
    const { change, melt, shift } = this.stage;
    return change ? !change.shows("robot") : melt.u > 0.3 || shift.goal === "crew" || shift.goal === "house";
  }
  step(seconds: number): void {
    const c = this.contact;
    if (c && !c.on) {
      const dress = this.stage.uniforms.uDress;
      if (this.wanted && this.unseen) dress.value = 1;
      else if (!this.wanted && dress.value > 0) dress.value = this.unseen ? 0 : Math.max(0, dress.value - seconds / 0.7);
      if (this.wanted && !this.story.busy && this.director.robotIsFree()) {
        this.wanted = false;
        this.fit();
        c.open();
      } else c.motes.step(seconds, SHEET);
    }
    if (c?.on) c.step(seconds);
    else this.story.step(seconds);
    this.place();
  }
  /** Keeps the form exactly on the sheet. */
  private place(): void {
    const { form, contact } = this;
    if (!this.shown || !form || !contact?.ready) return;
    if (contact.short) {
      // next to the robot the styles say where it stands
      if (form.style.transform) form.removeAttribute("style");
      this.last = "";
      return;
    }
    const r = contact.rect();
    const now = [r.x, r.y, r.w, r.h].map((v) => v.toFixed(1)).join();
    if (now === this.last) return;
    this.last = now;
    form.style.width = `${r.w.toFixed(1)}px`;
    form.style.height = `${r.h.toFixed(1)}px`;
    form.style.transform = `translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px)`;
  }

  /** Puts the visitor's own words on the paper, where they stood in the form, so they fold and fly with it. */
  private print(note: string): void {
    const { form, contact } = this;
    const head = form?.querySelector("h2");
    const field = form?.querySelector("textarea");
    if (!form || !contact || !head || !field) return;
    const sheet = form.getBoundingClientRect();
    const scale = 512 / (sheet.width || 305);
    const sizeOf = (el: Element) => parseFloat(getComputedStyle(el).fontSize) || 16;
    contact.sheet.print((pen) => {
      const top = head.getBoundingClientRect();
      const title = sizeOf(head) * scale;
      pen.textAlign = "left";
      pen.textBaseline = "alphabetic";
      pen.font = `700 ${title}px ${TYPE.family}, system-ui, sans-serif`;
      pen.fillText(head.textContent ?? "", (top.left - sheet.left) * scale, (top.top - sheet.top) * scale + title);
      const box = field.getBoundingClientRect();
      const size = sizeOf(field) * scale;
      const left = (box.left - sheet.left + 8) * scale || 40;
      const start = (box.top - sheet.top + 6) * scale || 200;
      const wide = (box.width - 16) * scale > 40 ? (box.width - 16) * scale : 420;
      const line = size * 1.4;
      pen.font = `500 ${size}px ${TYPE.family}, system-ui, sans-serif`;
      const rows: string[] = [];
      for (const paragraph of note.split("\n")) {
        let row = "";
        for (const word of paragraph.split(" ")) {
          const longer = row ? `${row} ${word}` : word;
          if (row && pen.measureText(longer).width > wide) {
            rows.push(row);
            row = word;
          } else row = longer;
        }
        rows.push(row);
      }
      rows.slice(0, Math.max(3, Math.floor((box.height * scale) / line))).forEach((row, i) => pen.fillText(row, left, start + size + i * line));
    });
  }

  /** The cursor is on the paper: the robot leans in, and the paper moves up when a phone's keyboard needs the room. */
  focus(on: boolean): void {
    if (!this.contact?.on) return;
    const seen = window.visualViewport;
    const h = innerHeight;
    const keyboard = seen && seen.height < h - 90 ? seen.height - 6 : matchMedia("(pointer: coarse)").matches ? Math.round(h * 0.56) : 0;
    this.contact.focus(on, keyboard);
  }

  move(p: Pointer): void {
    if (!this.contact?.on) return;
    const x = (p.x / innerWidth) * 2 - 1;
    const y = 1 - (p.y / innerHeight) * 2;
    this.contact.point = { x: x * 0.8, y: Math.min(0.6, Math.max(-0.7, y)), t: this.stage.time };
  }
  press(p: Pointer): void {
    this.down = p;
    this.move(p);
  }
  lift(p: Pointer): void {
    const d = this.down;
    if (!d) return;
    this.down = null;
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    if (Math.hypot(dx, dy) < 12) {
      if (!this.contact?.ready) this.contact?.hurry();
      else if (this.contact.tap(p.x, p.y) !== "none") navigator.vibrate?.(8);
    } else if (p.t - d.t < 700 && Math.max(Math.abs(dx), Math.abs(dy)) > 56 && (Math.abs(dy) > Math.abs(dx) ? dy : dx) > 0) this.director.turn(-1);
  }
  off(): void {
    this.down = null;
  }
  wheel(deltaY: number, t: number): void {
    if (t - this.wheelAt < 650) return;
    this.wheelSum += deltaY;
    if (Math.abs(this.wheelSum) <= 60) return;
    if (this.wheelSum < 0) this.director.turn(-1);
    this.wheelSum = 0;
    this.wheelAt = t;
  }
  key(key: string): boolean {
    if (/^(ArrowUp|ArrowLeft|PageUp)$/.test(key)) this.director.turn(-1);
    else if (key !== "Enter" && key !== " ") return false;
    else if (this.contact?.ready) this.form?.querySelector<HTMLElement>("textarea:not([hidden]), .write-here, .again")?.focus();
    else this.contact?.hurry();
    return true;
  }
}
