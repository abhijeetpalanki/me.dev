// The crew of six. Six small robots with the big one's head, one for each kind of work, and the cube they finish together.
// Bones first, then parts on bones, like the big robot. Everything here is in a robot's own space, then made smaller and put in its place.
import { Matrix4, Quaternion, Vector3 } from "three";
import { BONES, COLOR, CUT, robotPieces } from "./robot.js";
import { aim, reach, turn } from "./pose.js";
import { CREW, MEDAL } from "../content/skills.ts";

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), W = COLOR.green, D = COLOR.dark, G = COLOR.brass, LIT = COLOR.glow, I = new Quaternion();
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), ease = (t) => t * t * (3 - 2 * t), step = (a, b, t) => ease(clamp((t - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k;
/** How small they are, how far apart, how high a floor of them is, how far the cube hovers over a hand, and the cube's side. */
export const U = 0.6, GAP = 1.96 * U, UP = 1.545 * U, HOVER = 0.44, CUBE = 0.5;
export const HEAD = 1.16, SHAPE = { hip: 0.78, hipX: 0.15, thigh: 0.36, shoulderX: 0.7, shoulderY: 0.6, arm: 0.38, fore: 0.36, head: 0.63 };
export const NAMES = CREW.map((c) => c.name), [FRONT, BACK, AI_, TEST, SHIP, WATCH] = [0, 1, 2, 3, 4, 5];
export const AT = [[-GAP, 0, 0], [0, 0, 0], [GAP, 0, 0], [GAP / 2, UP, 0], [-GAP / 2, UP, 0], [0, UP * 2, 0]].map((p) => V(...p)), YAW = [0.1, 0, -0.1, 0, 0, 0], ROOT = YAW.map((y) => turn(0, y, 0));

// ---- bones of one small robot
export const B = { body: 0, head: 1, browL: 2, browR: 3, armL: 4, armR: 5, foreL: 6, foreR: 7, palmL: 8, palmR: 9, fingers: 10, thighL: 26, thighR: 27, shinL: 28, shinR: 29, footL: 30, footR: 31, tool: 32, flag: 33, medal: 33 }, BN = 48;
/** Where the medal hangs: from the bar between the body and the left shoulder. */
const MEDAL_AT = V(-0.5, 0.58, 0.232);
const finger = (side, i, j) => B.fingers + side * 8 + i * 2 + j;

/** The parts of one small robot, cut with the big robot's own tools. */
export function* kitPieces() {
  let tools = null; const made = yield* robotPieces(1, (k) => { tools = k; }); yield; const { plate, tube, ball, out } = tools, one = { bone: "pelvis" };
  const cutOut = (make) => { const n = out.length; make(); return out.splice(n).map(({ p, q, s, bend, color, cut, plate: isPlate }) => ({ p, q, s, bend, color, cut: cut ?? 0, plate: !!isPlate })); };
  const box = (x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0, extra = {}) => { const q = turn(rx, ry, rz); out.push({ p: [x, y, z], q: [q.x, q.y, q.z, q.w], s: [sx, sy, sz], bend: [0, 0, 0, 0, 0, 0, 0, 0], color, cut: 0, ...extra }); };
  const row = (S, n, a, b, color, o = {}) => { for (let i = 0; i < n; i++) plate(one.bone, S, (i - 0.5) / n, (i + 0.5) / n, a, b, { t: 0.05, color, gap: 0.012, ...o }); };
  const pick = (name) => made.filter((b) => b.bone === BONES[name] && !b.inner && (name !== "head" || b.p[2] > -0.26 * HEAD || b.p[1] > 0.72 * HEAD)).map(({ p, q, s, bend, color, cut, plate: isPlate }) => ({ p, q, s, bend, color: color === COLOR.teal ? W : name === "head" && color === LIT && s[0] * s[1] > 0.03 ? D : color, cut: cut ?? 0, plate: !!isPlate }));
  const part = {
    head: pick("head"), browL: pick("browL"), browR: pick("browR"),
    body: cutOut(() => {
      const S = tube(0.66, 0.06, [[0.38, 0.22, 0.22], [0.45, 0.27, 0.25], [0.41, 0.26, 0.23], [0.29, 0.2, 0.18]], 2.6); row(S, 10, 0.02, 0.48, W, { cut: CUT.line }); row(S, 10, 0.5, 0.84, W); row(S, 8, 0.86, 1, G, { lift: 0.014, gap: 0.004 });
      box(0, 0.36, 0, 0.56, 0.5, 0.3, D); for (const s of [-1, 1]) { box(s * 0.46, 0.6, 0, 0.22, 0.13, 0.17, W); box(s * 0.36, 0.6, 0, 0.05, 0.16, 0.2, G); } box(0, 0.69, 0, 0.3, 0.05, 0.22, G); box(0, 0, 0, 0.3, 0.12, 0.22, D);
    }),
    sign: cutOut(() => { box(0, 0, 0, 0.6, 0.3, 0.05, D); for (const s of [-1, 1]) { box(0, s * 0.165, 0.005, 0.68, 0.035, 0.07, G); box(s * 0.322, 0, 0.005, 0.035, 0.3, 0.07, G); } }),
    shoulder: cutOut(() => { const S = ball([0, 0, 0], [0.15, 0.15, 0.15]); box(0, 0.145, 0, 0.11, 0.03, 0.11, G); row(S, 6, 0.18, 0.62, W); box(0, 0, 0, 0.16, 0.16, 0.16, D); }),
    arm: cutOut(() => { box(0, -0.22, 0, 0.1, 0.24, 0.1, D); for (const y of [-0.17, -0.27]) box(0, y, 0, 0.125, 0.03, 0.125, G); }),
    fore: cutOut(() => { box(0, 0, 0, 0.13, 0.12, 0.13, D); const S = tube(-0.04, -0.31, [[0.1, 0.1, 0.1], [0.13, 0.13, 0.13], [0.125, 0.125, 0.125]], 2.2); row(S, 6, 0, 0.72, W); row(S, 6, 0.76, 1, G, { lift: 0.02, gap: 0.004 }); }),
    palm: cutOut(() => { box(0, -0.1, 0, 0.2, 0.17, 0.085, G, 0, 0, 0, { cut: CUT.line }); box(0, -0.1, 0.045, 0.1, 0.08, 0.02, D); }),
    finger: cutOut(() => box(0, -0.05, 0, 0.06, 0.095, 0.062, G)), tip: cutOut(() => box(0, -0.038, 0, 0.054, 0.075, 0.056, G)),
    thigh: cutOut(() => { box(0, -0.18, 0, 0.13, 0.26, 0.13, D); box(0, -0.12, 0, 0.17, 0.045, 0.17, G); }),
    shin: cutOut(() => { const S = tube(0.06, -0.3, [[0.1, 0.12, 0.1], [0.14, 0.145, 0.14], [0.135, 0.14, 0.14]], 2.4); row(S, 6, 0, 0.8, W); row(S, 6, 0.83, 1, G, { lift: 0.012, gap: 0.004 }); }),
    foot: cutOut(() => { box(0, -0.025, 0.06, 0.24, 0.05, 0.38, D); box(0, 0.055, -0.02, 0.22, 0.1, 0.2, W); box(0, 0.045, 0.16, 0.225, 0.085, 0.16, G); }),
    // tools are drawn round the middle of the grip: y runs up the handle, z looks at the visitor
    ring: cutOut(() => { const y = 0.585, r = 0.215; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; box(Math.sin(a) * r, y + Math.cos(a) * r, 0, 0.099, 0.046, 0.07, G, 0, 0, -a); } box(0, 0, 0, 0.046, 0.44, 0.046, D); box(0, 0.29, 0, 0.075, 0.13, 0.075, G); box(0, -0.235, 0, 0.07, 0.03, 0.07, G); }),
    wrench: cutOut(() => { box(0, -0.1, 0, 0.05, 1.12, 0.046, G); box(0, 0.485, 0, 0.27, 0.12, 0.1, G); for (const s of [-1, 1]) { box(s * 0.145, 0.6, 0, 0.1, 0.17, 0.1, G, 0, 0, s * -0.12); box(s * 0.122, 0.716, 0, 0.1, 0.07, 0.1, G); } box(0, 0.485, 0.054, 0.07, 0.05, 0.012, D); box(0, -0.7, 0, 0.12, 0.08, 0.08, G); box(0, -0.7, 0.043, 0.05, 0.035, 0.012, D); }),
    stamp: cutOut(() => { const y = 0.4; box(0, 0, 0, 0.046, 0.46, 0.046, D); box(0, -0.245, 0, 0.09, 0.04, 0.09, G); box(0, y, 0, 0.31, 0.31, 0.07, G); box(0, y, 0.042, 0.25, 0.25, 0.02, D); box(-0.052, y - 0.02, 0.06, 0.032, 0.095, 0.014, LIT, 0, 0, 0.75, { tick: true }); box(0.028, y + 0.012, 0.06, 0.032, 0.17, 0.014, LIT, 0, 0, -0.62, { tick: true }); }),
    pole: cutOut(() => { box(0, 0.66, 0, 0.04, 1.36, 0.04, G); box(0, 1.37, 0, 0.08, 0.06, 0.08, G); }), cell: cutOut(() => box(0, 0, 0, 0.104, 0.104, 0.028, W)),
    // a gold medal that hangs from the sign. y runs down from the hook
    medal: cutOut(() => { const y = -0.15, r = 0.092; box(0, 0.004, -0.064, 0.045, 0.036, 0.16, G); box(0, -0.034, 0, 0.034, 0.04, 0.02, G); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; box(Math.sin(a) * r, y + Math.cos(a) * r, 0, 0.0455, 0.04, 0.04, G, 0, 0, -a); } box(0, y, 0, 0.095, 0.095, 0.026, W, 0, 0, Math.PI / 4); box(0, y, 0.0195, 0.044, 0.044, 0.012, LIT, 0, 0, Math.PI / 4); }),
    horns: cutOut(() => { for (const s of [-1, 1]) { box(s * 0.1, 0.08, 0, 0.035, 0.16, 0.035, G, 0, 0, s * -0.2); box(s * 0.12, 0.18, 0, 0.08, 0.08, 0.08, LIT, 0, 0.6, 0.6); } }),
  };
  return { part, made, plate, tube, ball, out, cutOut };
}
/** Puts one small robot's parts on its bones. add(bone, part, where, at, turn) is the caller's. */
export function dressBot(add) {
  add(B.body, "body", "core"); add(B.body, "sign", "core", V(0, 0.36, 0.305), turn(-0.04, 0, 0)); add(B.head, "head", "head"); add(B.browL, "browL", "head"); add(B.browR, "browR", "head");
  for (const [side, k, d] of [[0, "L", -1], [1, "R", 1]]) {
    add(B.body, "shoulder", "core", V(d * SHAPE.shoulderX, SHAPE.shoulderY, 0)); add(B["arm" + k], "arm", "up" + k); add(B["fore" + k], "fore", "low" + k); add(B["palm" + k], "palm", "low" + k); for (let i = 0; i < 4; i++) { add(finger(side, i, 0), "finger", "low" + k); add(finger(side, i, 1), "tip", "low" + k); }
    add(B["thigh" + k], "thigh", "leg"); add(B["shin" + k], "shin", "leg"); add(B["foot" + k], "foot", "leg");
  }
}
/** The same, all at once. */
export function kit() { const work = kitPieces(); for (;;) { const { done, value } = work.next(); if (done) return value; } }
/** Every block of the six. Plates first, then plain blocks, then the cube's. */
export function buildCrew(tools = kit()) {
  const list = [], { part } = tools; const tick = new Set(part.stamp.slice(-2)), add = (robot, bone, name, where, at = null, q = null, over = {}) => part[name].forEach((b) => { const p = V(...b.p), r = new Quaternion(...b.q); if (at) { p.applyQuaternion(q ?? I).add(at); r.premultiply(q ?? I); } list.push({ ...b, p: p.toArray(), q: [r.x, r.y, r.z, r.w], robot, bone, part: where, tick: tick.has(b), ...over }); });
  for (let r = 0; r < 6; r++) {
    dressBot((...a) => add(r, ...a));
    if (r === BACK) add(r, B.tool, "wrench", "tool"); if (r === AI_) { add(r, B.tool, "horns", "tool"); add(r, B.medal, "medal", "tool"); } if (r === TEST) add(r, B.tool, "stamp", "tool"); if (r === WATCH) add(r, B.tool, "ring", "tool"); if (r === SHIP) { add(r, B.tool, "pole", "tool"); for (let i = 0; i < 15; i++) add(r, B.flag + i, "cell", "tool", null, null, { color: (Math.floor(i / 3) + (i % 3)) % 2 ? D : W }); }
  }
  list.forEach((b) => { b.s = b.s.map((v) => v * U); b.bend = b.bend.map((v, i) => (i === 3 || i === 6 ? v : v * U)); }); return [...list.filter((b) => b.plate), ...list.filter((b) => !b.plate)];
}

// ---- where hands go. p: place, down: where the fingers point, palm: where the palm looks, pole: where the elbow goes
export const grip = (d) => ({ p: [d * 0.7, 1.62, 0.54], down: [d * -0.05, 1, -0.05], palm: [0, -0.05, -1], pole: [d * 0.3, -1, 0.7], curl: 0.25 }), tray = (x, y, z) => ({ p: [x, y, z], down: [0, 0.03, 1], palm: [0, 1, -0.03], pole: [Math.sign(x), -0.8, -0.3], curl: 0.03 });
export const low = (d) => ({ p: [d * 0.99, 0.98, 0.16], down: [d * 0.12, -1, 0.35], palm: [-d, 0, 0.35], pole: [d, -0.3, -0.7], curl: 0.35 }), near = (d) => ({ p: [d * 1.12, 1.56, 0.26], down: [d * 0.2, 0.9, 0.2], palm: [-d * 0.25, -0.2, 0.9], pole: [d, 0.1, -0.5], curl: 0.2 });
export const up = (d, w = 0) => ({ p: [d * (1.03 + 0.03 * w), 1.93, 0.22], down: [d * (0.12 + 0.24 * w), 1, 0.05], palm: [0, 0.05, 1], pole: [d, -0.4, -0.6], curl: 0.05 }), wave = (d, w = 0) => ({ p: [d * (0.98 + 0.05 * w), 1.74, 0.22], down: [d * (0.1 + 0.28 * w), 1, 0.05], palm: [0, 0.05, 1], pole: [d, -0.4, -0.6], curl: 0.1 });
export const fist = (d, x, y, z, upward) => { const u = V(...upward).normalize(), f = V(-d * 0.35, 0, 1), dn = f.sub(u.clone().multiplyScalar(f.dot(u))).normalize(), pm = u.clone().cross(dn).multiplyScalar(-d).normalize(); return { p: [x, y, z], down: dn.toArray(), palm: pm.toArray(), pole: [d, -0.9, -0.3], curl: 1.2, fist: true }; };
export const mixA = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), blend = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : { p: mixA(a.p, b.p, k), down: mixA(a.down, b.down, k), palm: mixA(a.palm, b.palm, k), pole: mixA(a.pole, b.pole, k), curl: mix(a.curl, b.curl, k), fist: a.fist });
/** The hand that takes the cube, and where. */
const TAKES = [[0, tray(-1.06, 1.24, 0.3)], [0, tray(-0.8, 0.88, 0.5)], [1, tray(1.06, 1.24, 0.3)], [1, tray(1.06, 1.24, 0.3)], [0, tray(-1.06, 1.24, 0.3)], [0, tray(-1.06, 1.24, 0.3)]];
const world = (r, x, y, z) => V(x, y, z).applyQuaternion(ROOT[r]).multiplyScalar(U).add(AT[r]);

