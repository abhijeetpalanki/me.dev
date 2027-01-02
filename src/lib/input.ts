import type { Vector3 } from "three";

import { SKILLS } from "@/content/skills";
import type { Stage } from "@/world/scene.js";
import type { Director, Pointer } from "./director";

interface Down extends Pointer {
  /** Where it was in the last moment, for what follows a finger. */
  px: number;
  py: number;
  at: number;
  speed: number;
  turning?: boolean;
  played?: boolean;
  holds?: "cube" | "dish" | "roll" | "page";
  hit?: Vector3;
}
const DIRECTIONS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" } as const;

/**
 * Fingers, mouse, wheel and keys on the picture. Move to be noticed, tap to poke, drag sideways to turn, swipe up or down for the next
 * section, double tap to come close. In the crew a flick throws the cube. In a room a finger plays.
 */
export class Input {
  private down: Down | null = null;
  private lastTap: { t: number; x: number; y: number; what: string } | null = null;
  private wheelSum = 0;
  private wheelAt = 0;
  private readonly off = new AbortController();

  constructor(
    private readonly director: Director,
    private readonly canvas: HTMLCanvasElement,
    private readonly stage: Stage,
  ) {
    const options = { signal: this.off.signal };
    const on = <K extends keyof HTMLElementEventMap>(name: K, act: (e: HTMLElementEventMap[K]) => void, more: AddEventListenerOptions = {}) => canvas.addEventListener(name, act, { ...options, ...more });
    on("pointerdown", this.press);
    on("pointermove", this.move);
    on("pointerup", this.lift);
    on("pointercancel", this.gone);
    on("pointerleave", this.gone);
    on("contextmenu", (e) => e.preventDefault()); // a long press plays on, without the phone's own menu
    on("wheel", this.wheel, { passive: false });
    on("keydown", this.key);
    const passive = { ...options, passive: true, capture: true };
    for (const name of ["pointermove", "pointerdown", "keydown", "wheel", "touchmove"]) addEventListener(name, (e) => this.meant(e) && director.stir(), passive);
    // a touch, a key or the wheel stops the robot playing by itself. A mouse that only moves puts it off, but doesn't stop it
    for (const name of ["pointerdown", "keydown", "wheel"]) addEventListener(name, this.takeOver, passive);
    addEventListener("pointermove", () => stage.whole && stage.goal === "house" && !stage.house.touring && (stage.house.idle = Math.min(stage.house.idle, 0)), passive);
    // a browser only lets sound start from a touch
    for (const name of ["pointerup", "keydown"]) addEventListener(name, () => stage.whole && stage.goal === "house" && stage.house.view === 5 && void director.play((s) => s.wake()), { ...options, passive: true });
  }
  stop(): void {
    this.off.abort();
  }

  /** While everything is paused, only what someone does with the picture or its buttons brings it to life. Passing over it or walking on with Tab doesn't. */
  private meant(e: Event): boolean {
    if (!this.director.held) return true;
    if (e instanceof KeyboardEvent && /^(Tab|Shift|Control|Alt|Meta)$/.test(e.key)) return false;
    if (e.type === "pointermove" && !(e as PointerEvent).buttons) return false;
    return e.target instanceof Element && !!e.target.closest(".live");
  }
  private readonly takeOver = (): void => {
    const { stage } = this;
    if (this.director.tour.on) return;
    stage.hold();
    if (!stage.whole || stage.goal !== "house") return;
    const was = stage.house.touring;
    stage.house.touch();
    if (was) this.director.refresh();
  };
  private at(e: PointerEvent): Pointer {
    return { x: e.clientX, y: e.clientY, t: e.timeStamp, mouse: e.pointerType === "mouse" };
  }
  /** The tour, About and Contact have their own fingers. */
  private get other() {
    const { note, story, tour } = this.director;
    if (tour.on) return tour;
    return note?.here ? note : story?.here ? story : null;
  }

