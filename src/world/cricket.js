// Cricket, for the button Whole: a bat in its left hand, a ball that it tosses with the other, and the stumps behind it.
import { Quaternion, Vector3 } from "three";
import { BALL, basis, seatOf } from "./ball.js";
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const INK = { ivory: [0.5, 0.45, 0.375, 0, 0, 0, 0, 0.42], gold: [0.83, 0.48, 0.15, 1, 0, 0, 0, 0.24], black: [0.012, 0.0118, 0.012, 0.3, 0, 0, 0, 0.5] };
/** The bat stands on its toe next to the left boot. top: the end of the handle. down: toward the toe. Both, and the hand on it, were worked out so that the arm hangs and no finger is in the handle. */
const BAT = { long: 2.62, wide: 0.4, top: V(1.4014, 2.4970, -0.4), down: V(-0.1074, -0.9366, 0.3334) };
const HANDLE = [1.3479, 2.4882, -0.1623, 0.5212, -0.7294, -0.4432, -0.7501, -0.1438, -0.6455, -0.1294, -0.6136, 0.2328, 0.5082, 0.9708, 1.0404, 0.9665, 0.2743, 0.858, 0.0081];
/** The other hand holds the ball, palm up. */
const PALM = [-1.12, 3.04, 0.8, -0.42, 0, 0.9, 0, 1, 0, -0.5, -0.7, -0.6];
const STUMPS = { x: -1.36, z: -0.8, tall: 2.08, apart: 0.29 };
const G = 11;

/** The bat's own space: y runs up the handle, x across the blade, z out of its face. */
const batBlocks = () => {
  const B = [], box = (from, to, w, d, ink, z = 0, turn = 0) => B.push({ p: [0, -(from + to) / 2, z], s: [w, to - from, d], turn, ink: INK[ink] });
  for (const t of [0, Math.PI / 4]) { box(0.05, 0.98, 0.087, 0.087, "black", 0, t); box(0, 0.05, 0.1, 0.1, "gold", 0, t); }
  box(0.9, 1.0, 0.15, 0.1, "ivory"); box(1.0, 1.06, 0.27, 0.105, "ivory"); box(1.06, 1.12, 0.35, 0.11, "ivory"); box(1.12, 1.3, BAT.wide, 0.11, "ivory");
  box(1.3, 1.345, BAT.wide + 0.006, 0.116, "gold"); box(1.345, 1.42, BAT.wide, 0.11, "ivory"); box(1.42, 1.445, BAT.wide + 0.006, 0.116, "black"); box(1.445, 2.5, BAT.wide, 0.11, "ivory"); box(2.5, 2.54, BAT.wide + 0.006, 0.116, "gold"); box(2.54, BAT.long, BAT.wide - 0.03, 0.105, "ivory");
  box(1.2, 2.46, 0.2, 0.07, "ivory", -0.088); box(1.5, 2.4, 0.08, 0.04, "gold", -0.14);
  return B;
};
/** Three stumps in a row, with two bails on top. */
const stumpBlocks = () => {
  const B = [], T = STUMPS;
  for (const i of [-1, 0, 1]) for (const turn of [0, Math.PI / 4]) { const x = T.x + i * T.apart; B.push({ p: [x, T.tall / 2, T.z], s: [0.092, T.tall, 0.092], turn, ink: INK.ivory }, { p: [x, 0.4, T.z], s: [0.1, 0.05, 0.1], turn, ink: INK.gold }, { p: [x, T.tall - 0.2, T.z], s: [0.1, 0.09, 0.1], turn, ink: INK.gold }); }
  for (const i of [-0.5, 0.5]) { const x = T.x + i * T.apart; B.push({ p: [x, T.tall + 0.026, T.z], s: [T.apart - 0.02, 0.045, 0.045], turn: 0, ink: INK.gold }, { p: [x, T.tall + 0.027, T.z], s: [0.1, 0.062, 0.062], turn: 0, ink: INK.gold }); }
  return B;
};