/** Arms, hands and legs of one small robot, from where its hands and feet have to be. L: hands left and right. feet: x, how high, z and turn. */
export function limbs(put, inB, L, feet) {
  const H = SHAPE; for (const [side, k, s] of [[0, "L", -1], [1, "R", 1]]) {
    const h = L[side], sh = inB(s * H.shoulderX, H.shoulderY, 0), a = reach(sh, V(...h.p), H.arm, H.fore, V(...h.pole)), q = aim(V(...h.down), V(...h.palm)), c = h.curl; put(B["arm" + k], sh, aim(a.mid.clone().sub(sh), V(0, 0.2, 1))); put(B["fore" + k], a.mid, aim(a.end.clone().sub(a.mid), V(0, 0.3, 1))); put(B["palm" + k], a.end, q);
    for (let i = 0; i < 4; i++) { const thumb = i === 3, root = a.end.clone().add((thumb ? V(s * 0.115, -0.07, 0.01) : V((i - 1) * 0.068, -0.19, 0)).applyQuaternion(q)), q1 = q.clone().multiply(thumb ? (h.fist ? turn(0.12, 0, s * 0.95) : turn(-0.2 - c * 0.4, 0, s * 0.75)) : turn(-c, 0, (i - 1) * 0.14)); put(finger(side, i, 0), root, q1); put(finger(side, i, 1), root.clone().add(V(0, -0.1, 0).applyQuaternion(q1)), thumb ? q1 : q1.clone().multiply(turn(-c, 0, 0))); }
    const f = feet[side], foot = V(f[0], 0.05 + f[1], f[2]), ank = foot.clone().add(V(0, 0.09, -0.02)), hipAt = inB(s * H.hipX, 0, 0), g = reach(hipAt, ank.clone().add(V(0, 0.09, 0)), H.thigh, 0.26, V(s * 0.4, 0, 1)), fw = V(Math.sin(f[3]), 0, Math.cos(f[3])); put(B["thigh" + k], hipAt, aim(g.mid.clone().sub(hipAt), fw)); put(B["shin" + k], g.mid, aim(ank.clone().sub(g.mid), fw)); put(B["foot" + k], foot, turn(0, f[3], 0));
  }
}

