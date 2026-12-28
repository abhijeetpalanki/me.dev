// Ten years as a staircase. Each step is as long as the job, and holds a part of the robot's armor.
import { BONES, COLOR, random } from "./robot.js";
import { JOBS } from "../content/jobs.ts";

export const RISE = 0.6, FRONT = 1.2, BACK = -0.85, SCALE = 0.09;
/** Where each step starts and ends, how high it is, and where the robot stands on it. Step 0 is the ground. */
export const STEPS = (() => { let x = 0; return JOBS.map((j, i) => { if (!i) return { from: -9, to: 0, y: 0, stand: -1.25 }; const from = x, to = (x += j.months * SCALE); return { from, to, y: i * RISE, stand: (from + to) / 2 }; }); })();
export const END = STEPS.at(-1).to;
export const stepAt = (x) => { for (let i = 1; i < STEPS.length; i++) if (x < STEPS[i].from) return i - 1; return x < END ? STEPS.length - 1 : -1; };

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const WHITE = [0.6, 0.555, 0.48, 0, 0, 0, 0, 0.26], GOLD = [0.83, 0.48, 0.15, 1, 0.05, 0.025, 0, 0.22];

/** Which job a part of the robot belongs to: feet first, helmet last. 0 is the frame, which it always wears. */
const GROUP = (() => { const g = {}, set = (n, names) => names.forEach((k) => [k, k + "L", k + "R"].forEach((b) => b in BONES && (g[BONES[b]] = n))); set(1, ["foot", "shin", "calfS", "calfR"]); set(2, ["thigh", "pelvis", "hip"]); set(3, ["chest", "door"]); set(4, ["arm", "fore", "hand", "elbowS", "elbowR", ...["f1", "f2", "f3", "f4", "th"].flatMap((f) => ["a", "b", "c"].map((j) => f + j))]); set(5, ["head", "brow"]); return g; })();
const PIPES = new Set(["calfS", "calfR", "elbowS", "elbowR", "door"].flatMap((n) => [BONES[n + "L"], BONES[n + "R"]])), LIMBS = new Set(["arm", "fore", "thigh", "shin", "foot"].flatMap((n) => [BONES[n + "L"], BONES[n + "R"]]));
export const groupOf = (b) => { const g = GROUP[b.bone] ?? 0; return b.over || b.color === COLOR.green || b.color === COLOR.teal || PIPES.has(b.bone) || (LIMBS.has(b.bone) && b.plate && b.color === COLOR.brass) ? g : 0; }; // nothing on the bare frame may float, so rings and pistons go with their armor

/** The small scene on a step, as blocks around the robot's feet: place, size, and what each one does while the scene plays (0 to 1). */
const SCENES = [
  null,
  () => [-0.5, 0, 0.5].flatMap((x, i) => { const a = 0.1 + i * 0.24, gold = [a, a + 0.12]; return [{ p: [x - 0.17, 0.27, 0.86], s: [0.07, 0.54, 0.09], gold }, { p: [x + 0.17, 0.27, 0.86], s: [0.07, 0.54, 0.09], gold }, { p: [x, 0.58, 0.86], s: [0.44, 0.09, 0.11], gold }, ...[-1, 1].map((d) => ({ p: [x + d * 0.066, 0.24, 0.86], s: [0.125, 0.44, 0.035], gold, move: [a + 0.1, a + 0.26, d * 0.115, 0] }))]; }),
  () => {
    const key = [0.05, 0.3], out = []; for (const d of [-1, 1]) { const x = d * 0.72; out.push({ p: [x - 0.21, 0.36, 0.86], s: [0.07, 0.72, 0.09] }, { p: [x + 0.21, 0.36, 0.86], s: [0.07, 0.72, 0.09] }, { p: [x, 0.76, 0.86], s: [0.52, 0.08, 0.11] }, { p: [x, 0.34, 0.85], s: [0.33, 0.66, 0.04], gold: [0.5, 0.62], move: [0.6, 0.85, 0, -0.62] }, { p: [x + d * -0.09, 0.36, 0.885], s: [0.05, 0.05, 0.05], gold: [0.5, 0.62], move: [0.6, 0.85, 0, -0.62] }); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; out.push({ p: [Math.sin(a) * 0.115, 0.62 + Math.cos(a) * 0.115, 0.92], s: [0.075, 0.075, 0.06], gold: key }); } out.push({ p: [0, 0.32, 0.92], s: [0.06, 0.4, 0.06], gold: key }, { p: [0.075, 0.16, 0.92], s: [0.1, 0.05, 0.05], gold: key }, { p: [0.065, 0.25, 0.92], s: [0.08, 0.05, 0.05], gold: key }); return out;
  },
  () => Array.from({ length: 20 }, (_, i) => { const c = i % 10, row = Math.floor(i / 10), x = (c - 4.5) * 0.17; return { p: [x, 0.13 + row * 0.2, 0.88], s: [0.155, 0.185, 0.2], ...(c > 6 ? { move: [0.25 + (9 - c) * 0.12, 0.45 + (9 - c) * 0.12, -0.17 * (c - 6), 0], fade: [0.25 + (9 - c) * 0.12, 0.45 + (9 - c) * 0.12] } : { gold: [0.72, 0.85] }) }; }),
  () => Array.from({ length: 10 }, (_, i) => { const drop = [2, 4, 7, 9].indexOf(i), a = 0.2 + drop * 0.13; return { p: [(i - 4.5) * 0.17, 0.34, 0.88], s: [0.115, 0.68, 0.115], ...(drop < 0 ? { gold: [0.78, 0.9] } : { move: [a, a + 0.2, 0, -0.66], fade: [a + 0.1, a + 0.2] }) }; }),
  () => { const out = []; let n = 0; const one = (x, z) => { const a = 0.05 + (n++ / 12) * 0.6, up = [a, a + 0.18]; out.push({ p: [x, 0.13, z], s: [0.085, 0.22, 0.07], grow: up }, { p: [x, 0.295, z], s: [0.075, 0.075, 0.075], grow: up, gold: [0.8, 0.92] }); }; for (let i = 0; i < 12; i++) one(-0.27 + (i % 4) * 0.18, 1.06 - Math.floor(i / 4) * 0.17); return out; },
];

