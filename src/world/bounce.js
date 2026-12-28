// For the button Hand: the robot's left hand bounces the ball on the floor and catches it again.
import { Quaternion, Vector3 } from "three";
import { BALL, seatOf } from "./ball.js";
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
/** The hand over the floor, palm down: place, where the fingers point, where the palm faces, where the elbow goes. */
const PALM = [1.36, 2.98, 0.86, 0.1, 0, 1, 0, -1, 0, 0.75, -0.2, -0.9];
const G = 11, LET = 0.38, PUSH = -1.7, LOW = -0.2, MEET = 0.95;
/** A smooth way through points in time, each with a height and a speed. */
const along = (keys, t) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const [t0, y0, v0] = keys[i], [t1, y1, v1] = keys[i + 1], h = t1 - t0, u = clamp((t - t0) / h), a = u * u * u, b = u * u; return (2 * a - 3 * b + 1) * y0 + (a - 2 * b + u) * h * v0 + (3 * b - 2 * a) * y1 + (a - b) * h * v1; };

export class Bounce {
  constructor(stage) { this.s = stage; this.on = this.want = false; this.u = 0; this.turn = null; this.bounces = 0; this.top = 0; this.lift = 0; this.open = 0; this.from = null; this.y = 0; this.seat = seatOf(PALM, 1); this.rest = PALM[1] + this.seat.y; }
  start() { this.want = true; }
  /** Asked for again: the next one jumps higher. */
  more() { this.high = true; }
  stop() { this.want = false; }
  drop() { this.want = this.on = false; this.u = 0; this.turn = null; this.s.ball?.show(false); }
  step(dt, free, still) {
    if (!this.on) { if (!this.want || !free) return; this.on = true; this.u = still ? 1 : 0; this.turn = null; this.top = this.lift = this.open = 0; this.high = false; this.from = null; this.wait = 0.25; this.bounces = 0; this.s.ball.show(true); }
    // it catches the ball before it puts it away
    const back = !this.want && !this.turn; this.u = still ? (back ? 0 : 1) : clamp(this.u + (back ? -dt / 0.7 : dt / 1.1)); if (this.u === 0 && back) return this.drop();
    if (still) { this.turn = null; this.lift = 0; this.y = this.rest; } else this.play(dt); this.put(still);
  }
  /** Down to the floor and back up into the hand, which gives way a little and pushes it down again. */
  play(dt) {
    if (!this.turn) { this.lift = this.top = 0; this.y = this.rest; if (this.u < 1 || !this.want || (this.wait -= dt) > 0) return; this.next(true); }
    this.turn.t += dt; if (this.turn.t >= this.turn.end) { const over = this.turn.t - this.turn.end; this.top = this.turn.up; if (!this.want && !this.top) { this.turn = null; this.wait = 0; this.lift = 0; this.y = this.rest; this.open = 0; return; } this.next(false); this.turn.t = over; }
    const T = this.turn, t = T.t, down = t - LET, hit = down - T.fall; this.lift = along(T.hand, t);
    this.y = t <= LET ? this.rest + this.lift : hit < 0 ? this.rest + LOW + PUSH * down - 0.5 * G * down * down : BALL.r + T.jump * hit - 0.5 * G * hit * hit;
    if (hit >= 0 && hit - dt < 0) this.bounces++;
    this.open = smooth(LET - 0.12, LET + 0.03, t) * (1 - smooth(T.end - 0.015, T.end, t)) + (T.first ? 0 : 1 - smooth(0, 0.15, t)); this.open = clamp(this.open);
  }
  next(first) {
    const from = this.top, up = this.want && this.high ? 0.42 : 0; this.high = false; const h = this.rest + LOW - BALL.r, fall = (PUSH + Math.sqrt(PUSH * PUSH + 2 * G * h)) / G, jump = Math.sqrt(MEET * MEET + 2 * G * (this.rest + up - BALL.r)), end = LET + fall + (jump - MEET) / G;
    this.turn = { t: 0, first, fall, jump, end, up, hand: [[0, from, first ? 0 : MEET], [0.15, from + (first ? 0.05 : 0.08), 0], [LET, LOW, PUSH], [LET + 0.1, LOW - 0.07, 0], [end, up, MEET]] };
  }
  /** It watches the ball. */
  get gaze() { return this.on && this.u > 0.5 ? [0.72, clamp((this.y - 4.4) / 2.2, -1, -0.35)] : null; }
  /** Only its left hand. The other one stays free. */
  hands(h) {
    this.from ??= [...h.R]; const to = smooth(0, 0.55, this.u), shut = smooth(0.78, 1, this.u), open = this.u < 1 ? 1 - shut : this.open, goal = [...PALM, ...BALL.shut.map((v, i) => mix(v, BALL.wide[i], open))]; goal[1] += this.lift; for (let i = 0; i < 19; i++) h.R[i] = mix(this.from[i], goal[i], to);
  }
  put(still) {
    const turn = new Quaternion().setFromAxisAngle(V(0, 1, 0), this.s.yaw), at = V(PALM[0] + this.seat.x, this.y, PALM[2] + this.seat.z).applyQuaternion(turn), spin = this.turn && this.turn.t > LET ? (2 * Math.PI * (this.turn.t - LET)) / (this.turn.end - LET) : 0;
    this.s.ball.put(at, turn.multiply(new Quaternion().setFromAxisAngle(V(1, 0, 0), spin)).multiply(new Quaternion().setFromAxisAngle(V(0, 0, 1), 1.12)), still ? 1 : clamp((this.u - 0.4) / 0.42), still, V(0, -1, 0));
  }
}