// ---- the cube's trip: who has it from when to when. A cracked one goes back to Front first
const GOOD = [[FRONT, 1, 1.1], [BACK, 0.65, 1.05], [AI_, 0.95, 1.05], [TEST, 0.7, 1.5], [SHIP, 0.95, 1.1], [WATCH, 0.6, 1.35]], BAD = [...GOOD.slice(0, 3), [TEST, 0.7, 1.3], [FRONT, 1.25, 1.2], [TEST, 1.25, 1.5], ...GOOD.slice(4)];
const ARC = [[0.12, 0], [0.2, 0.42], [0, 0.3], [0.34, 0.42], [0.5, 0.75], [0.3, 0.55]];
/** The cube waits here, in front of them, for the visitor. */
export const HOME = V(0, 0.166, 1.62), REACH = 1.62;
class Trip {
  constructor(from, bad) { this.from = from.clone(); this.bad = bad; let t = 0; this.stops = (bad ? BAD : GOOD).map(([r, travel, stay]) => { const a = t + travel; t = a + stay; return { r, a, b: t }; }); this.last = this.stops.at(-1); this.end = this.last.b + 1.5; this.t = 0; const first = (r) => this.stops.find((s) => s.r === r); this.mend = bad ? this.stops[4] : null; this.pass = this.stops.filter((s) => s.r === TEST).at(-1); this.doubt = bad ? this.stops[3] : null; this.at = { white: first(FRONT), light: first(BACK), lines: first(AI_), tests: this.pass, frame: first(SHIP) }; }
  /** The hand gives a little when the cube lands, and swings when it leaves. */
  dip(s) { const u = this.t - s.a, v = this.t - s.b; return (u > 0 && u < 0.7 ? -0.112 * Math.sin(u * 9) * Math.exp(-u * 5) : 0) + (v > -0.22 && v < 0 ? -0.05 * Math.sin(((v + 0.22) / 0.22) * 3.14) : 0) + (v >= 0 && v < 0.35 ? 0.05 * Math.sin((v / 0.35) * 3.14) : 0); }
  spot(s, still = false) { const h = TAKES[s.r][1].p; return world(s.r, h[0], h[1] + HOVER + (still ? 0 : this.dip(s)), h[2] + 0.25); }
  /** Where the cube is now, how it is turned, and how far each part of it is finished. */
  cube() {
    const t = this.t; let p = null, spin = 0, tip = 0, prev = null;
    for (const s of this.stops) {
      if (t >= s.a && t <= s.b) { p = this.spot(s); spin = step(s.a + 0.15, s.b - 0.25, t) * Math.PI * 2; }
      else if (t < s.a) {
        const t0 = prev ? prev.b : 0, k = clamp((t - t0) / (s.a - t0)), A = prev ? this.spot(prev, true) : this.from, E = this.spot(s, true), back = prev && (s === this.mend || prev === this.mend), [h, z] = back ? [0.32, 1.05] : ARC[s.r]; tip = ease(clamp((k - 0.12) / 0.66)) * Math.PI * 2 * (E.x > A.x ? 1 : -1);
        if (!prev) p = V(mix(A.x, E.x, ease(clamp(k / 0.8))), mix(A.y, E.y, k) + 4 * 0.42 * k * (1 - k), mix(A.z, E.z, ease(clamp((k - 0.42) / 0.58)))); // from the visitor: up in front of them, then in over the hand
        else if (s.r === AI_) { const F = V(mix(A.x, E.x, 0.5), CUBE * U * 0.5 + 0.02, 0.86), u = k < 0.45 ? k / 0.45 : (k - 0.45) / 0.55; p = k < 0.45 ? V(mix(A.x, F.x, u), mix(A.y, F.y, u) + 0.64 * u * (1 - u), mix(A.z, F.z, ease(u))) : V(mix(F.x, E.x, u), mix(F.y, E.y, u) + 1.36 * u * (1 - u), mix(F.z, E.z, ease(u))); tip = k < 0.45 ? ease(clamp((u - 0.25) / 0.7)) * Math.PI : Math.PI + ease(clamp((u - 0.05) / 0.65)) * Math.PI; }
        else p = V(mix(A.x, E.x, k), mix(A.y, E.y, k) + 4 * h * k * (1 - k), mix(A.z, E.z, k) + 4 * z * k * (1 - k));
      }
      if (p) break; prev = s;
    }
    if (!p) { const k = clamp((t - this.last.b) / 1.35), A = this.spot(this.last, true); p = V(mix(A.x, HOME.x, ease(k)), k < 1 ? Math.max(HOME.y, mix(A.y, HOME.y, k * k) + 4 * 0.42 * k * (1 - k)) : HOME.y, mix(A.z, HOME.z, 1 - (1 - k) ** 2)); spin = ease(k) * Math.PI * 2; } // finished: back to the visitor
    const done = (s, a = 0.25, b = 0.7) => step(mix(s.a, s.b, a), mix(s.a, s.b, b), t), A = this.at;
    return { p, q: new Quaternion().setFromAxisAngle(V(0, 0, 1), -tip).multiply(turn(0, 0.42 + spin, 0)), white: done(A.white), light: done(A.light, 0.4, 0.75), lines: done(A.lines), tests: done(A.tests, 0.15, 0.85), frame: done(A.frame, 0.2, 0.6), crack: this.bad ? done(A.white, 0.6, 0.9) * (1 - done(this.mend, 0.2, 0.6)) : 0 };
  }
}
export const FACE = { L: [0.165, 0.255, 1, 0], R: [0.165, 0.255, 1, 0], low: [0, 0], mouth: [0.5, 0.17, 0, 0], brow: [0.032, -0.05], blush: 0.42, glyph: 2 };
export const EXTRA = 62; // the cube's own blocks