/** The armor while it isn't worn: a scene on each step, and the rest set into the step's front as white tiles. */
export class Armor {
  constructor(robot, base, suit = []) {
    const count = base + suit.length; robot = [...robot.slice(0, base), ...suit]; this.base = base;
    const rnd = random(77); this.n = count; this.p = new Float32Array(count * 3); this.s = new Float32Array(count * 3); this.paint = new Float32Array(count * 8); this.order = new Float32Array(count); this.group = new Uint8Array(count); this.pieces = []; this.play = [1, 0, 0, 0, 0, 0];
    for (let i = 0; i < count; i++) this.group[i] = robot[i].job ?? groupOf(robot[i]);
    for (let g = 1; g < STEPS.length; g++) {
      const S = STEPS[g], mine = []; for (let i = 0; i < count; i++) if (this.group[i] === g) mine.push(i); mine.sort((a, b) => (a >= base) - (b >= base) || robot[b].s[0] * robot[b].s[1] - robot[a].s[0] * robot[a].s[1]); // the scene is made of the robot's own plates, the bigger armor waits in the wall
      const scene = SCENES[g]().slice(0, mine.length); scene.forEach((q, k) => this.pieces.push({ ...q, i: mine[k], g, p: [S.stand + q.p[0], S.y + q.p[1], q.p[2] + 0.1] }));
      const rest = mine.slice(scene.length), w = S.to - S.from - 0.12, h = Math.min(S.y - 0.14, 1.35); let c = 0.34, cells = [];
      do { c *= 0.97; const cols = Math.floor(w / c), rows = Math.floor(h / c), cx = w / cols; cells = []; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const x = S.from + 0.06 + (k + 0.5) * cx, y = S.y - 0.11 - (r + 0.5) * c; if (x - cx / 2 < S.from + 0.84 && y + c / 2 > S.y - 0.48) continue; cells.push([x, y, cx, c]); } } while (cells.length < rest.length && c > 0.03);
      rest.forEach((i, k) => { const [x, y, sx, sy] = cells[k] ?? cells[cells.length - 1]; this.pieces.push({ i, g, p: [x, y, FRONT + 0.035], s: [sx * 0.93, sy * 0.93, 0.07] }); });
    }
    for (const q of this.pieces) this.order[q.i] = clamp(q.g * 0.12 + rnd() * 0.35);
  }
  /** scroll: how far along the stairs the robot is. rise: how far the stairs have risen. */
  step(scroll, rise) {
    for (const q of this.pieces) {
      const up = smooth(0, 1, riseAt(q.p[0], rise)), u = this.play[q.g], b = q.i * 3, c = q.i * 8; let [x, y, z] = q.p, [sx, sy, sz] = q.s, gold = q.gold ? smooth(q.gold[0], q.gold[1], u) : 0, size = 1;
      if (q.move) { const m = smooth(q.move[0], q.move[1], u); x += q.move[2] * m; y += q.move[3] * m; } if (q.fade) size = 1 - 0.96 * smooth(q.fade[0], q.fade[1], u);
      if (q.grow) { const m = 0.12 + 0.88 * smooth(q.grow[0], q.grow[1], u), foot = STEPS[q.g].y; y = foot + (y - foot) * m; sy *= m; }
      const base = STEPS[q.g].y; if (q.move && y - sy / 2 < base && z < FRONT) { const top = Math.max(y + sy / 2, base + 0.012); sy = Math.max(0.012, top - base); y = top - sy / 2; } // a block that sinks goes into the step, not through it
      this.p[b] = x - scroll; this.p[b + 1] = y * up; this.p[b + 2] = z; const k = size * (0.15 + 0.85 * up) * (q.i < this.base ? 1 : smooth(0, 0.25, up)); this.s[b] = sx * k; this.s[b + 1] = sy * k; this.s[b + 2] = sz * k;
      for (let n = 0; n < 8; n++) this.paint[c + n] = WHITE[n] + (GOLD[n] - WHITE[n]) * gold;
    }
  }
}