export class Cricket {
  /** How long it takes to get everything out, and to put it away. */
  static IN = 1.25;
  constructor(stage) {
    this.s = stage; this.on = false; this.want = false; this.u = 0; this.t = 0; this.toss = null; this.wait = 0.5; this.tosses = 0; this.high = 0; this.seed = 7; this.lift = 0; this.open = 1; this.from = null; this.fly = 0;
    const y = BAT.down.clone().negate(), z = V(0, 0, 1).addScaledVector(y, -y.z).normalize(), q = basis(y.clone().cross(z), y, z), about = V(0, 1, 0);
    // everything where it stands, before the robot is turned
    const solid = [...batBlocks().map((b) => ({ ...b, of: 0, at: V(...b.p).applyQuaternion(q).add(BAT.top), q: q.clone().multiply(new Quaternion().setFromAxisAngle(about, b.turn)) })), ...stumpBlocks().map((b) => ({ ...b, of: 1, at: V(...b.p), q: new Quaternion().setFromAxisAngle(about, b.turn) }))];
    // gold points that come in along straight lines, all by the same measure, so no two of them meet
    let r = 77; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, points = [], heart = [V(BAT.top.x, 0, 0.2), V(STUMPS.x, 0, STUMPS.z)], away = [V(0.15, 0.12, -1.2), V(-0.6, 0.2, -0.5)];
    solid.forEach((b) => { if (Math.max(...b.s) < 0.12 || b.turn) return; const n = Math.max(1, Math.round((b.s[0] * b.s[1] + b.s[1] * b.s[2]) * 55)); for (let i = 0; i < n; i++) { const p = V((rnd() - 0.5) * b.s[0], (rnd() - 0.5) * b.s[1], (rnd() - 0.5) * b.s[2]).applyQuaternion(b.q).add(b.at); points.push({ of: b.of, at: p, off: p.clone().sub(heart[b.of]).multiplyScalar(0.4).add(away[b.of]), late: 0.4 * rnd(), s: [0.045, 0.045, 0.045], ink: INK.gold, q: new Quaternion() }); } });
    this.solids = solid.length; const list = [...solid, ...points].map((b) => ({ ...b, p: b.at.toArray(), color: 0, cut: 0, bend: [0, 0, 0, 0, 0, 0, 0, 0] })), n = list.length, f = (k) => new Float32Array(n * k);
    this.C = { n, nPlates: 0, list, robot: new Uint8Array(n), P: f(4), Q: f(4), S: f(4), LA: f(4), LE: f(4), dim: new Float32Array([1]) }; list.forEach((b, i) => { this.C.LA.set(b.ink.slice(0, 4), i * 4); this.C.LE.set(b.ink.slice(4), i * 4); this.C.P[i * 4 + 3] = 2.001; });
    this.set = stage.crowd(this.C, 1); this.seat = seatOf(PALM, -1); this.show(false);
  }
  show(on) { this.set.all.visible = on; for (const m of this.set.shadow) m.visible = on; for (const m of [this.set.meshes[2], this.set.meshes[3]]) m.visible = on && !!this.s.mirrorOn; this.ball?.show(on); }
  random() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  /** Asks for it. It begins as soon as the robot stands there with its chest closed. */
  start() { this.want = true; }
  /** Asked for again: the next throw goes higher. */
  more() { this.high = 1; this.wait = Math.min(this.wait, 0.1); }
  /** Puts everything away. */
  stop() { this.want = false; }
  /** At once, because the picture changes behind a curtain. */
  drop() { this.want = this.on = false; this.u = 0; this.toss = null; this.show(false); }

  /** One moment. free: the robot stands there and has nothing else to do. */
  step(dt, free, still) {
    if (!this.on) { if (!this.want || !free) return; this.on = true; this.u = still ? 1 : 0; this.t = 0; this.toss = null; this.wait = 0.45; this.tosses = 0; this.from = null; this.lift = 0; this.open = 1; this.high = 0; this.ball = this.s.ball; this.show(true); }
    // it catches the ball before it puts it away
    const back = !this.want && !this.toss; this.u = still ? (back ? 0 : 1) : clamp(this.u + (back ? -dt / 0.8 : dt / Cricket.IN));
    if (this.u === 0 && back) return this.drop();
    if (still) { this.toss = null; this.lift = 0; this.open = 0; } else this.play(dt); this.put(still);
  }
  /** Up, down and into the hand, a little different every time. */
  play(dt) {
    this.fly = 0; if (this.u < 1 || (!this.want && !this.toss)) { this.lift = 0; return; }
    if (!this.toss) { this.lift = 0; if ((this.wait -= dt) > 0) return; const h = this.high ? 0.95 : 0.34 + 0.3 * this.random(); this.high = 0; const v = Math.sqrt(2 * G * h); this.toss = { t: 0, v, land: 0.31 + (2 * v) / G }; this.tosses++; }
    const T = this.toss; T.t += dt; const t = T.t, L = T.land; // the hand dips, throws, comes back, and gives way when the ball lands in it
    this.lift = t < 0.22 ? -0.15 * smooth(0, 0.22, t) : t < 0.4 ? mix(-0.15, 0.15, smooth(0.22, 0.4, t)) : t < L ? 0.15 * (1 - smooth(0.4, L - 0.02, t)) : -0.09 * Math.sin(Math.PI * clamp((t - L) / 0.32)) ;
    this.open = smooth(0.02, 0.2, t) * (1 - smooth(L + 0.01, L + 0.17, t)); this.fly = t > 0.31 && t < L ? T.v * (t - 0.31) - 0.5 * G * (t - 0.31) ** 2 - this.lift : 0;
    if (t > L + 0.34) { this.toss = null; this.wait = this.tosses % 4 === 3 ? 1.3 + 0.9 * this.random() : 0.12 + 0.4 * this.random(); }
  }
  /** Where it looks: at the ball while that is in the air, and otherwise at the visitor. */
  get gaze() { return this.on && this.toss && this.toss.t > 0.12 && this.toss.t < this.toss.land + 0.1 ? [clamp(this.ball.at.x / 1.9, -1, 1), clamp((this.ball.at.y - 4.5) / 1.5, -1, 0.4)] : null; }