/** Six robots that live: they look, wait, wave, wobble, answer a tap, and pass the cube on. */
export class Crew {
  constructor(tools) {
    const list = (this.list = buildCrew(tools)), m = (this.m = list.length), n = (this.n = m + EXTRA), f = (k) => new Float32Array(n * k); this.nPlates = list.filter((b) => b.plate).length;
    this.P = f(4); this.Q = f(4); this.S = f(4); this.A = f(4); this.E = f(4); this.size = f(3); this.robot = new Uint8Array(n).fill(6); this.bone = new Uint16Array(m); this.home = new Float32Array(m * 3); this.turn = new Float32Array(m * 4); list.forEach((b, i) => { this.size.set(b.s, i * 3); this.robot[i] = b.robot; this.bone[i] = b.robot * BN + b.bone; this.home.set(b.p, i * 3); this.turn.set(b.q, i * 4); });
    this.names = NAMES; this.bones = new Float32Array(6 * BN * 7); this.heads = AT.map(() => ({ p: V(), q: new Quaternion(), face: null })); this.signs = AT.map(() => ({ p: V(), q: new Quaternion(), word: 0 })); this.ticks = 0; this.reset(); this.solve(0); this.place(); this.rest = resting(this); this.LA = this.A; this.LE = this.E;
  }
  reset() { this.t = 0; this.trip = null; this.count = 0; this.pick = -1; this.skill = null; this.skillAt = 0; this.team = null; this.medal = { a: 0, v: 0 }; this.raise = new Float32Array(6); this.hello = 0; this.shake = null; this.look = V(0, 1.7, 7); this.finger = null; this.cube = { p: HOME.clone(), q: turn(0, 0.42, 0), white: 0, light: 0, lines: 0, tests: 0, frame: 0, crack: 0 }; this.show = 0; this.fin = 0; this.unfold = false; this.held = null; this.idle = 0; this.restAt = 0; this.flap = 0; this.quiet = 1; this.rush = 1; this.blink = AT.map((_, i) => ({ at: -9, next: 1 + i * 0.7 })); (this.dim ??= new Float32Array(7)).fill(1); this.panel = 0; }