  private readonly press = (e: PointerEvent): void => {
    if (!e.isPrimary || e.button !== 0) return; // a second finger or another mouse button is not a tap
    const { stage, director } = this;
    const p = this.at(e);
    this.canvas.setPointerCapture?.(e.pointerId);
    if (this.other) return this.other.press(p);
    if (stage.goal === "logo") {
      stage.tap(p.x, p.y);
      director.set({ say: "The logo comes apart and becomes the robot" });
      return director.refresh();
    }
    this.down = { ...p, px: p.x, py: p.y, at: p.t, speed: 0 };
    const { who, hit } = stage.point(p.x, p.y, true);
    if (stage.goal === "house" && director.state.house.built < 0) {
      const { view } = stage.house;
      if (view === 1) this.down.holds = "dish";
      else if (view === 3) this.down.holds = "page";
      else if (view === 7) this.down.holds = "roll";
      else if (view === 5 && stage.house.hit(stage.ray(p.x, p.y)).what === "pad") {
        stage.tap(p.x, p.y); // a pad answers at the touch, not when the finger lifts
        this.down.played = true;
      }
    }
    if (who === "cube" && stage.crew.grab(stage.crew.cube.p)) Object.assign(this.down, { holds: "cube", hit });
  };

  private readonly move = (e: PointerEvent): void => {
    if (!e.isPrimary) return;
    const { stage, down } = this;
    const p = this.at(e);
    if (this.other) return this.other.move(p);
    const across = Math.min(innerWidth, 500);
    if (down?.holds === "cube") {
      const { hit } = stage.point(p.x, p.y, true);
      down.speed = 0.5 * down.speed + (0.5 * (down.py - p.y)) / Math.max(p.t - down.at, 1);
      down.py = p.y;
      down.at = p.t;
      return stage.crew.drag(hit);
    }
    if (down?.holds === "dish" || down?.holds === "roll") {
      const by = (p.x - down.px) / across;
      if (down.holds === "dish") stage.house.sweep(by * 1.3);
      else stage.house.roll(by * 1.34);
      down.px = p.x;
    } else if (down?.holds === "page") {
      const dx = p.x - down.x;
      if (stage.house.leaf?.held || Math.abs(dx) > Math.abs(p.y - down.y)) stage.house.drag(dx / across);
    } else if (down) {
      const dx = p.x - down.x;
      if (!down.turning && stage.goal === "robot" && stage.awakeAt !== null && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(p.y - down.y) * 1.2) {
        down.turning = stage.turning = true;
        stage.leave();
      }
      if (down.turning) {
        stage.turnBy(((p.x - down.px) / Math.min(innerWidth, 700)) * (stage.zoom ? 2.6 : 4.4));
        down.px = p.x;
        return;
      }
    }
    stage.point(p.x, p.y, true);
  };

