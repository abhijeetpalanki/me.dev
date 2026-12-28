// For the button Legs: slow squats. The heels stay down, the knees go the way the toes point, and the arms swing forward to balance.
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
/** Where its feet are when it just stands (as in pose.js), and where they go for a squat. */
const FEET = { L: [[-0.4, 0.37, -0.22], [-0.56, 0.12, -0.4]], R: [[0.42, -0.14, 0.42], [0.56, 0.12, 0.4]] };
/** The lowest point: how high the hips are, how far back, and how far the body leans forward. */
const TOP = { y: 2.77, z: 0.02, back: 0.02, bow: 0.02 }, LOW = { y: 1.78, z: -0.6, back: 0.1, bow: 0.46 }, SHOULDER = [0.85, 0.5, 0.84], ARM = 1.66;
const DOWN = 1.35, HOLD = 0.3, UP = 1.05, REST = 0.5;

export class Squat {
  constructor(stage) { this.s = stage; this.on = this.want = false; this.u = 0; this.t = 0; this.k = 0; this.count = 0; this.fast = 0; this.from = null; }
  start() { this.want = true; }
  /** Asked for again: three quick ones. */
  more() { this.fast = 3; }
  stop() { this.want = false; }
  drop() { this.want = this.on = false; this.u = this.k = this.t = 0; }
  step(dt, free, still) {
    if (!this.on) { if (!this.want || !free) return; this.on = true; this.u = still ? 1 : 0; this.t = -0.2; this.k = 0; this.count = this.fast = 0; this.from = null; }
    // it stands up before it stops
    const back = !this.want && this.k < 0.002; this.u = still ? (back || !this.want ? 0 : 1) : clamp(this.u + (back ? -dt : dt) / 0.95); if (this.u === 0 && !this.want) return this.drop();
    if (still) { this.k = 0.6; return; } if (this.u < 1) { this.k = 0; return; }
    const pace = this.fast ? 1.75 : this.want ? 1 : 1.6, all = DOWN + HOLD + UP + REST; this.t += dt * pace; if (this.t >= all) { this.t -= all; this.count++; if (this.fast) this.fast--; } if (!this.want && this.t > DOWN + HOLD + UP) this.t = 0; if (!this.want && this.t < 0.02) { this.k = 0; this.t = 0; return; }
    if (!this.want && this.t < DOWN) this.t = DOWN + HOLD + UP * (1 - inverse(this.k)); // on the way down it just turns round
    const t = this.t; this.k = t < DOWN ? smooth(0, DOWN, t) : t < DOWN + HOLD ? 1 : 1 - smooth(DOWN + HOLD, DOWN + HOLD + UP, t);
  }
  /** How the body sits, for pose.js. One foot steps out, then the other. */
  get sit() {
    const u = this.u, foot = (n, a, b) => { const [p, q] = FEET[n], e = smooth(a, b, u); return { x: mix(p[0], q[0], e), y: 0.16 * Math.sin(Math.PI * clamp((u - a) / (b - a))), z: mix(p[1], q[1], e), yaw: mix(p[2], q[2], e), pitch: 0 }; }, look = this.s.look, e = this.k;
    return { k: smooth(0, 0.95, u), x: 0, y: mix(TOP.y, LOW.y, e), z: mix(TOP.z, LOW.z, e), back: mix(TOP.back, LOW.back, e), bow: mix(TOP.bow, LOW.bow, e), head: [0.02 - look.y * 0.25, look.x * 0.4, 0], R: foot("R", 0.02, 0.5), L: foot("L", 0.5, 0.98) };
  }
  /** Both arms: at its sides when it stands, straight ahead when it is down. */
  hands(h) {
    if (!this.from) this.from = { L: [...h.L], R: [...h.R] }; const S = this.sit, up = SHOULDER[1], over = SHOULDER[2], a = S.k * S.back, b = S.k * S.bow;
    const px = 0.12 * (1 - S.k), y = mix(2.825, S.y, S.k) + up * Math.cos(a) + over * Math.cos(b), z = mix(-0.02, S.z, S.k) + up * Math.sin(a) + over * Math.sin(b), swing = 0.06 + 1.44 * smooth(0, 0.85, this.k), to = smooth(0, 0.6, this.u);
    for (const [n, d] of [["L", -1], ["R", 1]]) { const x = px + d * mix(1.2, 0.74, smooth(0, 0.8, this.k)), v = [0, -Math.cos(swing), Math.sin(swing)], goal = [x, y + ARM * v[1], z + ARM * v[2], 0.02 * d, v[1], v[2] + 0.05, -d * 0.95, -0.12, 0.05, d * 0.6, -0.5, -0.6, 0.12, 0.13, 0.14, 0.16, 0.12, 0.6, 0.03]; for (let i = 0; i < 19; i++) h[n][i] = mix(this.from[n][i], goal[i], to); }
  }
}
/** The moment at which a smooth move has come this far. */
const inverse = (k) => { let a = 0, b = 1; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; m * m * (3 - 2 * m) < k ? (a = m) : (b = m); } return a; };