  /** Lets another shape take their place: hands down, cube gone. For the house the cube first finishes itself and rises. */
  calm(on, unfold = false) { this.leaving = on; this.unfold = on && unfold; if (on) { this.choose(-1); this.shake = null; this.held = null; this.finger = null; } }
  get still() { return this.show === 0 && !this.trip && this.quiet === 1 && this.raise.every((v) => v === 0) && this.panel === 0; }
  /** Picks a robot, and one of its skills. -1 lets everyone go. */
  choose(robot, skill = null) { this.team = null; if (skill === MEDAL && this.skill !== MEDAL) this.ring(); if (this.pick !== robot) this.idle = 0; this.pick = robot; this.skill = skill; this.skillAt = this.t; }
  /** Asks who worked somewhere: those robots raise a hand, and their signs say where. null lets everyone go. */
  gather(robots, word = null) { this.team = robots ? { who: new Set(robots), word } : null; this.idle = 0; }
  /** The medal swings from its hook. */
  ring() { this.medal.v += this.medal.v > 0 ? 3.2 : -3.2; this.idle = 0; }
  /** A swipe across them: five wobble, Back doesn't. */
  wobble(dir) { this.shake = { t: 0, dir }; this.idle = 0; }
  grab(p) { if (this.trip || this.show < 1) return false; this.held = p.clone(); this.idle = 0; return true; }
  drag(p) { if (this.held) { this.held.set(clamp(p.x, -1.7, 1.7), clamp(p.y, HOME.y, 2.4), REACH); this.idle = 0; } }
  /** Lets go of the cube. Thrown, it goes round; otherwise it drops back to its place. */
  drop(thrown) { if (!this.held) return; const p = this.held; this.held = null; if (thrown) this.throwIt(p); }
  throwIt(from = this.cube.p) { if (this.trip || this.show < 1) return; const bad = this.count % 6 === 2; this.count++; this.trip = new Trip(from, bad); this.idle = 0; this.onTrip?.(bad); }

  step(dt, { live = true, calmly = false } = {}) {
    this.t += dt; const t = this.t, lin = (v, on, sec) => clamp(v + (on ? dt : -dt) / sec), here = live && !this.leaving; this.idle += dt; this.hello = here && t < 2.6 ? lin(this.hello, true, 0.4) : lin(this.hello, false, 0.5); this.quiet = lin(this.quiet, !here, 0.45); this.panel = lin(this.panel, here || (this.unfold && !this.trip && this.show > 0 && this.fin < 0.7), 0.3);
    if (this.shake && (this.shake.t += dt) > 1.9) this.shake = null; for (let r = 0; r < 6; r++) { this.raise[r] = lin(this.raise[r], here && (this.pick === r || (this.pick < 0 && !!this.team?.who.has(r))) && !this.near(r), 0.5); const goal = this.pick === r || (this.pick < 0 && (!this.team || this.team.who.has(r))) ? 1 : this.pick < 0 ? 0.42 : 0.26; this.dim[r] += (goal - this.dim[r]) * (1 - Math.exp(-7 * dt)); } this.dim[6] = this.pick < 0 ? this.dim[6] + (1 - this.dim[6]) * (1 - Math.exp(-7 * dt)) : this.dim[6] + (0.45 - this.dim[6]) * (1 - Math.exp(-7 * dt));
    if (this.trip) { this.trip.t += dt; if (this.leaving) this.show = lin(this.show, false, 0.3); if (this.trip.t > this.trip.end || this.show === 0) { this.trip = null; this.restAt = t; this.idle = Math.min(this.idle, 2); this.onTrip?.(null); } } else if (this.unfold && this.show === 1 && this.fin < 1) this.fin = lin(this.fin, true, 0.75); else this.show = lin(this.show, here && t > 0.5, this.unfold ? 0.25 : 0.4); if (!this.unfold) this.fin = lin(this.fin, false, 0.3);
    const C = this.cube; if (this.trip) Object.assign(C, this.trip.cube()); else {
      const f = ease(this.fin), goal = this.held ?? (f ? V(HOME.x, HOME.y + 0.42 * f, HOME.z) : HOME), k = 1 - Math.exp(-(this.held ? 22 : 9) * dt); if (this.unfold) ["white", "lines", "tests", "frame", "light"].forEach((n, i) => (C[n] = Math.max(C[n], step(i * 0.1, 0.35 + i * 0.12, this.fin)))); C.p.lerp(goal, k); if (C.p.distanceTo(goal) < 1e-3) C.p.copy(goal); C.q.slerp(turn(0, 0.42 + 1.57 * f, 0), 1 - Math.exp(-6 * dt)); if (this.unfold) ; else if (this.held || t > this.restAt + 3.2) for (const [n, sec] of [["frame", 0.4], ["tests", 0.4], ["lines", 0.5], ["light", 0.5], ["white", 0.6]]) if (C[n] > 0) { C[n] = lin(C[n], false, sec); break; } // after a while it opens up again, ready for the next throw
      if (here && !calmly && this.pick < 0 && !this.team && !this.held && this.idle > (this.count ? 16 : 5) && this.show === 1 && C.white === 0) this.throwIt(); // left alone, one goes round by itself
    }
    // everybody follows the cube, a robot that answers, or the visitor
    const aimAt = this.trip ? C.p : this.team ? V(0, 1.7, 7) : this.pick >= 0 ? this.heads[this.pick].p : this.held ? C.p : this.finger ?? V(0, 1.7, 7); this.look.lerp(aimAt, 1 - Math.exp(-(this.trip ? 11 : 5) * dt)); const wait = this.trip ? clamp((this.trip.t - 2) / 8) : 0; this.flap += dt * (1 - this.quiet) * (5 + 7 * wait * (this.trip && this.trip.t < this.trip.at.frame.a ? 1 : 0)); for (const b of this.blink) if (t > b.next) { b.at = t; b.next = t + 2 + ((t * 7.3) % 1) * 3.4; }
    { const M = this.medal; M.v += (-46 * M.a - 2.6 * M.v) * dt; M.a = clamp(M.a + M.v * dt, -0.28, 0.28); if (Math.abs(M.a) < 1e-3 && Math.abs(M.v) < 0.02) M.a = M.v = 0; }
    this.solve(dt); this.place();
  }
  /** Is the cube with this robot, or about to be? */
  near(r) { return !!this.trip?.stops.some((s) => s.r === r && this.trip.t > s.a - 1.15 && this.trip.t < s.b + 0.5); }