  private readonly lift = (e: PointerEvent): void => {
    if (!e.isPrimary) return;
    const { stage, director } = this;
    const p = this.at(e);
    if (this.other) return this.other.lift(p);
    const was = this.down;
    if (!was) return;
    this.down = null;
    stage.turning = false;
    const dx = p.x - was.x;
    const dy = p.y - was.y;
    const far = Math.max(Math.abs(dx), Math.abs(dy));
    const flat = Math.abs(dx) > Math.abs(dy);
    const pace = Math.abs(dx) / Math.max(p.t - was.t, 1);
    if (was.holds === "cube") {
      const thrown = Math.hypot(dx, dy) < 14 || dy < -46 || was.speed > 0.35;
      stage.crew.drop(thrown);
      if (thrown) navigator.vibrate?.(8);
    } else if (was.played) {
      // it already sounded
    } else if (stage.goal === "house" && this.liftInHouse(was, dx, dy, far, flat, pace)) {
      navigator.vibrate?.(6);
    } else if (!was.turning && Math.abs(dy) > 56 && Math.abs(dy) > Math.abs(dx) * 1.3 && !(stage.goal === "house" && stage.house.view >= 0)) {
      if (stage.zoom && dy > 0) stage.closer(null);
      else if (stage.goal === "crew" && stage.crew.pick >= 0 && dy > 0) stage.choose(-1);
      else director.turn(dy < 0 ? 1 : -1);
    } else if (stage.goal === "jobs" && Math.abs(dx) > 40 && flat) stage.climb(stage.job + (dx < 0 ? 1 : -1), pace > 1.1); // a fast swipe makes it hurry
    else if (stage.goal === "crew" && Math.abs(dx) > 40 && flat) {
      stage.crew.wobble(Math.sign(dx));
      director.set({ say: "Five of them wobble. The one called Back stands still" });
    } else if (!was.turning && Math.hypot(dx, dy) < 14) this.tap(p);
    if (!p.mouse) stage.leave();
    director.refresh();
  };
  /** A swipe in a room. True when it was a move in the game that a phone may feel. */
  private liftInHouse(was: Down, dx: number, dy: number, far: number, flat: boolean, pace: number): boolean {
    const { stage, director } = this;
    const { house } = stage;
    const { built } = director.state.house;
    if (built >= 0) {
      // the screen is down: a tap goes on, a swipe leads to the next project, or down and out
      if (far < 14) director.tellBuilt(built + 1);
      else if (flat && far > 40) director.along(dx < 0 ? 1 : -1);
      else if (!flat && dy > 56) stage.visit(-1);
      return true;
    }
    if (house.leaf?.held) {
      house.let(pace > 0.5 && Math.abs(dx) > 24);
      return true;
    }
    if (house.view === 2 && far > 24) {
      house.idle = 0;
      return house.slide(flat ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down");
    }
    if (was.holds && far > 14 && flat) house.idle = 0;
    else if (house.view >= 0 && !flat && Math.abs(dy) > 56) {
      if (dy > 0) stage.visit(-1);
    } else if (house.view >= 0 && flat && far > 40) director.along(dx < 0 ? 1 : -1);
    return false;
  }
  private tap(p: Pointer): void {
    const { stage, director, lastTap } = this;
    const twice = lastTap && p.t - lastTap.t < 330 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 44 && stage.goal === "robot" && stage.awakeAt !== null;
    if (twice) {
      if (lastTap.what === "chest") stage.toOpen(!stage.openGoal);
      const { part } = stage.point(p.x, p.y, false);
      stage.closer(stage.zoom ? null : part);
      this.lastTap = null;
      return;
    }
    const what = stage.tap(p.x, p.y);
    this.lastTap = { t: p.t, x: p.x, y: p.y, what };
    const [kind, name] = what.split(":");
    if (kind === "key") navigator.vibrate?.(8);
    else if (kind === "face") director.set({ say: `It looks ${name}` });
    else if (kind === "hand" && name !== "ball") director.set({ say: name === "count" ? "It counts to five" : name === "pinch" ? "It pinches its fingers" : "It looks at its own hand" });
  }

  private readonly gone = (e: PointerEvent): void => {
    if (!e.isPrimary) return;
    this.down = null;
    if (this.other) return this.other.off();
    const { stage } = this;
    if (stage.whole) {
      stage.house.let();
      stage.crew.drop(false);
    }
    stage.turning = false;
    stage.leave();
  };

  private readonly wheel = (e: WheelEvent): void => {
    if (e.ctrlKey) return; // that is the browser's own zoom
    e.preventDefault();
    const { stage, director } = this;
    if (this.other) return this.other.wheel(e.deltaY, e.timeStamp);
    if (stage.goal === "logo") {
      stage.start();
      this.wheelSum = 0;
      this.wheelAt = e.timeStamp;
      return director.refresh();
    }
    if (e.timeStamp - this.wheelAt > 250) this.wheelSum = 0;
    this.wheelAt = e.timeStamp;
    this.wheelSum += e.deltaY;
    if (Math.abs(this.wheelSum) <= 90 || stage.melt.on) return;
    if (stage.goal === "house" && stage.house.view >= 0) stage.visit(-1);
    else director.turn(Math.sign(this.wheelSum));
    this.wheelSum = 0;
  };

  private readonly key = (e: KeyboardEvent): void => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (!this.pressed(e.key)) return;
    e.preventDefault();
    this.director.refresh();
  };
  /** True when the key did something. */
  private pressed(key: string): boolean {
    const { stage, director } = this;
    if (this.other) {
      if (key !== "Escape" || this.other === director.tour) return this.other.key(key);
      director.turnTo("home");
      return true;
    }
    if (stage.goal === "house") return this.inHouse(key);
    const enter = key === "Enter" || key === " ";
    const side = key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : 0;
    if (stage.goal === "logo") {
      if (!enter) return false;
      stage.start();
    } else if (key === "PageDown" || key === "PageUp") director.turn(key === "PageDown" ? 1 : -1);
    else if (key === "Escape") {
      if (stage.zoom || stage.told) stage.closer(null);
      else if (stage.goal === "crew" && stage.crew.pick >= 0) stage.choose(-1);
      else if (stage.goal !== "robot") director.turnTo("home");
      else return false;
    } else if (stage.goal === "jobs") {
      if (!side) return false;
      stage.climb(stage.job + side);
    } else if (stage.goal === "crew") {
      if (enter) stage.crew.throwIt();
      else if (side) {
        const all = SKILLS.length;
        const now = stage.crew.skill ? SKILLS.indexOf(stage.crew.skill) : side < 0 ? 0 : -1;
        const next = SKILLS[(now + side + all) % all];
        stage.choose(next.robot, next);
      } else return false;
    } else if (enter) director.set({ say: `It looks ${stage.nextFace()}` });
    else if (side) {
      stage.turnBy(side * 0.4);
      stage.yawSpeed = 0;
    } else return false;
    return true;
  }
  /** In a room the arrows and digits play. On the whole house and in the drawers the arrows go to the next project. */
  private inHouse(key: string): boolean {
    const { stage, director } = this;
    if (!stage.whole) return false;
    const { house } = stage;
    const direction = key in DIRECTIONS ? DIRECTIONS[key as keyof typeof DIRECTIONS] : null;
    const side = direction === "left" ? -1 : direction === "right" ? 1 : 0;
    const { built } = director.state.house;
    if (built >= 0) {
      if (key === "Escape") director.tellBuilt(-1);
      else if (key === "Enter" || key === " ") director.tellBuilt(built + 1);
      else if (side) director.tellBuilt(Math.max(0, Math.min(director.steps.length - 1, built + side)));
      if (key !== "PageDown" && key !== "PageUp") return true;
    }
    if (key === "Escape") {
      if (house.view >= 0) stage.visit(-1);
      else director.turnTo("home");
      return true;
    }
    if (key === "PageDown" || key === "PageUp") {
      director.turn(key === "PageDown" ? 1 : -1);
      return true;
    }
    switch (house.view) {
      case 0: {
        const digit = "123".indexOf(key);
        const sign = "+-*/".indexOf(key);
        if (digit < 0 && sign < 0 && key !== "Enter") break;
        return house.press(digit >= 0 ? digit : sign >= 0 ? 3 + sign : 0) || true;
      }
      case 1:
        if (!side) break;
        house.ask(Math.min(5, Math.max(0, house.found + side)));
        return true;
      case 2:
        if (!direction) break;
        house.slide(direction);
        return true;
      case 4:
        if (key !== "Enter" && key !== " " && direction !== "up" && direction !== "down") break;
        house.stamp();
        return true;
      case 5: {
        const pad = "123456".indexOf(key);
        if (pad < 0) break;
        house.hitPad(pad);
        return true;
      }
    }
    if (house.view > 2 && house.view < 8 && house.view !== 5 && side) {
      house.along(side);
      return true;
    }
    if (side) {
      director.along(side);
      return true;
    }
    if (key === "Enter" && house.view < 0) {
      stage.visit(0);
      return true;
    }
    return false;
  }
}