  /** Both hands, in place of what they would do. h: the 19 numbers of each, as they are now. */
  hands(h) {
    const u = this.u; if (!this.from) this.from = { L: [...h.L], R: [...h.R] }; const F = this.from;
    // the palm comes to the handle from outside, open, and then the fingers close
    const near = [...HANDLE], m = V(HANDLE[6], HANDLE[7], HANDLE[8]), shut = smooth(0.78, 0.98, u), k = 1 - smooth(0.6, 0.84, u), reach = smooth(0.3, 0.64, u); near[0] -= 0.3 * k * m.x; near[1] -= 0.3 * k * m.y; near[2] -= 0.3 * k * m.z; const loose = [0.12, 0.12, 0.14, 0.16, 0, 1.2, 0.06];
    for (let i = 12; i < 19; i++) near[i] = mix(loose[i - 12], HANDLE[i], shut);
    for (let i = 0; i < 19; i++) h.R[i] = mix(F.R[i], near[i], reach);
    const up = [...PALM, ...BALL.shut.map((v, i) => mix(v, BALL.wide[i], this.u < 1 ? 1 - smooth(0.74, 0.96, u) : this.open))], to = smooth(0, 0.4, u); up[1] += this.lift; for (let i = 0; i < 19; i++) h.L[i] = mix(F.L[i], up[i], to);
  }
  /** Puts the blocks, the points and the ball where they are now. */
  put(still) {
    const C = this.C, u = this.u, turn = new Quaternion().setFromAxisAngle(V(0, 1, 0), this.s.yaw), when = [[0.02, 0.4], [0.05, 0.7]].map(([a, b]) => clamp((u - a) / (b - a)));
    C.list.forEach((b, i) => {
      const o = i * 4, g = when[b.of], p = b.at.clone(), r = b.q.clone(); let k;
      if (i < this.solids) { k = smooth(0.45, 1, g); C.S.set([b.s[0] * k, b.s[1] * (k > 0 ? 1 : 0), b.s[2] * k], o); }
      else { const e = smooth(b.late, b.late + 0.55, g); p.addScaledVector(b.off, 1 - e); k = still || g >= 1 ? 0 : smooth(0, 0.12, g) * (1 - smooth(0.93, 1, g)); C.S.set(b.s.map((v) => v * k), o); }
      p.applyQuaternion(turn); r.premultiply(turn); C.P.set([p.x, p.y, p.z], o); C.Q.set([r.x, r.y, r.z, r.w], o);
    });
    for (const a of this.set.fly) a.needsUpdate = true;
    const T = this.toss, spin = T && this.fly > 0 ? Math.PI * 2 * smooth(0, 1, (T.t - 0.31) / (T.land - 0.31)) : 0, at = V(PALM[0], PALM[1] + this.lift + this.fly, PALM[2]).add(this.seat).applyQuaternion(turn);
    const tip = new Quaternion().setFromAxisAngle(V(0, 0, 1), 1.12).premultiply(new Quaternion().setFromAxisAngle(V(1, 0, 0), -spin)).premultiply(turn); this.ball.put(at, tip, still ? 1 : clamp((u - 0.32) / 0.42), still, V(0, 1, 0));
  }
}