  /** Where every bone is. */
  solve() {
    const { t, trip } = this, T = trip ? trip.t : -9, H = SHAPE, shake = this.shake ? Math.exp(-this.shake.t * 1.9) * step(0, 0.12, this.shake.t) * (1 - step(1.5, 1.9, this.shake.t)) : 0, sw = this.shake ? Math.sin(this.shake.t * 11) * this.shake.dir : 0, alive = 1 - this.quiet;
    const pass = trip ? step(trip.pass.a + 0.7, trip.pass.a + 0.95, T) * (1 - step(trip.pass.b + 0.9, trip.pass.b + 1.25, T)) : 0; this.ticks = pass;
    for (let r = 0; r < 6; r++) {
      const mine = trip ? trip.stops.filter((s) => s.r === r) : [], late = r === WATCH ? 0.63 : 0; let busy = 0, dip = 0, has = false; for (const s of mine) { busy = Math.max(busy, step(s.a - 0.55, s.a - 0.12, T) * (1 - step(s.b + 0.12 + late, s.b + 0.5 + late, T))); if (T > s.a - 0.05 && T < s.b) has = true; if (T > s.a - 0.1 && T < s.b + 0.4) dip = trip.dip(s); }
      const lift = ease(this.raise[r]), wob = r === BACK ? 0 : shake * (r === WATCH ? 1 - lift : 1), jig = Math.sin(t * 7 + r), hello = ease(this.hello) * jig, L = [null, null]; let sees = 0;
      // hands: what they do at rest, then the cube, then an answer to a tap
      if (r === FRONT) L[0] = blend(low(-1), wave(-1, jig), ease(this.hello)); if (r === AI_) L[1] = blend(low(1), wave(1, jig), ease(this.hello)); if (r === FRONT || r === SHIP) L[1] = grip(1); if (r === BACK || r === AI_) L[0] = grip(-1);
      if (r === BACK) L[1] = fist(1, 0.9, 0.86, 0.4, [0, 1, 0]); if (r === SHIP) L[0] = near(-1); if (r === TEST) { L[1] = near(1); L[0] = fist(-1, mix(-0.86, -0.82, pass), mix(1.2, 1.28, pass), mix(0.51, 0.52, pass), [mix(-0.16, -0.02, pass), 1, mix(0.1, 0.02, pass)]); }
      if (r === WATCH) { const s = trip ? step(trip.last.a + 0.35, trip.last.a + 0.75, T) * (1 - step(trip.last.b + 0.5, trip.last.b + 0.9, T)) : 0; sees = Math.max(s, lift); L[0] = wave(-1, hello + 0.25 * Math.sin(t * 1.3) * alive); L[1] = fist(1, mix(0.98, 0.47, sees), mix(1.26, 1.42, sees), mix(0.42, 0.72, sees), [mix(0.12 + 0.05 * Math.sin(t * 2.4) * alive * (1 - sees), -0.4, sees), 1, mix(0.05, 0.03, sees)]); }
      const [side, plate] = TAKES[r], answer = r === BACK ? plate : up(side ? 1 : -1, 0.35 * Math.sin(t * 6)); L[side] = blend(blend(L[side], answer, lift * (1 - busy)), { ...plate, p: [plate.p[0], plate.p[1] + dip, plate.p[2]] }, busy); if (wob > 0 && r !== WATCH && !busy) { const h = L[side]; L[side] = { ...h, p: [h.p[0], h.p[1] + 0.09 * wob * Math.sin(this.shake.t * 13 + r), h.p[2]] }; }

      const lean = wob * (1 - sees) * (1 - busy), hip = r > 2 ? 0.75 - (r === WATCH ? 0.025 * lean * (1 + sw) * 0.5 : 0) : H.hip, qb = r === WATCH ? turn(0, 0, -0.028 * lean * sw) : I, pel = V(0, hip, 0), inB = (x, y, z) => V(x, y, z).applyQuaternion(qb).add(pel), put = (bone, p, q) => this.bones.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], (r * BN + bone) * 7);
      put(B.body, pel, qb);
      // the head and the eyes
      const hp = inB(0, H.head, 0), h0 = hp.clone().setY(hp.y + 0.45).applyQuaternion(ROOT[r]).multiplyScalar(U).add(AT[r]), me = this.pick === r, d = me ? V(0, 0.15, 6) : this.look.clone().sub(h0), ya = Math.atan2(d.x, Math.max(d.z, 0.55)), pi = Math.atan2(d.y, Math.max(Math.hypot(d.x, d.z), 0.5)), bob = Math.sin(t * 2.1 + r) * 0.006 * alive;
      let yaw = (clamp(ya * 0.3, -0.17, 0.17) - YAW[r] * 0.6) * alive, pitch = clamp(-pi * 0.3, -0.2, 0.2) * alive, lx = clamp(ya * 0.75, -0.9, 0.9), ly = clamp(pi * 0.8, -0.8, 0.8); const N = { ...FACE, L: [...FACE.L], R: [...FACE.R], mouth: [...FACE.mouth], brow: [...FACE.brow] };
      if (has) N.mouth = [0.6, 0.16, 0, 0]; if (r === BACK) { N.L[2] = N.R[2] = 0.86; N.brow = [0.01, 0]; if (lift > 0) pitch += 0.1 * Math.sin(Math.min(this.t - this.skillAt, 1) * Math.PI) * lift; }
      if (r === AI_) { const s = trip?.at.lines, bulb = (s && T > s.a + 0.42 && T < s.b + 0.7) || lift > 0.5, dots = (t * 1.7) % 4.6; N.mouth = [0, 0, 0, 0]; N.glyph = bulb ? 40 : 30 + Math.min(dots, 3); if (!bulb && !this.finger && !trip) { lx = 0.25; ly = 0.85; } }
      if (r === TEST) { const ok = pass > 0.5; N.mouth = [0, 0, 0, 0]; N.glyph = ok ? 20 : 10; if (!ok) { N.L = [0.135, 0.19, 0.8, 0.18]; N.R = [0.15, 0.24, 0.98, 0]; N.brow = [0, 0.12]; N.blush = 0; } if (trip?.doubt && T > trip.doubt.a + 0.3 && T < trip.doubt.b + 0.5) { N.L = [0.15, 0.1, 1, 0]; N.R = [0.18, 0.3, 1, 0]; N.brow = [0, 0.2]; } }
      if (r === FRONT && trip?.mend) { const k = step(trip.doubt.a + 0.5, trip.doubt.a + 0.8, T) * (1 - step(trip.mend.b, trip.mend.b + 0.5, T)); if (k > 0) { N.blush = mix(0.42, 1.6, k); N.mouth = [0.1, 0.08, 0, 0]; N.brow = [0.05 * k, -0.2 * k]; pitch += 0.06 * k; } } if (r === SHIP && trip && T < trip.at.frame.a - 1) { N.mouth = [0.1, 0.1, 0, 0]; N.brow = [0.005, 0.1]; }
      if (r === WATCH && sees > 0) { N.R = [mix(0.165, 0.225, sees), mix(0.255, 0.325, sees), 1, 0]; yaw *= 1 - sees; pitch *= 1 - sees; lx *= 1 - sees; ly *= 1 - sees; } if (wob > 0.05) { N.L[1] = N.R[1] = 0.3; N.L[2] = N.R[2] = 1; if (N.mouth[1]) N.mouth = [0, 0.05, 0.3, 0]; N.brow = [0.06, -0.1]; }
      const bl = t - this.blink[r].at, shut = bl < 0.2 ? 1 - 0.9 * Math.sin((bl / 0.2) * Math.PI) : 1; if (shut < 1) { N.L[1] *= shut; N.R[1] *= shut; }
      const qh = qb.clone().multiply(turn(pitch, yaw, -yaw * 0.25 + bob - (r > 2 ? 0.055 : 0.09) * wob * sw)), browAt = (s) => hp.clone().add(V(s * 0.175, 0.735 + N.brow[0], 0.335).multiplyScalar(HEAD).applyQuaternion(qh)); put(B.head, hp, qh); put(B.browL, browAt(-1), qh.clone().multiply(turn(0, 0, -N.brow[1]))); put(B.browR, browAt(1), qh.clone().multiply(turn(0, 0, N.brow[1])));
      { const h = this.heads[r]; h.p.copy(hp).applyQuaternion(ROOT[r]).multiplyScalar(U).add(AT[r]); h.q.copy(ROOT[r]).multiply(qh); h.look = [lx, ly]; h.face = N; h.mid = h0; const s = this.signs[r], k = this.pick === r && this.skill ? this.skill.signs : null; s.word = this.pick < 0 && this.team?.who.has(r) ? this.team.word : k ? k[Math.floor((t - this.skillAt) / 1.1) % k.length] : r === WATCH && (this.pick === r ? 1 : t % 5 > 2.5) ? "fps" : NAMES[r]; const qs = qb.clone().multiply(turn(-0.04, 0, 0)); s.p.copy(inB(0, 0.36, 0.305).add(V(0, 0.004, 0.034).applyQuaternion(qs))).applyQuaternion(ROOT[r]).multiplyScalar(U).add(AT[r]); s.q.copy(ROOT[r]).multiply(qs); }
      // arms and legs
      limbs(put, inB, L, r > 2 ? [[-0.28, 0, -0.09, -0.1], [0.28, 0, -0.09, 0.1]] : [[-0.2, 0, 0.06, -0.25], [0.2, 0, -0.02, 0.25]]);
      for (const side of [0, 1]) {
        if ((r === TEST && side === 0) || ((r === WATCH || r === BACK) && side === 1)) { const o = (r * BN + (side ? B.palmR : B.palmL)) * 7, end = V().fromArray(this.bones, o), q = new Quaternion().fromArray(this.bones, o + 3), y = V(1, 0, 0).applyQuaternion(q); if (y.y < 0) y.negate(); const z = V(0, 0, 1); z.sub(y.clone().multiplyScalar(z.dot(y))).normalize(); put(B.tool, end.clone().add(V(0, -0.112, 0.09).applyQuaternion(q)), new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(y.clone().cross(z), y, z))); }
      }
      if (r === AI_) put(B.medal, inB(MEDAL_AT.x, MEDAL_AT.y, MEDAL_AT.z), qb.clone().multiply(turn(0, 0, this.medal.a)));
      if (r === AI_) put(B.tool, hp.clone().add(V(0, 1.085, -0.13).applyQuaternion(qh)), qh.clone().multiply(turn(-0.3, 0, 0)));
      if (r === SHIP) { const p0 = V(-0.6, 0.98, -0.4), q0 = turn(0, 0, 0.03); put(B.tool, p0, q0); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const w = (x) => 0.045 * (0.3 + x * 0.25) * Math.sin(x * 1.2 - this.flap); put(B.flag + i * 3 + j, V(-0.085 - i * 0.112, 1.26 - j * 0.112 + 0.4 * w(i + 1), w(i)).applyQuaternion(q0).add(p0), q0); } }
    }
    // from each robot's own space into the room
    const O = this.bones, v = V(), q = new Quaternion(); for (let r = 0; r < 6; r++) for (let b = 0; b < BN; b++) { const o = (r * BN + b) * 7; v.fromArray(O, o).applyQuaternion(ROOT[r]).multiplyScalar(U).add(AT[r]).toArray(O, o); q.fromArray(O, o + 3).premultiply(ROOT[r]).toArray(O, o + 3); }
  }

  /** Where block i sits this moment: place and turn, seven numbers. */
  onBone(i, R) {
    const O = this.bones, o = this.bone[i] * 7, a = i * 4, b = i * 3, x = this.home[b] * U, y = this.home[b + 1] * U, z = this.home[b + 2] * U, qx = O[o + 3], qy = O[o + 4], qz = O[o + 5], qw = O[o + 6], cx = qy * z - qz * y + qw * x, cy = qz * x - qx * z + qw * y, cz = qx * y - qy * x + qw * z, tx = this.turn[a], ty = this.turn[a + 1], tz = this.turn[a + 2], tw = this.turn[a + 3];
    R[0] = O[o] + x + 2 * (qy * cz - qz * cy); R[1] = O[o + 1] + y + 2 * (qz * cx - qx * cz); R[2] = O[o + 2] + z + 2 * (qx * cy - qy * cx); R[3] = qw * tx + tw * qx + qy * tz - qz * ty; R[4] = qw * ty + tw * qy + qz * tx - qx * tz; R[5] = qw * tz + tw * qz + qx * ty - qy * tx; R[6] = qw * tw - qx * tx - qy * ty - qz * tz; return R;
  }
  /** Writes every block for the graphics chip. */
  place() {
    const { P, Q, S, m, size, list } = this, R = (this.R ??= [0, 0, 0, 0, 0, 0, 1]); for (let i = 0; i < m; i++) { this.onBone(i, R); const a = i * 4, b = i * 3, k = list[i].tick ? this.ticks : 1; P[a] = R[0]; P[a + 1] = R[1]; P[a + 2] = R[2]; P[a + 3] = 0.001; Q[a] = R[3]; Q[a + 1] = R[4]; Q[a + 2] = R[5]; Q[a + 3] = R[6]; S[a] = size[b] * k; S[a + 1] = size[b + 1] * k; S[a + 2] = size[b + 2] * k; S[a + 3] = 0; }
    this.placeCube(); this.dirty = true;
  }
  placeCube() {
    const C = this.cube, S = CUBE, H = S / 2, k = ease(this.show) * U, v = V(), q = new Quaternion(); let at = this.m; const { P, Q, S: Z, A, E } = this, INK = { white: [0.6, 0.555, 0.48, 0, 0, 0, 0, 0.24], dark: [0.013, 0.0132, 0.014, 0.5, 0, 0, 0, 0.42], face: [0.05, 0.048, 0.046, 0.3, 0, 0, 0, 0.35], gold: [0.83, 0.48, 0.15, 1, 0, 0, 0, 0.22], lit: [0.5, 0.2, 0.05, 0, 1.3, 0.55, 0.12, 0.4] };
    const box = (x, y, z, sx, sy, sz, ink, turnBy = null) => { const a = at++ * 4; v.set(x, y, z).applyQuaternion(C.q).multiplyScalar(k).add(C.p); q.copy(C.q); if (turnBy) q.multiply(turnBy); P[a] = v.x; P[a + 1] = v.y; P[a + 2] = v.z; P[a + 3] = 1; Q[a] = q.x; Q[a + 1] = q.y; Q[a + 2] = q.z; Q[a + 3] = q.w; Z[a] = Math.max(sx * k, 0); Z[a + 1] = Math.max(sy * k, 0); Z[a + 2] = Math.max(sz * k, 0); Z[a + 3] = 0; for (let j = 0; j < 4; j++) { A[a + j] = ink[j]; E[a + j] = ink[j + 4]; } };
    const put = (n, u, w, off, su, sw, thick, ink) => { const p = [0, 0, 0], s = [0, 0, 0], a = n >> 1, b = (a + 1) % 3, d = (a + 2) % 3; p[a] = (n & 1 ? -1 : 1) * off; p[b] = u; p[d] = w; s[a] = thick; s[b] = su; s[d] = sw; box(...p, ...s, ink); };
    const glow = C.light, beat = this.trip ? 0 : 0.5 + 0.5 * Math.sin(this.t * 3), core = INK.dark.map((c, j) => mix(c, INK.lit[j], glow)), side = S * mix(0.92, 0.79, C.white); box(0, 0, 0, side, side, side, core); const bare = 1 - step(0, 0.3, C.white), call = INK.face.map((c, j) => mix(c, INK.lit[j], 0.25 + 0.75 * beat)); for (let n = 0; n < 6; n++) put(n, 0, 0, S * 0.46 + 0.012, S * 0.5 * bare, S * 0.5 * bare, 0.02 * bare, call);
    for (let n = 0; n < 6; n++) {
      const w = clamp(C.white * 1.6 - n * 0.12), off = H * 0.92 + (1 - w) * 0.12, bad = n === 4 ? 1 - C.crack : 1, sz = S * 0.66 * w * bad; put(n, 0, 0, off, sz, sz, S * 0.12 * Math.min(w * 3, 1) * bad, INK.white); const g = clamp(C.lines * 1.8 - n * 0.14) * bad; for (const [u, y, a, b] of [[-0.14, 0, 0.035, 0.4], [0, 0.14, 0.24, 0.035], [0.12, -0.04, 0.035, 0.22], [0.04, -0.21, 0.2, 0.035]]) put(n, u * S, y * S, off + S * 0.06 + 0.0085, (a > b ? a * g : a * Math.min(g * 9, 1)) * S, (b > a ? b * g : b * Math.min(g * 9, 1)) * S, g > 0 ? 0.015 : 0, INK.gold);
      const tk = clamp(C.tests * 6 - n) * bad; put(n, 0.23 * S, 0.23 * S, off + S * 0.06 + 0.011, 0.12 * S * tk, 0.12 * S * tk, 0.02 * Math.min(tk * 4, 1), INK.lit);
    }
    for (const s of [-1, 1]) for (const u of [-1, 1]) { const f = H * 0.935 + (1 - C.frame) * 0.06, L = C.frame, e = S * 0.128 * Math.min(L * 4, 1); box(s * f, u * f, 0, e, e, S * L, INK.gold); box(0, s * f, u * f, S * 0.795 * L, e, e, INK.gold); box(s * f, 0, u * f, e, S * 0.795 * L, e, INK.gold); }
    { const c = C.crack; box(-S * 0.17, S * 0.1, H * 0.93, S * 0.27 * c, S * 0.42 * c, S * 0.09 * c, INK.white, turn(0, 0, 0.2)); box(S * 0.17, -S * 0.14, H * 0.93, S * 0.3 * c, S * 0.3 * c, S * 0.09 * c, INK.white, turn(0, 0, 0.12)); box(S * 0.2, S * 0.2, H * 1.12, S * 0.15 * c, S * 0.13 * c, S * 0.08 * c, INK.white, turn(0.4, 0.3, 0.9)); }
    // three helpers draw AI's lines, all at once
    const s = this.trip?.at.lines, T = this.trip?.t ?? 0, g = s ? step(s.a + 0.1, s.a + 0.3, T) * (1 - step(s.b - 0.3, s.b - 0.05, T)) : 0, keep = C.q.clone(); C.q.identity(); for (let i = 0; i < 3; i++) { const w = (i / 3) * 6.2832 + T * 5; box(Math.sin(w) * 0.46, 0.14, Math.cos(w) * 0.46, 0.11 * g, 0.11 * g, 0.11 * g, INK.lit, turn(0.4, w, 0)); } C.q.copy(keep); while (at < this.n) { const a = at++ * 4; P[a + 1] = -9; P[a + 3] = 1; Z[a] = Z[a + 1] = Z[a + 2] = 0; Q[a + 3] = 1; }
  }
  /** Which robot, or the cube, is under a ray. */
  hit(ray) {
    let best = null; const test = (what, c, rad) => { const v = c.clone().sub(ray.origin), along = v.dot(ray.direction), miss = v.lengthSq() - along * along; if (along > 0 && miss < rad * rad && (!best || along - rad < best.d)) best = { what, d: along - rad }; }; if (this.show > 0.5) test("cube", this.cube.p, 0.3); { const m = world(AI_, MEDAL_AT.x, SHAPE.hip + MEDAL_AT.y - 0.15, MEDAL_AT.z), v = m.clone().sub(ray.origin), along = v.dot(ray.direction), miss = v.lengthSq() - along * along; if (along > 0 && miss < 0.0144) best = best?.what === "cube" && best.d < along ? best : { what: "medal", d: along - 0.6 }; } for (let r = 0; r < 6; r++) { test(r, this.heads[r].mid, 0.34); test(r, world(r, 0, 1.12, 0), 0.32); test(r, world(r, 0, 0.45, 0), 0.24); } return best?.what ?? null;
  }
  /** The middle of what a close look at one robot has to show: its face, its raised hand and its sign. */
  middle(r) { const s = TAKES[r][0] ? 1 : -1; return world(r, r === BACK ? 0 : s * 0.2, 1.55, 0.2); }
}

/** Where every block of a set of its own rests: place and turn, seven numbers each. For the changes by gold points. */
export function resting(C) { const R = new Float64Array(C.m * 7); for (let i = 0; i < C.m; i++) { for (let k = 0; k < 3; k++) R[i * 7 + k] = C.P[i * 4 + k]; for (let k = 0; k < 4; k++) R[i * 7 + 3 + k] = C.Q[i * 4 + k]; } return R; }