/** The staircase itself: black bricks, gold edges, a plaque for each year, and an end that is still being built. */
export function buildStairs() {
  const rnd = random(12), out = [], add = (x, y, z, sx, sy, sz, color, late = 0) => out.push({ p: [x, y, z], s: [sx, sy, sz], color, order: clamp((x + 1) / 12 * 0.7 + late + rnd() * 0.12) }), run = (a, b, size, put) => { let x = a; while (x < b - 1e-6) { let e = x + size * (0.75 + rnd() * 0.5); if (b - e < size * 0.4) e = b; put((x + e) / 2, e - x); x = e; } };
  STEPS.forEach((S, i) => {
    if (!i) return; const w = S.to - S.from, below = S.y - RISE, depth = FRONT - BACK, brick = () => (rnd() < 0.035 ? COLOR.brass : rnd() < 0.02 ? COLOR.glow : COLOR.dark);
    add(S.from + w / 2, (S.y - 0.1) / 2, (FRONT + BACK) / 2 - 0.06, w - 0.02, S.y - 0.12, depth - 0.22, COLOR.screen);
    for (let r = 0; r < i * 2; r++) run(S.from, S.to, 0.52, (x, l) => add(x, r * 0.3 + 0.15 - (r === i * 2 - 1 ? 0.035 : 0), FRONT - 0.07, l - 0.014, (r === i * 2 - 1 ? 0.23 : 0.3) - 0.014, 0.14, brick()));
    for (let k = 0; k < 5; k++) add(S.from + 0.06, below + RISE / 2 - 0.03, BACK + (k + 0.5) * ((depth - 0.15) / 5), 0.12, RISE - 0.09, (depth - 0.15) / 5 - 0.014, k === 2 && i % 2 ? COLOR.brass : COLOR.dark);
    for (let k = 0; k < 3; k++) run(S.from + 0.07, S.to, 0.66, (x, l) => add(x, S.y - 0.035, BACK + (k + 0.5) * ((depth - 0.08) / 3), l - 0.014, 0.07, (depth - 0.08) / 3 - 0.014, COLOR.dark));
    add(S.from + w / 2, S.y - 0.032, FRONT - 0.02, w - 0.006, 0.066, 0.08, COLOR.brass); add(S.from + 0.022, S.y - 0.032, (FRONT + BACK) / 2 - 0.05, 0.075, 0.066, depth - 0.1, COLOR.brass);
    add(S.from + 0.45, S.y - 0.29, FRONT + 0.03, 0.74, 0.36, 0.08, COLOR.dark); add(S.from + 0.45, S.y - 0.455, FRONT + 0.05, 0.74, 0.024, 0.07, COLOR.brass);
  });
  for (let k = 0; k < 16; k++) { const y = 0.2 + rnd() * 3.0, x = END + 0.1 + rnd() ** 1.6 * 0.9, q = 0.1 + rnd() * 0.18; add(x, y, BACK + rnd() * (FRONT - BACK), q * 1.3, q, q, rnd() < 0.25 ? COLOR.brass : COLOR.dark, 0.1); }
  return out;
}
/** How far up the stairs are at x, while they rise from the floor one after the other. */
export const riseAt = (x, rise) => clamp(rise * 1.5 - clamp((x + 1) / 12 * 0.7) * 0.5);
/** Middle of each year's plaque, on the stairs. */
export const PLAQUES = STEPS.slice(1).map((S) => [S.from + 0.45, S.y - 0.275, FRONT + 0.078]);
