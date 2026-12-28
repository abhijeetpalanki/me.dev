// For the button Chest: the small planet beats like the heart of someone in love. Twice in a row it shoots out of the chest on a spring, and snaps back.
import { Quaternion, Vector3 } from "three";
import { BEAT } from "./pose.js";
import { BONES, CHEST } from "./robot.js";
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const GOLD = [0.83, 0.48, 0.15, 1, 0, 0, 0, 0.24], DARK = [0.03, 0.026, 0.022, 0.6, 0, 0, 0, 0.4], TURNS = 5, EACH = 14, WIRE = 0.021, WIDE = 0.105, FOOT = 0.03;
/** One whole beat, and the two thumps in it: when each begins and how far it goes. */
const ALL = 1.45, THUMPS = [[0, 1], [0.42, 0.72]], OUT = 0.13, STAY = 0.07, IN = 0.19;

export class Heart {
  constructor(stage) {
    this.s = stage; this.beat = this.swell = this.kick = 0; this.t = 0; this.beats = 0; this.full = 0; const n = TURNS * EACH + 2, f = (k) => new Float32Array(n * k), list = Array.from({ length: n }, (_, i) => ({ p: [i * 0.37, 0, 0], s: [0.1, 0.1, 0.1], color: 0, cut: 0, bend: [0, 0, 0, 0, 0, 0, 0, 0] }));
    this.C = { n, nPlates: 0, list, robot: new Uint8Array(n), P: f(4), Q: f(4), S: f(4), LA: f(4), LE: f(4), dim: new Float32Array([1]) }; for (let i = 0; i < n; i++) { const c = i === n - 2 ? DARK : GOLD; this.C.LA.set(c.slice(0, 4), i * 4); this.C.LE.set(c.slice(4), i * 4); this.C.P[i * 4 + 3] = 2.001; this.C.Q[i * 4 + 3] = 1; }
    this.set = stage.crowd(this.C, 1); this.show(false);
  }
  show(on) { this.seen = on; this.set.all.visible = on; for (const m of this.set.shadow) m.visible = on; for (const m of [this.set.meshes[2], this.set.meshes[3]]) m.visible = on && !!this.s.mirrorOn; }
  /** Is the planet on its way out or back? Then the doors wait. */
  get out() { return this.beat > 0.004; }
  drop() { this.beat = this.swell = this.kick = this.t = this.full = 0; this.show(false); }
  /** live: the chest is wide open and someone asked for it. */
  step(dt, live, still) {
    if (still || (!live && !this.out && Math.abs(this.swell) < 0.002)) { this.beat = this.swell = this.kick = this.full = 0; this.t = -0.35; return; }
    this.t += dt; if (this.t >= ALL && live) { this.t -= ALL; this.beats++; this.full = 1; } const size = this.full ? 1 : 0.8; let far = 0, bump = 0, last = 9;
    for (const [at, k] of THUMPS) { const t = this.t - at; if (t < 0 || (!live && t < dt && this.beat === 0)) continue; last = t; const p = t < OUT ? 1 - (1 - t / OUT) ** 3 : t < OUT + STAY ? 1 : 1 - ((t - OUT - STAY) / IN) ** 2; if (t < OUT + STAY + IN) far = Math.max(far, k * Math.max(0, p)); bump = t < 0.09 ? k * smooth(0, 0.09, t) : k * Math.exp(-(t - 0.09) * 7) * Math.cos((t - 0.09) * 15); }
    if (!live && this.t > THUMPS[1][0] - 0.02 && this.beat === 0) this.t = 9; this.beat = far * size; this.kick = bump * size; const after = last - OUT - STAY - IN; this.swell = 0.42 * far * size - (after > 0 ? 0.07 * Math.exp(-after * 9) * Math.cos(after * 26) : 0);
  }
  /** The spring between the back of the chest and the planet, after the robot has moved. */
  put() {
    const on = this.out && this.s.open > 0.9; if (on !== this.seen) this.show(on); if (!on) return; const B = this.s.uniforms.uBones.value, o = BONES.chest * 8, q = new Quaternion().fromArray(B, o + 4), from = V().fromArray(B, o), c = CHEST.core, C = this.C, last = C.n - 1;
    const end = c[2] + 0.26 + BEAT * this.beat - 0.232 * (1 + this.swell), long = Math.max(0.02, end - FOOT), wide = WIDE * (1 - 0.22 * this.beat), turn = 2 * Math.PI, steps = TURNS * EACH, piece = Math.hypot((turn * wide) / EACH, long / steps) * 1.12, lean = Math.atan2(long / steps, (turn * wide) / EACH);
    const place = (i, p, r, s) => { p.applyQuaternion(q).add(from); r.premultiply(q); C.P.set([p.x, p.y, p.z], i * 4); C.Q.set([r.x, r.y, r.z, r.w], i * 4); C.S.set(s, i * 4); }, thin = WIRE * smooth(0.03, 0.12, this.beat);
    for (let i = 0; i < steps; i++) { const a = ((i + 0.5) / EACH) * turn, w = wide * (1 - 0.66 * smooth(0.55, 0.9, i / steps)), r = new Quaternion().setFromAxisAngle(V(0, 0, 1), a + Math.PI / 2).multiply(new Quaternion().setFromAxisAngle(V(0, 1, 0), -lean)); place(i, V(c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w, FOOT + (long * (i + 0.5)) / steps), r, [piece * (0.3 + (0.7 * w) / wide), thin, thin]); }
    place(last - 1, V(c[0], c[1], FOOT - 0.02), new Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 4), [0.2, 0.2, 0.03]); place(last, V(c[0], c[1], FOOT - 0.005), new Quaternion(), [0.15, 0.15, 0.034]); for (const a of this.set.fly) a.needsUpdate = true;
  }
}
