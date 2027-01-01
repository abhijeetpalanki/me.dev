// The robot's house: a room for each of the best eight projects, drawers for the smaller ones, an empty frame for the next one,
// and the robot, small, living in it. Everything hangs on nodes: a node has a place, a turn and a size, and carries its blocks along.
import { Quaternion } from "three";
import { COLOR } from "./robot.js";
import { turn } from "./pose.js";
import { closest } from "./points.js";
import { B, dressBot, FACE, HEAD, kit, limbs, low, resting, SHAPE, tray, up } from "./crew.js";
import { PROJECTS, RADAR, SMALL } from "../content/projects.ts";
import { SIGNS, Sumday } from "./game.js";
import { Slide } from "./slide.js";
import { BEAT, DP, FX, ink, MAP, MUSE, RAD, RH, ROOF, Rooms, RW, SHIRT, SPOT, sticks, SUM, TH, TOP, TWO, V, X, Y, Y0 } from "./rooms.js";

const W = COLOR.green, D = COLOR.dark, G = COLOR.brass, clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), ease = (t) => t * t * (3 - 2 * t), step = (a, b, t) => ease(clamp((t - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export { RW, RH, TH, DP, X, Y0, Y, TOP, SUM, RAD, TWO, MUSE, SHIRT, BEAT, MAP, FX, ROOF, SPOT };
export const SHELL = 8, BOT = 9, NEXT = 10, DIMS = 12;
const WALLS = ["#0c5a3a", "#3a1f86", "#3e2a63", "#0b3f46", "#43252a", "#57204f", "#33403a", "#0b2a4a"], COATS = ["#12935a", "#7a45ee", null, "#12a494", null, "#d14fb8", "#e0a030", "#1f8fe0"];
const TILE = { 2: "#41c9b8", 4: "#04b39e", 8: "#c86bd8", 16: "#f0608a", 32: "#f2784b", 64: "#f3a53a", 128: "#f6c445", 256: "#e9e07a", 512: "#8fd66a", 1024: "#4fb8e8", 2048: "#ffcf4d" }, tileInk = Object.fromEntries(Object.entries(TILE).map(([v, c]) => [v, ink(c, { metal: 0.2, glow: 0.25 })]));
const CREAM = ink("#f4efe2", { glow: 0.08 }), LIME = ink("#b9ee2f", { glow: 0.55 }), LIMEHOT = ink("#d6ff5a", { glow: 1.1 }), SIGN = ink("#0a3a26", { glow: 0.2 }), VIOLET = ink("#8a57f5", { glow: 0.25 }), AMBER = ink("#ffcf4d", { glow: 0.8 });
const SAY = ink("#fff8e8", { glow: 0.35, rough: 0.5 });
/** What it says on arriving in each room: the first move, in a few words. */
const FIRST = ["Tap a number, a sign,\nthen another number.", "Tap a bar, or drag\nto turn the dish.", "Swipe any way.\nI push the whole row.", "Swipe to turn a page.\nEach one is a novel.", "Tap a color. Tap the\nshirt for a new print.", "Tap a pad and I drum.\nThis one makes a sound.", "Tap a pin. I'll tell you\nwhat happened there.", "Drag me along on the ball\nto the lamp that's lit."], HI = "Tap a room and\nplay with me", AGAIN = "Pick another\nroom";
/** The order it shows the rooms in, when nobody touches anything. */
const TOUR = [SUM, MUSE, TWO, RAD, SHIRT, MAP, BEAT, FX];
// where things stand in the first three rooms, from the middle of the floor
const S_SLOT = [-0.32, -0.02, 0.28], S_BOT = 0.15, S_K = 0.3, S_KEY = [[-0.47, 0.51], [-0.29, 0.51], [-0.47, 0.33], [-0.29, 0.33]], S_TILE = 0.17, S_Z = 0.352;
const T_X = 0.21, T_S = 0.185, T_G = 0.2, T_Y = 0.14, T_Z = -0.206, cellAt = (r, c) => V(T_X + (c - 1.5) * T_G, T_Y + (3 - r) * T_G, T_Z);
const R_DISH = V(0.33, 0.55, -0.06), R_BAR = (i) => -0.5 + i * 0.2, R_Z = 0.36, R_TALL = RADAR.jobs.map(([, n]) => Math.max(0.03, (n / 36) * 0.3));
/** The robot's blocks are made for the size it has on the roof. */
/** Two rows of drawers, each as wide as the house whatever its number. An odd one goes in the top row. WD: from the middle of one to the middle of the next. */
const ROW = Math.ceil(SMALL.length / 2), inRow = (low) => (low ? SMALL.length - ROW : ROW), WD = (low) => 2.62 / inRow(low);
const K0 = 0.42, NB = 48, DW = (i) => V((i % ROW - (inRow(i >= ROW) - 1) / 2) * WD(i >= ROW), 0.183 + (i < ROW ? 1 : 0) * 0.193, DP / 2 - 0.045);

export class House extends Rooms {
  /** tools: a kit that is made already. Then settle() is left to whoever made it. */
  constructor(tools) {
    super(); this.wording = (text) => text; this.nodes = 1 + NB; this.at0 = [V()]; for (let i = 0; i < NB; i++) this.at0.push(V()); const list = (this.list = []); this.labels = []; this.build(tools ?? kit()); const n = list.length;
    list.sort((a, b) => (b.plate ? 1 : 0) - (a.plate ? 1 : 0)); this.m = this.n = n; this.nPlates = list.filter((b) => b.plate).length; const f = (k) => new Float32Array(n * k); this.P = f(4); this.Q = f(4); this.S = f(4); this.A = f(4); this.E = f(4); this.size = f(3); this.home = f(3); this.turn = f(4); this.node = new Uint8Array(n); this.robot = new Uint8Array(n); this.show = f(1).fill(1); this.own = new Uint8Array(n);
    for (const b of list) if (b.node > 0 && b.node <= NB) { b.p = b.p.map((v) => v * K0); b.s = b.s.map((v) => v * K0); b.bend = b.bend.map((v, i) => (i === 3 || i === 6 ? v : v * K0)); } for (const l of this.labels) if (l.node > 0 && l.node <= NB) { l.p.multiplyScalar(K0); l.w *= K0; l.h *= K0; }
    list.forEach((b, i) => { b.i = i; this.size.set(b.s, i * 3); this.home.set(b.p, i * 3); this.turn.set(b.q, i * 4); this.node[i] = b.node; this.robot[i] = b.dim; this.own[i] = b.ink ? 0 : 1; if (b.ink) this.paint(i, b.ink); });
    this.N = new Float32Array(this.nodes * 10); this.at0.forEach((p, i) => this.N.set([p.x, p.y, p.z, 0, 0, 0, 1, 1, 1, 1], i * 10)); this.botAt = list.map((b, i) => i).filter((i) => list[i].node > 0 && list[i].node <= NB); this.dim = new Float32Array(DIMS).fill(1); this.head = { p: V(), q: new Quaternion(), face: { ...FACE }, look: [0, 0], k: 0.3, mid: V() }; this.lit = 0;
    this.sum = new Sumday(() => {}); this.two = new Slide(); this.LA = f(4); this.LE = f(4); this.reset(); if (!tools) for (const step of this.settle()) void step;
  }
  /** Its first three seconds, so that everything hangs still when someone sees it. */
  *settle() {
    const { list } = this; for (let i = 0; i < 90; i++) { this.step(1 / 30, { live: false }); if (i % 12 === 11) yield; } this.rest = resting(this); this.long = new Float32Array(this.n); list.forEach((b, i) => { this.long[i] = Math.max(this.S[i * 4], this.S[i * 4 + 1], this.S[i * 4 + 2]); if (this.long[i] > 0.01) return; const v = (k) => ((Math.sin(i * k + 22.1) * 43758.5) % 1 + 1) % 1; this.rest.set([(v(12.9) - 0.5) * 2.4, 0.8 + v(78.2) * 4, (v(37.7) - 0.5) * 0.7], i * 7); }); // blocks that wait unseen, like spare tiles, are spread out as points
  }
  paint(i, c) { for (let k = 0; k < 4; k++) { this.A[i * 4 + k] = c[k]; this.E[i * 4 + k] = c[4 + k]; } }
  /** A new node, at this place. */
  hang(x = 0, y = 0, z = 0) { this.at0.push(V(x, y, z)); return this.nodes++; }

  build(K) {
    let node = 0, dim = SHELL, o = V(); const list = this.list, box = (x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0, more = {}) => { const q = turn(rx, ry, rz), b = { p: V(x, y, z).add(o).sub(this.at0[node]).toArray(), q: [q.x, q.y, q.z, q.w], s: [sx, sy, sz], bend: [0, 0, 0, 0, 0, 0, 0, 0], color: Array.isArray(c) ? D : c, cut: 0, plate: false, ink: Array.isArray(c) ? c : null, node, dim, ...more }; list.push(b); return b; };
    const text = (t, x, y, z, w, h, color, more = {}) => { const l = { t, p: V(x, y, z).add(o).sub(this.at0[node]), w, h, color, node, dim, on: 1, ...more }; this.labels.push(l); return l; }, on = (n, f) => { const was = node; node = n; f(); node = was; };
    // ---- the shell: floors, walls, back walls, name plates, lamps
    const wide = RW * 2 + TH * 3; box(0, 0.03, 0, wide + 0.16, 0.06, DP + 0.16, G); box(0, 0.28, -0.12, wide, 0.44, DP - 0.24, D); for (const x of [-1, 1]) box(x * (wide / 2 - 0.02), 0.28, 0.372, 0.04, 0.44, 0.24, D); box(0, 0.487, 0.372, wide - 0.084, 0.024, 0.24, D); box(0, 0.074, 0.372, wide - 0.084, 0.024, 0.24, D);
    for (let r = 0; r <= 4; r++) for (let c = 0; c < 2; c++) { const y = Y(r) - TH / 2; box(X[c], y, 0, RW + TH - 0.004, TH, DP, W); box(X[c], y, DP / 2 + 0.017, RW + TH - 0.01, TH * 0.9, 0.03, G); }
    for (let r = 0; r < 4; r++) for (const x of [-(RW + TH), 0, RW + TH]) { box(x, Y(r) + RH / 2, 0, 0.07, RH - 0.004, DP, W); box(x, Y(r) + RH / 2, DP / 2 + 0.017, 0.055, RH * 0.985, 0.03, G); }
    this.lamps = []; SPOT.forEach((p, i) => { o = p; dim = i; for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) box((a - 1.5) * RW / 4, (b + 0.5) * RH / 3, -DP / 2 + 0.03, RW / 4 - 0.008, RH / 3 - 0.008, 0.04, ink(WALLS[i], { glow: 1, rough: 0.45 })); this.lamps.push(box(0, RH - 0.014, 0.1, 0.5, 0.022, 0.05, ink("#ffb45e", { glow: 1.2 }))); box(0, RH + TH / 2, DP / 2 + 0.044, 1.1, 0.186, 0.02, D); text(PROJECTS[i].name, 0, RH + TH / 2, DP / 2 + 0.0555, 1.06, 0.182, "#fff3dc"); });
    // ---- drawers. Each slides out on its own; the box behind a face grows as it comes
    o = V(); dim = SHELL; this.drawers = SMALL.map((s, i) => { const p = DW(i), n = this.hang(p.x, p.y, p.z), b = this.hang(p.x, p.y, p.z - 0.025); on(n, () => { box(p.x, p.y, p.z, WD(i >= ROW) - 0.014, 0.185, 0.05, W); box(p.x, p.y - 0.02, p.z + 0.036, 0.09, 0.022, 0.02, G); }); on(b, () => box(p.x, p.y, p.z - 0.0505, WD(i >= ROW) - 0.062, 0.15, 0.05, D)); return { n, b, pull: 0 }; });
    this.tag = this.hang(0, 0, 0); on(this.tag, () => { box(0, 0, 0, 0.74, 0.14, 0.03, D); box(0, -0.078, 0, 0.74, 0.014, 0.034, G); this.tagText = text("", 0, 0, 0.0165, 0.7, 0.13, "#ffd08a"); });
    // ---- the empty frame, for what comes next
    { const y = TOP, f = 0.74; dim = NEXT; for (const x of [-(RW + TH), 0]) for (const z of [-DP / 2 + 0.05, DP / 2 - 0.05]) box(x, y + f / 2 - 0.002, z, 0.045, f - 0.004, 0.045, G); for (const z of [-DP / 2 + 0.05, DP / 2 - 0.05]) box(X[0], y + f + 0.02, z, RW + TH + 0.05, 0.04, 0.045, G); for (const x of [-(RW + TH), 0]) box(x, y + f + 0.02, 0, 0.045, 0.036, DP - 0.15, G);
      this.next = this.hang(X[0], y + 0.27, DP / 2 - 0.05); on(this.next, () => { box(X[0], y + 0.27, DP / 2 - 0.05, 0.62, 0.2, 0.03, D); text("Coming next", X[0], y + 0.27, DP / 2 - 0.034, 0.59, 0.12, "#ffd08a"); }); for (const d of [-1, 1]) box(X[0] + d * 0.485, y + 0.27, DP / 2 - 0.05, 0.31, 0.03, 0.03, G); }
    // ---- Sumday: a number to make, four signs on the wall, three tiles on the floor, and hands to hold them
    o = SPOT[SUM]; dim = SUM; this.board = this.hang(o.x - 0.38, o.y + 0.79, o.z - 0.385); on(this.board, () => { this.boardBox = box(-0.38, 0.79, -0.385, 0.40, 0.27, 0.05, LIME); this.make_ = text("Make", -0.38, 0.875, -0.359, 0.3, 0.075, "#0b2c1c"); this.goal = text("16", -0.38, 0.757, -0.359, 0.2, 0.2, "#0b2c1c", { any: 1 }); });
    this.signs = S_KEY.map(([x, y], i) => { const n = this.hang(o.x + x, o.y + y, o.z - 0.41); let b, l; on(n, () => { b = box(x, y, -0.385, 0.155, 0.155, 0.05, SIGN); l = text(SIGNS[i], x, y, -0.359, 0.15, 0.15, "#d7ff7a"); }); return { n, b, l, press: 0 }; });
    this.tiles = S_SLOT.map((x) => { const n = this.hang(o.x + x, o.y + S_TILE / 2 + 0.003, o.z + S_Z); let b, l; on(n, () => { b = box(x, S_TILE / 2 + 0.003, S_Z, S_TILE, S_TILE, S_TILE, CREAM); l = text("", x, S_TILE / 2 + 0.003, S_Z + S_TILE / 2 + 0.001, 0.165, 0.165, "#0c5a3a", { any: 1 }); }); return { n, b, l, p: V(), size: 1 }; });
    // ---- 2048: a board with sixteen places, and tiles that slide in front of it
    o = SPOT[TWO]; dim = TWO; box(T_X, T_Y + 0.3, -0.33, 0.83, 0.83, 0.05, D); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const p = cellAt(r, c); box(p.x, p.y, -0.296, T_S, T_S, 0.014, ink("#2c1c48", { glow: 0.4 })); }
    this.pieces = Array.from({ length: 18 }, () => { const c = cellAt(0, 0), n = this.hang(o.x + c.x, o.y + c.y, o.z + c.z); let b, l; on(n, () => { b = box(c.x, c.y, c.z, T_S, T_S, 0.11, tileInk[2]); l = text("2", c.x, c.y, c.z + 0.056, 0.175, 0.175, "#ffffff"); }); return { n, b, l, id: -1 }; });
    // ---- Sponsor Radar: a dish that turns, and a bar for each company
    o = SPOT[RAD]; dim = RAD; for (const a of [0, 2.09, 4.19]) box(R_DISH.x + Math.sin(a) * 0.09, 0.09, R_DISH.z + Math.cos(a) * 0.09, 0.03, 0.17, 0.03, G, Math.cos(a) * -0.5, 0, Math.sin(a) * 0.5); box(R_DISH.x, 0.235, R_DISH.z, 0.05, 0.19, 0.05, D); box(R_DISH.x, 0.375, R_DISH.z - 0.045, 0.045, 0.09, 0.045, G);
    this.dish = this.hang(o.x + R_DISH.x, o.y + R_DISH.y, o.z + R_DISH.z); this.dishBits = []; on(this.dish, () => {
      const f = (u, v) => { const a = u * 6.2832, r = 0.03 + v * 0.25; return V(Math.sin(a) * r, Math.cos(a) * r, r * r * 0.9); }; for (const [n, v0, v1, w] of [[6, 0, 0.36, 0], [10, 0.38, 0.7, 1], [14, 0.72, 1, 2]]) for (let i = 0; i < n; i++) for (const b of K.cutOut(() => K.plate("pelvis", f, i / n, (i + 1) / n, v1, v0, { t: 0.026, color: 0, gap: 0.006 }))) { const c = ink(["#9a6cff", "#7446e6", "#8a57f5"][w], { metal: 0.2, glow: 0.22 }); b.p[1] -= 0; list.push({ ...b, cut: 0, ink: c, node, dim, a: (i + 0.5) / n }); this.dishBits.push(list.at(-1)); }
      const at = (z, sx, sy, sz, c) => list.push({ p: [0, 0, z], q: [0, 0, 0, 1], s: [sx, sy, sz], bend: [0, 0, 0, 0, 0, 0, 0, 0], color: c, cut: 0, plate: false, ink: null, node, dim }); at(0.095, 0.02, 0.02, 0.15, G); at(0.19, 0.05, 0.05, 0.038, G); at(-0.034, 0.12, 0.12, 0.03, G); });
    this.bars = RADAR.jobs.map(([name, jobs], i) => { const n = this.hang(o.x + R_BAR(i), o.y + 0.002, o.z + R_Z); let b; on(n, () => { b = box(R_BAR(i), 0.002 + R_TALL[i] / 2, R_Z, 0.125, R_TALL[i], 0.1, VIOLET); }); return { n, b, name, jobs, lit: 0 }; });
    this.count = this.hang(0, 0, 0); { const was = o; o = V(); on(this.count, () => { box(0, 0.005, 0, 0.018, 0.05, 0.018, G); box(0, 0.085, 0, 0.27, 0.108, 0.026, D); this.jobs = text("", 0, 0.085, 0.0145, 0.26, 0.1, "#ffd06a"); }); o = was; }
    this.furnish({ box, text, room: (i) => { o = SPOT[i]; dim = i; }, on, list, K, o: () => o }); o = V(); dim = BOT; this.speech(box, text, on);
    // ---- the robot itself, with what it wears in each room
    o = V(); dim = BOT; dressBot((bone, name, where, at = null, q = null) => K.part[name].forEach((b) => { const p = V(...b.p), r = new Quaternion(...b.q); if (at) { p.applyQuaternion(q ?? new Quaternion()).add(at); r.premultiply(q ?? new Quaternion()); } list.push({ ...b, p: p.toArray(), q: [r.x, r.y, r.z, r.w], node: 1 + bone, dim: BOT, ink: null, part: where, coat: b.color === W || b.color === COLOR.teal || b.color === 8 }); }));
    const sign = (room, x, y, z, sx, sy, sz, c, rz = 0, ry = 0) => list.push({ p: [-0.74 + x, SHAPE.shoulderY + 0.165 + y, z], q: turn(0, ry, rz).toArray(), s: [sx, sy, sz], bend: [0, 0, 0, 0, 0, 0, 0, 0], color: Array.isArray(c) ? D : c, cut: 0, plate: false, ink: Array.isArray(c) ? c : null, node: 1, dim: BOT, part: "badge", room }), sText = (room, t, x, y, z, h, color) => this.labels.push({ t, p: V(-0.74 + x, SHAPE.shoulderY + 0.165 + y, z), w: h, h, color, node: 1, dim: BOT, on: 0, room });
    sign(SUM, 0, 0.03, 0, 0.05, 0.06, 0.05, G); sign(SUM, 0, 0.145, 0, 0.36, 0.16, 0.12, LIME); sign(SUM, -0.09, 0.312, 0, 0.16, 0.16, 0.12, CREAM); sign(SUM, 0.09, 0.312, 0, 0.16, 0.16, 0.12, CREAM); sText(SUM, "10", 0, 0.145, 0.063, 0.17, "#0b2c1c"); sText(SUM, "4", -0.09, 0.312, 0.063, 0.15, "#0c5a3a"); sText(SUM, "6", 0.09, 0.312, 0.063, 0.15, "#0c5a3a");
    sign(TWO, 0, 0.03, 0, 0.05, 0.06, 0.05, G); sign(TWO, 0, 0.165, 0, 0.21, 0.2, 0.18, tileInk[64]); sign(TWO, 0.004, 0.354, 0, 0.17, 0.17, 0.15, tileInk[16]); sign(TWO, -0.004, 0.514, 0, 0.14, 0.14, 0.13, tileInk[2]); sText(TWO, "8", 0, 0.165, 0.093, 0.19, "#ffffff"); sText(TWO, "4", 0.004, 0.354, 0.078, 0.16, "#ffffff"); sText(TWO, "2", -0.004, 0.514, 0.068, 0.13, "#ffffff");
    sign(RAD, 0, 0.06, 0, 0.045, 0.12, 0.045, G); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; sign(RAD, Math.sin(a) * 0.1, 0.24 + Math.cos(a) * 0.1, 0.02, 0.07, 0.075, 0.025, i === 1 || i === 2 ? AMBER : VIOLET, -a); } sign(RAD, 0, 0.24, 0.02, 0.1, 0.1, 0.025, VIOLET); sign(RAD, 0, 0.24, 0.07, 0.035, 0.035, 0.07, G);
    sign(SHIRT, 0, 0.18, -0.06, 0.035, 0.36, 0.035, G); sign(SHIRT, 0, 0.375, -0.03, 0.18, 0.026, 0.1, G); sign(SHIRT, 0, 0.21, 0.03, 0.16, 0.26, 0.06, ink("#3b7de8", { rough: 0.6, metal: 0, glow: 0.3 })); for (const d of [-1, 1]) sign(SHIRT, d * 0.125, 0.275, 0.03, 0.08, 0.1, 0.055, ink("#3b7de8", { rough: 0.6, metal: 0, glow: 0.3 }));
    for (const b of sticks()) list.push({ p: b.p, q: b.q, s: b.s, bend: [0, 0, 0, 0, 0, 0, 0, 0], color: b.color, cut: 0, plate: false, ink: null, node: 1 + b.bone, dim: BOT, part: "stick", room: BEAT });
    this.chest = { t: "logo", p: V(0, 0.36, 0.332), w: 0.3, h: 0.3, color: "#ffb45e", node: 1, dim: BOT, on: 1 }; this.labels.push(this.chest);
  }

  /** What it says: a board over the roof, a flatter one over the room it's in, each with a corner that points at it. And a ring that shows where a finger goes. */
  speech(box, text, on) {
    const board = (w, h) => { const n = this.hang(); let l; on(n, () => { box(0, 0, -0.012, w + 0.028, h + 0.028, 0.012, G); box(0, 0, 0.002, w, h, 0.013, SAY); l = text("", 0, 0, 0.0092, w * 0.97, h * 0.94, "#2a1c06", { says: true }); }); return { n, l, k: 0 }; };
    this.boards = [board(1.3, 0.42), board(1.06, 0.2)]; this.beak = this.hang(); on(this.beak, () => box(0, 0, 0, 0.09, 0.09, 0.012, G, 0, 0, Math.PI / 4)); this.ringN = this.hang(); on(this.ringN, () => { this.ring = text("ring", 0, 0, 0, 0.2, 0.2, "#ffe2a8"); });
  }

  // ---------------------------------------------------------------- living in it
  reset() { this.resetRooms(); this.t = 0; this.view = -1; this.boards.forEach((b) => (b.k = 0)); this.said = ""; this.touring = false; this.met = false; this.played = {}; this.plan = null; this.left = 0; this.ringAt = null; this.after = 0; this.nextKey = null; this.tourNo = -1; this.drawer = -1; this.leaving = false; this.quiet = 1; this.hello = 0; this.idle = 0; this.since = 0; this.bot = { where: ROOF, want: ROOF, fly: null, coat: -1 }; this.dress(ROOF); this.finger = null; this.gaze = V(0, 6, 9); this.mood = { name: "calm", until: 0 }; this.blink = { at: -9, next: 1.4 }; this.panel = 0; this.lit = 0; this.laid = 0; this.wave = 0; this.dim.fill(1); this.over = -1; this.knock = 0; this.tagAt = 0; for (const d of this.drawers ?? []) d.pull = 0;
    this.here = false; this.sum.picked = this.sum.sign = null; this.clap = null; this.solvedAt = -9; this.shown = [...this.sum.tiles]; this.tiles.forEach((t, i) => { t.k = 1; t.held = false; t.p = this.slot(i); t.from = null; }); this.push = { t: 9, dir: "right" }; this.wait = null; this.slideAt = null; this.seat(); this.angle = this.angleGoal = 0; this.picked = -1; this.ping = 0; this.auto = 0; this.act = null; }
  /** Lets the shape change: everyone goes home, and the lights come back on. */
  calm(on) { this.leaving = on; if (on) { this.enter(-1); this.finger = null; } }
  get still() { return this.quiet === 1 && this.bot.where === ROOF && !this.bot.fly && !this.clap && !this.slideAt && this.panel === 0 && this.laid === 0 && this.boards.every((b) => b.k === 0) && this.tidy && this.tagAt === 0 && this.drawers.every((d) => d.pull === 0) && this.dim.every((v) => v > 0.97) && this.tiles.every((t) => !t.from); }
  /** Goes into a room, to the drawers (8), or back out to the whole house (-1). */
  enter(view, drawer = -1, byItself = false) { if (!byItself) this.touch(); this.left = 0; this.plan = null; this.nextKey = null; if (view !== SUM && this.sum.picked !== null && !this.clap) { this.sum.picked = null; this.sum.sign = null; } this.shows = -1; this.view = view; this.drawer = view === 8 ? clamp(drawer, 0, SMALL.length - 1) : -1; if (byItself) this.idle = 0; else if (view >= 0) this.met = true; this.bot.want = this.leaving ? ROOF : view >= 0 && view < 8 ? view : this.bot.want; if (view === -1 && this.leaving) this.bot.want = ROOF; if (this.drawer >= 0) this.tagName = SMALL[this.drawer].name; }
  /** Someone touched something: it stops showing things by itself, at once. */
  touch() { this.idle = -2; this.touring = false; this.plan = null; this.ringAt = null; this.left = 0; }
  /** Notes a move. One of the visitor's own ends the lesson. */
  did() { this.act = this.t; if (!this.showing) this.played[this.bot.where] ??= this.t; }
  feel(name, sec = 1.6) { this.mood = { name, until: this.t + sec }; }
  tell(text) { this.onSay?.(text); }
  /** Rolls a screen down in front of the room, with a picture of the live project on it. False rolls it up again. */
  /** step: a drawing of how it was built in place of the picture, 0 to 2. */
  screen(on, step = -1) { this.shows = on && this.view >= 0 && this.view < 8 ? this.view : -1; this.step_ = this.shows >= 0 ? step : -1; if (this.shows >= 0) { this.touch(); this.played[this.shows] ??= this.t; } }

  // ---- Sumday
  slot(i) { return V(SPOT[SUM].x + S_SLOT[i], SPOT[SUM].y + S_TILE / 2 + 0.003, S_Z); }
  /** One of the robot's hands in Sumday's room. near: 0 at its side, 1 together in front of the chest. */
  palm(d, near) { return tray(d * mix(1, 0.345, near), mix(1.46, 1.27, near), mix(0.26, 0.8, near)); }
  onPalm(d, near) { const h = this.palm(d, near).p; return V(SPOT[SUM].x + S_BOT + h[0] * S_K, SPOT[SUM].y + (h[1] + 0.066) * S_K + S_TILE / 2 + 0.01, 0.05 + (h[2] + 0.13 + 0.18 * Math.min(1, near * 1.7)) * S_K); }
  /** 0 to 2: a tile. 3 to 6: a sign. */
  press(key) {
    if (this.bot.where !== SUM || this.bot.fly) return false; if (this.clap) { if (!this.showing) this.nextKey = key; return true; } const G = this.sum, { picked, sign } = G, tiles = [...G.tiles], solved = G.solved; if (key > 2) this.signs[key - 3].press = 1; const did = G.press(key); this.did(); if (solved) { this.solvedAt = -9; this.shown = [...G.tiles]; this.tell(this.advice()); return true; }
    if (key < 3 && picked !== null && sign !== null && picked !== key && tiles[key] !== null) { const a = tiles[picked], b = tiles[key], res = sign === "+" ? a + b : sign === "−" ? a - b : sign === "×" ? a * b : a / b; if (res < 0 || !Number.isInteger(res)) { this.feel("curious", 1.4); this.shake = this.t; this.tell("Whole numbers only, never below zero."); return true; } this.clap = { a: picked, b: key, res, sign, t: 0, end: G.solved ? "win" : G.tiles.filter((v) => v !== null).length === 3 ? "again" : "go", text: `${a} ${sign} ${b} = ${res}` }; this.tell(this.clap.text); return true; }
    this.tell(this.advice()); return did;
  }
  advice() { const G = this.sum; return G.solved ? `Solved. You made ${G.target}. Tap for another.` : G.picked === null ? `Make ${G.target}. Tap a number.` : G.sign === null ? "Now tap a sign on the wall." : "And the second number."; }
  /** What the robot would press next to solve it. */
  hint() { const G = this.sum, go = (tiles) => { const left = tiles.map((v, i) => i).filter((i) => tiles[i] !== null); for (const a of left) for (const b of left) if (a !== b) for (let s = 0; s < 4; s++) { const x = tiles[a], y = tiles[b], v = s === 0 ? x + y : s === 1 ? x - y : s === 2 ? x * y : x / y; if (v < 0 || !Number.isInteger(v)) continue; if (v === G.target) return [a, s + 3, b]; const rest = [...tiles]; rest[a] = null; rest[b] = v; if (left.length > 2 && go(rest)) return [a, s + 3, b]; } return null; }; if (G.solved) return 0; const w = go(G.tiles); return !w ? null : G.picked === null ? w[0] : G.sign === null ? w[1] : w[2]; }
  stepSum(dt) {
    const G = this.sum, C = this.clap; let near = 0; if (C) { C.t += dt; near = step(0.36, 0.66, C.t) * (1 - step(1.12, 1.45, C.t)); if (C.t > 1.75) { this.clap = null; this.shown = [...G.tiles]; if (C.end === "win") { this.solvedAt = this.t; this.feel("joyful", 2.6); this.onWin?.(); } if (C.end === "again") { this.feel("curious", 1.6); this.tell(`That made ${C.res}, not ${G.target}. Try again.`); } else this.tell(this.advice()); if (this.nextKey !== null) { const k = this.nextKey; this.nextKey = null; if (C.end === "go") this.press(k); } } } this.near = near;
    this.tiles.forEach((T, i) => {
      let goal = this.slot(i), size = this.shown[i] === null ? 0 : 1, held = 0, text = this.shown[i]; const c = this.clap; if (c) { if (i === c.a) { held = -1; size = c.t < 0.72 ? 1 : 0; } else if (i === c.b) { held = c.t < 1.12 ? 1 : 0; size = c.t < 0.72 ? 1 : c.t < 0.86 ? 0 : 1; if (c.t >= 0.86) text = c.res; } } else if (G.picked === i && !G.solved) held = -1;
      const made = c && i === c.b && c.t >= 0.86 && held; if (held === -1 && T.key !== "held-1" && this.tiles.some((o, k) => k !== i && (o.key === "held-1" || (o.off && o.from && o.from.t < 0.62)))) held = 0; if (held) goal = made ? this.onPalm(-1, near).add(this.onPalm(1, near)).multiplyScalar(0.5).add(V(0, 0.007, 0)) : this.onPalm(held, near); const key = held ? (made ? "made" : "held" + held) : "slot"; if (T.key !== key) { T.off = T.key === "held-1"; if (made) T.from = null; else if (T.key) T.from = { p: T.p.clone(), t: 0 }; T.key = key; }
      if (T.from) { T.from.t += dt / 0.46; const a = T.from.p, w = clamp(T.from.t), up = !!held, e = up ? step(0.34, 0.66, w) : step(0.36, 0.8, w), f = up ? step(0.5, 0.8, w) : step(0.2, 0.5, w), top = Math.max(a.y, goal.y) + 0.085; T.p.set(mix(a.x, goal.x, e), 0, mix(a.z, goal.z, f)); T.p.y = w < 0.5 ? mix(a.y, top, step(0, 0.42, w)) : mix(top, goal.y, step(0.6, 1, w)); if (T.from.t >= 1) T.from = null; } else T.p.copy(goal);
      T.k = clamp(T.k + (size > T.k ? dt : -dt) / 0.13); if (size === 0 && T.k > 0 && !(c && i === c.a) && !(c && i === c.b)) T.k = Math.max(0, T.k); const k = ease(T.k); this.move(T.n, T.p, null, k); if (T.k > 0 && text !== null) T.l.t = String(text); T.l.on = k > 0.3 ? 1 : 0;
    });
    this.signs.forEach((s, i) => { s.press = damp(s.press, 0, 8, dt); const hot = G.sign === SIGNS[i] && !G.solved; s.z = damp(s.z ?? 0, hot ? 1 : 0, 14, dt); this.lift(s.n, 0, 0, 0.015 + 0.02 * s.z - 0.014 * s.press); this.paint(s.b.i, s.z > 0.5 ? LIMEHOT : SIGN); s.l.color = s.z > 0.5 ? "#0b2c1c" : "#d7ff7a"; });
    const win = G.solved && !C; this.paint(this.boardBox.i, win ? LIMEHOT : LIME); this.make_.t = win ? "Solved" : "Make"; this.goal.t = String(G.target);
  }

  // ---- 2048
  /** Puts every tile where the game has it. */
  seat() { for (const p of this.pieces) { p.id = -1; p.k = 0; p.pop = 1; p.w = 1; p.p ??= cellAt(0, 0).add(SPOT[TWO]); } this.two.tiles.forEach((t, i) => { const p = this.pieces[i]; Object.assign(p, { id: t.id, v: t.v, k: 1, pop: 1, p: cellAt(t.r, t.c).add(SPOT[TWO]) }); }); }
  slide(dir) { if (this.bot.where !== TWO || this.bot.fly) return false; if (this.two.over) { this.two.deal(); this.seat(); for (const p of this.pieces) if (p.id >= 0) p.k = 0; this.tell("A new board. Swipe to slide."); return true; } if (this.slideAt) { this.wait = dir; return true; } this.push = { t: 0, dir }; this.did(); const before = this.two.score; if (!this.two.slide(dir)) { this.feel("curious", 0.8); return false; } this.slideAt = { t: 0, dir }; const got = this.two.score - before; if (got >= 64) this.feel("joyful", 1.4); this.tell(this.two.over ? `No more moves. Your best tile is ${this.two.best}. Swipe for a new board.` : `Score ${this.two.score}. Best tile ${this.two.best}.`); return true; }
  stepTwo(dt) {
    const S = this.slideAt, G = this.two, o = SPOT[TWO]; this.push.t += dt;
    if (S) {
      S.t += dt; const e = ease(clamp(S.t / 0.17)), flat = S.dir === "left" || S.dir === "right", at = {}; for (const m of G.moves) at[m.id] = cellAt(...m.from).lerp(cellAt(...m.to), e).add(o);
      for (const m of G.moves) { const p = this.pieces.find((x) => x.id === m.id); if (!p) continue; p.p.copy(at[m.id]); p.w = 1; if (m.into !== null) { const q = at[m.into], d = flat ? p.p.x - q.x : p.p.y - q.y, w = clamp((Math.abs(d) - (T_G - T_S)) / T_S, 0, 1); p.w = w; p.flat = flat; const edge = Math.sign(d || 1) * (T_S / 2 + (T_G - T_S) + (w * T_S) / 2); if (w < 1) flat ? (p.p.x = q.x + edge) : (p.p.y = q.y + edge); } }
      if (S.t >= 0.17) { this.slideAt = null; const grown = new Map(G.tiles.map((t) => [t.id, t])); for (const p of this.pieces) if (p.id >= 0) { const t = grown.get(p.id); if (!t) { p.id = -1; p.k = 0; } else { if (t.v !== p.v) p.pop = 0; p.v = t.v; p.w = 1; } } for (const t of G.tiles) if (!this.pieces.some((p) => p.id === t.id)) Object.assign(this.pieces.find((p) => p.id < 0), { id: t.id, v: t.v, k: 0, pop: 1, w: 1, p: cellAt(t.r, t.c).add(o) }); if (this.wait) { const d = this.wait; this.wait = null; this.slide(d); } }
    }
    for (const p of this.pieces) { if (p.id >= 0) { p.k = Math.min(1, p.k + dt / 0.14); p.pop = Math.min(1, p.pop + dt / 0.22); } const k = p.id < 0 ? 0 : ease(p.k) * ease(this.laid), w = p.w ?? 1, z = 1 + 0.5 * Math.sin(Math.PI * p.pop); this.move(p.n, V(p.p.x, p.p.y, p.p.z + (z - 1) * 0.055 * k), null, [k * (p.flat ? w : 1), k * (p.flat ? 1 : w), k * z]); if (p.id >= 0) { this.paint(p.b.i, tileInk[p.v] ?? tileInk[2048]); p.l.t = String(p.v); } p.l.on = p.id >= 0 && w > 0.75 && k > 0.3 ? 1 : 0; }
  }

  // ---- Sponsor Radar
  sweep(dx) { if (this.bot.where !== RAD) return; this.angleGoal = clamp(this.angleGoal + dx, -0.42, 0.42); this.picked = -1; this.did(); }
  ask(i) { if (this.bot.where !== RAD || this.bot.fly) return; this.picked = i; this.angleGoal = (i / 5 - 0.5) * 0.84; this.did(); this.found = -1; this.feel("curious", 1.2); }
  stepRadar(dt) {
    this.angle = damp(this.angle, this.angleGoal, 7, dt); this.move(this.dish, null, turn(0, this.angle, 0).multiply(turn(-0.3, 0, 0)), 1); const on = this.bot.where === RAD && !this.bot.fly, at = clamp(Math.round((this.angle / 0.84 + 0.5) * 5), 0, 5), here = on && (this.view === RAD || this.auto > 0) && Math.abs(this.angle - this.angleGoal) < 0.05 && this.act !== null; if (here && at !== this.found) { this.found = at; const b = this.bars[at]; b.hop = 1; this.jobs.t = `${b.jobs} jobs`; if (this.view === RAD) { const f = RADAR.jobs[at][2]; this.tell(`${b.name}: ${b.jobs} roles, ${f} visa filings.`); this.onPing?.(); } } if (!here && !on) this.found = -1;
    this.bars.forEach((b, i) => { b.lit = damp(b.lit, on && i === at ? 1 : 0, 9, dt); b.hop = damp(b.hop ?? 0, 0, 5, dt); this.move(b.n, null, null, [1, 1 + 0.12 * Math.sin(b.hop * Math.PI), 1]); this.paint(b.b.i, VIOLET.map((v, k) => mix(v, AMBER[k], b.lit))); }); const f = this.found, show = f >= 0 && here; this.sign_ = clamp((this.sign_ ?? 0) + (show ? dt : -dt) / 0.2); if (f >= 0) this.countAt = f; const c = this.countAt ?? 0, k = ease(this.sign_); this.move(this.count, V(SPOT[RAD].x + clamp(R_BAR(c), -0.44, 0.44), SPOT[RAD].y + R_TALL[c] * 1.13 + 0.03, R_Z), null, k); this.jobs.on = k > 0.3 ? 1 : 0;
    const beam = (this.t * 0.22) % 1; for (const b of this.dishBits) { const d = (beam - b.a + 1) % 1, g = on || this.quiet < 1 ? Math.max(0, 1 - d * 4.5) * (1 - this.quiet) : 0; this.paint(b.i, b.ink.map((v, k) => mix(v, AMBER[k], g * 0.9))); }
  }

  /** Every word that can show, but for Sumday's numbers: what it says, how wide and how high. */
  words() { const out = [], add = (l, list) => list.forEach((t) => out.push([String(t), l.w, l.h])); for (const l of this.labels) if (l.t && !l.any && !l.says) add(l, [l.t]); add(this.make_, ["Make", "Solved"]); add(this.tagText, SMALL.map((s) => s.name)); add(this.jobs, RADAR.jobs.map((j) => `${j[1]} jobs`)); add(this.pieces[0].l, Object.keys(TILE)); add(this.chest, ["logo", ...SIGNS]); for (const [l, list] of this.roomWords()) add(l, list); return out; }

  // ---- nodes
  move(n, p, q = null, k = 1) { const N = this.N, o = n * 10; if (p) { N[o] = p.x; N[o + 1] = p.y; N[o + 2] = p.z; } if (q) { N[o + 3] = q.x; N[o + 4] = q.y; N[o + 5] = q.z; N[o + 6] = q.w; } if (typeof k === "number") N[o + 7] = N[o + 8] = N[o + 9] = k; else { N[o + 7] = k[0]; N[o + 8] = k[1]; N[o + 9] = k[2]; } }
  lift(n, x, y, z) { const a = this.at0[n], N = this.N, o = n * 10; N[o] = a.x + x; N[o + 1] = a.y + y; N[o + 2] = a.z + z; }

  // ---- the robot
  /** Puts on what it wears in a room. */
  dress(room) {
    const B2 = this.bot; if (B2.coat === room) return; B2.coat = room; const bands = { head: "#f3a53a", core: "#f0608a", upL: "#f0608a", upR: "#f0608a", lowL: "#c86bd8", lowR: "#c86bd8", leg: "#04b39e" }, coat = COATS[room] ? ink(COATS[room], { metal: 0.25, glow: 0.12 }) : null, blue = ink(this.wear, { rough: 0.55, metal: 0, glow: 0.2 });
    for (const i of this.botAt) { const b = this.list[i]; if (b.room !== undefined) { this.show[i] = b.room === room ? 1 : 0; if (b.room === SHIRT && b.ink) this.paint(i, blue); continue; } if (!b.coat) continue; const c = room === TWO ? ink(bands[b.part], { metal: 0.25, glow: 0.1 }) : room === SHIRT ? (/^(core|up)/.test(b.part) ? blue : null) : coat; this.own[i] = c ? 0 : 1; if (c) this.paint(i, c); } for (const l of this.labels) if (l.room !== undefined) l.on = l.room === room ? 1 : 0;
  }
  /** How it stands in each place, and what its hands do. */
  stand(where) {
    const t = this.t, a = 1 - this.quiet, H = (d) => ({ p: [d * 0.64, 0.98, 0.17], down: [d * -0.5, -0.6, 0.35], palm: [-d, -0.2, -0.3], pole: [d, 0, -0.6], curl: 0.5 }), o = SPOT[where] ?? V(), at = (x, z, y = 0) => V(o.x + x, o.y + y, o.z + z), wig = Math.sin(t * 7) * a, sway = Math.sin(t * 1.3) * a, P = { k: 0.3, yaw: 0, head: [0, 0, 0], feet: [[-0.2, 0, 0.06, -0.25], [0.2, 0, -0.02, 0.25]], hands: [low(-1), low(1)], lean: 0 };
    if (where === ROOF) { const h = ease(this.hello); return { ...P, at: V(X[1] - 0.02, TOP + 0.002, 0.02), k: 0.42, yaw: -0.12, hands: [low(-1), h > 0 ? this.between(low(1), up(1, wig * 0.8), h) : low(1)] }; }
    if (where === SUM) { const G = this.sum, win = this.t - this.solvedAt < 2.6 && G.solved, no = this.shake && t - this.shake < 0.7 ? Math.sin((t - this.shake) * 26) * 0.14 : 0; const hands = [this.palm(-1, this.near ?? 0), this.palm(1, this.near ?? 0)]; if (win) for (const [i, d] of [[0, -1], [1, 1]]) { const c = step(0, 0.3, t - this.solvedAt) * (1 - step(2.1, 2.6, t - this.solvedAt)), u = up(d, 0.6 * Math.sin(t * 9)); if (d < 0) u.down = [-0.45, 0.88, 0.1]; u.p = d < 0 ? [-1.3, 1.72, 0.3] : [u.p[0] * 1.1, u.p[1], 0.26]; const h = hands[i]; hands[i] = { p: h.p.map((v, k) => mix(v, u.p[k], c)), down: h.down.map((v, k) => mix(v, u.down[k], c)), palm: h.palm.map((v, k) => mix(v, u.palm[k], c)), pole: h.pole.map((v, k) => mix(v, u.pole[k], c)), curl: mix(h.curl, u.curl, c) }; } return { ...P, at: at(S_BOT, 0.05, 0.002), k: S_K, hands, head: [0, no, 0] }; }
    if (where === TWO) { const p = this.push, d = { right: [1, 0], left: [-1, 0], up: [0, 1], down: [0, -1] }[p.dir], e = p.t < 0.5 ? Math.sin((p.t / 0.5) * Math.PI) : 0, r = { p: [0.56, 1.18, 0.73], down: [0, 1, 0.1], palm: [0, 0.05, 1], pole: [1, -0.8, -0.2], curl: 0.1 }, yaw = 0.95, c = Math.cos(yaw), s = Math.sin(yaw), wx = d[0] * 0.34 * e, lx = c * wx, lz = s * wx; r.p = [r.p[0] + lx * 0.6, r.p[1] + d[1] * 0.4 * e, r.p[2] + lz * 0.8 - 0.05]; const idle = 1 - step(0, 0.12, p.t) * (1 - step(0.5, 0.95, p.t)), h = H(1); r.p[0] += 0.14 * Math.sin(Math.PI * idle); return { ...P, at: at(-0.42, 0.14, 0.002), yaw, hands: [H(-1), { p: r.p.map((v, k) => mix(v, h.p[k], idle)), down: r.down.map((v, k) => mix(v, h.down[k], idle)), palm: r.palm.map((v, k) => mix(v, h.palm[k], idle)), pole: r.pole.map((v, k) => mix(v, h.pole[k], idle)), curl: mix(r.curl, h.curl, idle) }], head: [0, -0.35, 0], lean: 0.05 * e * d[0] }; }
    if (where === RAD) { const k = 0.29, yaw = 0.12, A = at(-0.2, 0.1, 0.002), q = turn(0, this.angle, 0).multiply(turn(-0.3, 0, 0)), rim = V(-0.325, -0.03, 0.13).applyQuaternion(q).add(R_DISH).add(o).sub(A).applyQuaternion(turn(0, -yaw, 0)).divideScalar(k); return { ...P, at: A, k, yaw, hands: [low(-1), { p: rim.toArray(), down: [-0.4, 0.9, -0.05], palm: [0.3, 0, -1], pole: [1, -0.9, 0.1], curl: 0.2 }], head: [0, 0.1, 0] }; }
    return this.standIn(where, P, at, H, wig, sway);
  }
  between(a, b, k) { const m = (x, y) => x.map((v, i) => mix(v, y[i], k)); return { p: m(a.p, b.p), down: m(a.down, b.down), palm: m(a.palm, b.palm), pole: m(a.pole, b.pole), curl: mix(a.curl, b.curl, k) }; }
  /** Bones, head and face for the place it is in, or on its way to. */
  pose(where) {
    const t = this.t, S = this.stand(where), Ry = turn(0, S.yaw, 0), a = 1 - this.quiet, qb = turn(0, 0, S.lean), pel = V(0, SHAPE.hip + 0.0, 0), inB = (x, y, z) => V(x, y, z).applyQuaternion(qb).add(pel), scale = S.k / K0, put = (bone, p, q) => { const w = p.clone().multiplyScalar(S.k).applyQuaternion(Ry).add(S.at), r = Ry.clone().multiply(q); this.move(1 + bone, w, r, scale); };
    const hp = inB(0, SHAPE.head, 0), h0 = hp.clone().setY(hp.y + 0.45).multiplyScalar(S.k).applyQuaternion(Ry).add(S.at), d = this.gaze.clone().sub(h0).applyQuaternion(turn(0, -S.yaw, 0)), ya = Math.atan2(d.x, Math.max(d.z, 0.25 * S.k)), pi = Math.atan2(d.y, Math.max(Math.hypot(d.x, d.z), 0.15)), lookX = clamp(ya * 0.8, -1, 1), lookY = clamp(pi * 0.9, -0.85, 0.85);
    const M = t < this.mood.until ? this.mood.name : "calm", N = { ...FACE, L: [...FACE.L], R: [...FACE.R], mouth: [0.55, 0.17, 0, 0], glyph: 2 }; if (M === "joyful") { N.low = [0.92, 0.92]; N.mouth = [0.62, 0.21, 0, 0]; N.brow = [0.05, -0.12]; N.blush = 0.9; } else if (M === "curious") { N.L = [0.145, 0.22, 0.95, 0]; N.R = [0.185, 0.3, 1, 0]; N.mouth = [0.1, 0.07, 0, 0.03]; N.brow = [0.03, 0.05]; }
    if (t > this.blink.next) this.blink = { at: t, next: t + 2 + ((t * 7.3) % 1) * 3 }; const b = t - this.blink.at, shut = b < 0.2 ? 1 - 0.9 * Math.sin((b / 0.2) * Math.PI) : 1; if (shut < 1) { N.L[1] *= shut; N.R[1] *= shut; }
    const pitch = clamp(-pi * 0.35, -0.22, 0.22) * a + S.head[0], yaw = clamp(ya * 0.4, -0.35, 0.35) * a + S.head[1], qh = qb.clone().multiply(turn(clamp(pitch, -0.24, 0.24), clamp(yaw, -0.5, 0.5), S.head[2] + Math.sin(t * 2.1) * 0.006 * a)), browAt = (s) => hp.clone().add(V(s * 0.175, 0.735 + N.brow[0], 0.335).multiplyScalar(HEAD).applyQuaternion(qh)); put(B.body, pel, qb); put(B.head, hp, qh); put(B.browL, browAt(-1), qh.clone().multiply(turn(0, 0, -N.brow[1]))); put(B.browR, browAt(1), qh.clone().multiply(turn(0, 0, N.brow[1]))); limbs(put, inB, S.hands, S.feet);
    const h = this.head; h.p.copy(hp).multiplyScalar(S.k).applyQuaternion(Ry).add(S.at); h.q.copy(Ry).multiply(qh); h.k = S.k; h.face = N; h.look = [lookX, lookY]; h.mid = h0; this.chest.t = where === SUM && this.sum.sign ? this.sum.sign : "logo"; return S;
  }
  /** Sends it to another place. It shrinks to gold points, goes out over the front edge, and grows again inside. */
  go(to) { const n = this.botAt.length, A = new Float32Array(n * 10), c = V(); this.botAt.forEach((i, m) => { for (let k = 0; k < 3; k++) { A[m * 10 + k] = this.P[i * 4 + k]; A[m * 10 + 7 + k] = this.S[i * 4 + k]; } for (let k = 0; k < 4; k++) A[m * 10 + 3 + k] = this.Q[i * 4 + k]; c.x += A[m * 10]; c.y += A[m * 10 + 1]; c.z += A[m * 10 + 2]; }); c.divideScalar(n); this.bot.fly = { to, from: this.bot.where, t: 0, A, c, gap: new Float64Array(n), way: null }; }
  stepBot(dt) {
    const T = this.bot; if (!T.fly && T.want !== T.where && this.boards.every((b) => b.k === 0) && !this.leaf && !this.clap && !this.slideAt && this.tiles.every((x) => !x.from) && this.sum.picked === null) this.go(T.want); if (!T.fly) return; const F = T.fly; F.t += dt * (this.leaving ? 1.5 : T.want !== F.to ? 1.7 : 1); if (F.long && F.t >= F.long) { T.where = F.to; T.fly = null; this.since = 0; this.act = null; this.auto = 0; this.found = -1; if (T.want === T.where) this.onArrive?.(T.where); }
  }
  /** Where its blocks are on the way. Called after the pose of the place it goes to is on the nodes. */
  carry() {
    const F = this.bot.fly, { P, Q, S, A: C, E, botAt } = this, n = botAt.length, a = F.A, c1 = V(); for (const i of botAt) { c1.x += P[i * 4]; c1.y += P[i * 4 + 1]; c1.z += P[i * 4 + 2]; } c1.divideScalar(n);
    const lift = (w) => (w === FX ? 0.04 : w === ROOF ? 0.12 : w === MUSE || w === SHIRT ? 0.18 : w === SUM ? 0.2 : w === BEAT ? 0.22 : 0.26), z = 1.2, W0 = F.c.clone(), W1 = W0.clone(); W1.y += lift(F.from); const W2 = W1.clone(); W2.z = z; const W5 = c1.clone(), W4 = W5.clone(); W4.y += lift(F.to); const W3 = W4.clone(); W3.z = z; const way = [W0, W1, W2, W3, W4, W5], L = [0]; for (let i = 1; i < 6; i++) L.push(L[i - 1] + way[i].distanceTo(way[i - 1])); const all = L[5], tS = 0.3, tM = 0.55 + all * 0.13, tG = 0.36; F.long ??= tS + tM + tG;
    const e = clamp((F.t - tS) / tM), g = e * e * e * (e * (e * 6 - 15) + 10), d = g * all, at = V(), on = (s) => { s = clamp(s, 0, all); let i = 1; while (i < 5 && s > L[i]) i++; return way[i - 1].clone().lerp(way[i], (s - L[i - 1]) / Math.max(L[i] - L[i - 1], 1e-6)); }, r = Math.min(0.05, d, all - d); for (const k of [-1, 0, 1]) at.add(on(d + k * r)); at.divideScalar(3);
    const turnIt = step(L[2] / all, L[3] / all, g), tight = 1 - 0.22 * step(0, L[1] / all, g) * (1 - step(L[4] / all, 1, g)), shrink = step(0, tS, F.t), grow = step(tS + tM, tS + tM + tG, F.t), X3 = (this.X3 ??= new Float64Array(n * 3)); if (turnIt > 0.5 && this.bot.coat !== F.to) this.dress(F.to);
    botAt.forEach((i, m) => { const o = m * 10; for (let k = 0; k < 3; k++) { const c0 = [F.c.x, F.c.y, F.c.z][k], cc = [c1.x, c1.y, c1.z][k]; X3[m * 3 + k] = [at.x, at.y, at.z][k] + mix(a[o + k] - c0, P[i * 4 + k] - cc, turnIt) * tight; } }); closest(n, X3, 0.2, F.gap);
    botAt.forEach((i, m) => { const o = m * 10, p = i * 4, sm = clamp(Math.sqrt(F.gap[m]) * 0.4 - 0.002, 0.003, 0.03), sg = a[o + 3] * Q[p] + a[o + 4] * Q[p + 1] + a[o + 5] * Q[p + 2] + a[o + 6] * Q[p + 3] < 0 ? -1 : 1; let l = 0; for (let k = 0; k < 4; k++) { Q[p + k] = mix(a[o + 3 + k], sg * Q[p + k], step(0.1, 0.9, turnIt)); l += Q[p + k] ** 2; } l = 1 / Math.sqrt(l || 1); for (let k = 0; k < 4; k++) Q[p + k] *= l;
      for (let k = 0; k < 3; k++) { P[p + k] = X3[m * 3 + k]; const s0 = a[o + 7 + k], s1 = S[p + k], mid = mix(Math.min(s0, sm), Math.min(s1, sm), turnIt); S[p + k] = F.t < tS + tM / 2 ? mix(s0, mid, shrink) : mix(mid, s1, grow); } const full = F.t < tS + tM / 2 ? shrink : 1 - grow, own = this.own[i], hot = (0.3 + 0.7 * ((i * 0.37) % 1)) * full; P[p + 3] = Math.max(0.001, full) + (own ? 0 : 2); S[p + 3] = hot * 0.7; const k0 = own ? 0 : 1 - full; for (let k = 0; k < 4; k++) { this.LA[p + k] = [0.83, 0.48, 0.15, 1][k] * (1 - k0) + C[p + k] * k0; this.LE[p + k] = (k < 3 ? [1.25, 0.46, 0.09][k] * 0.35 * hot : 0.2) * (1 - k0) + E[p + k] * k0; } });
  }

  // ---- every moment
  step(dt, { live = true, calmly = false } = {}) {
    this.t += dt; const t = this.t, lin = (v, on, sec) => clamp(v + (on ? dt : -dt) / sec), here = live && !this.leaving; this.idle += dt; this.since += dt; if (!here) this.idle = this.since = 0; this.quiet = lin(this.quiet, !here && this.bot.where === ROOF && !this.bot.fly, 0.45); if (here) this.quiet = Math.max(0, this.quiet); this.hello = here && this.bot.where === ROOF && !this.bot.fly && this.view === -1 && this.bot.want === ROOF && (this.since < 3 || t < this.wave) ? lin(this.hello, true, 0.4) : lin(this.hello, false, 0.5); this.panel = lin(this.panel, live && !(this.leaving && this.bot.where === ROOF && !this.bot.fly), 0.3);
    this.here = here; this.guide(dt, here, calmly);
    this.stepSum(dt); this.stepTwo(dt); this.stepRadar(dt); this.stepMuse(dt); this.stepShirt(dt); this.stepBeat(dt); this.stepMap(dt); this.stepBall(dt); this.talk(dt, here, calmly);
    this.drawers.forEach((d, i) => { const open = this.view === 8 && this.drawer === i; d.pull = clamp(d.pull + (open ? dt : -dt) / 0.3); const e = ease(d.pull) * 0.2; this.lift(d.n, 0, 0, e); this.lift(d.b, 0, 0, e); this.move(d.b, null, null, [1, 1, Math.max(e, 0.0001) / 0.05]); }); { const d = this.drawer >= 0 ? this.drawers[this.drawer] : null, same = this.tagText.t === this.tagName; this.tagAt = lin(this.tagAt, d && d.pull === 1 && same, 0.16); if (!same && this.tagAt === 0) this.tagText.t = this.tagName ?? ""; if (d) this.tagFor = this.drawer; const p = DW(this.tagFor ?? 0), k = ease(this.tagAt); this.move(this.tag, V(clamp(p.x, -0.98, 0.98), p.y + 0.12 + 0.075 * k, DP / 2 + 0.13), null, k); this.tagText.on = k > 0.3 ? 1 : 0; }
    this.knock = damp(this.knock, 0, 5, dt); this.move(this.next, null, turn(Math.sin(t * 16) * 0.09 * this.knock, 0, 0), 1); this.lamps.forEach((b, i) => { const g = i === this.over || i === this.bot.where || i === this.view ? 1 : 0; b.g = damp(b.g ?? 0, g, 8, dt); this.paint(b.i, b.ink.map((v, k) => (k > 3 && k < 7 ? v * (1 + 1.3 * b.g) : v))); });
    for (let i = 0; i < DIMS; i++) { const v = this.view, goal = v < 0 ? 1 : v === 8 ? (i === SHELL ? 1 : i === BOT ? 0.6 : 0.3) : i === v || i === BOT ? 1 : i === SHELL ? 0.62 : 0.2; this.dim[i] += (goal - this.dim[i]) * (1 - Math.exp(-6 * dt)); if (Math.abs(goal - this.dim[i]) < 0.004) this.dim[i] = goal; }
    this.stepBot(dt); const F = this.bot.fly; this.lit = lin(this.lit, !F, F ? 0.12 : 0.25); this.laid = lin(this.laid, here && this.panel === 1, 0.35); const to = F ? F.to : this.bot.where, o = SPOT[to] ?? V(), g = this.finger ?? (F ? null : to === SUM && (this.clap || this.sum.picked !== null) ? this.tiles[this.clap?.b ?? this.sum.picked].p : to === TWO && this.push.t < 1.2 ? V(o.x + T_X, o.y + 0.5, -0.2) : to === RAD && this.act && t - this.act < 2.5 ? V(o.x + R_BAR(this.found >= 0 ? this.found : 2), o.y + 0.2, R_Z) : this.gazeIn(to)) ?? V(o.x * 0.3, o.y + 1, 9); this.gaze.lerp(g, 1 - Math.exp(-7 * dt)); this.pose(to); this.place();
  }
  /** Left alone, it shows how things work. On the whole house it goes in after 3 seconds and plays in one room after another; in a room the visitor chose, it shows the first moves and then waits. */
  guide(dt, here, calmly) {
    const B2 = this.bot, v = this.view, there = !B2.fly && B2.where === B2.want; if (!here) { this.touring = false; this.plan = null; return; }
    if (v === -1 && !this.touring && there && B2.where !== ROOF && this.idle > -1) B2.want = ROOF; if (calmly || this.hold?.()) { this.plan = null; return; }
    if (this.touring && there && this.since > (v === -1 ? 4 : v === SUM ? (this.sum.solved ? 3 : 14) : 9) && !this.plan && !this.clap && !this.leaf && (v !== SUM || this.sum.picked === null)) this.tour();
    else if (!this.touring && v === -1 && there && B2.where === ROOF && this.idle > (this.met ? 8 : 3)) { this.touring = true; this.onTour?.(true); this.tour(); }
    const P = this.plan; if (P) { P.t += dt; if (!P.done && P.t > (P.quick ? 0.1 : 0.38)) { P.done = true; this.showing = true; P.go(); this.showing = false; } if (P.t > (P.quick ? 0.1 : 0.38) + P.rest) this.plan = null; return; }
    if (!there || v < 0 || v > 7 || v !== B2.where || this.since < 0.9) return; const known = this.played[v] !== undefined; if (!this.touring) { if (this.idle < (known ? 14 : 3)) return; if (this.left === 0) this.left = v === SUM ? 4 : v === BEAT ? 9 : known ? 2 : 3; if (this.left === 1) { this.left = 0; this.idle = known ? 0 : -6; return; } this.left--; }
    const S = this.showMove(v); if (S) { this.plan = { ...S, t: 0 }; this.ringAt = { a: S.a, b: S.b ?? S.a, t: 0, quick: !!S.quick }; }
  }
  /** The next stop: every room once, then back up to the roof. */
  tour() { this.tourNo = (this.tourNo + 1) % (TOUR.length + 1); const v = TOUR[this.tourNo] ?? -1; this.enter(v, -1, true); if (v === -1) this.bot.want = ROOF; this.since = 0; this.onVisit?.(v); }
  /** One move for the room it's in, by the robot itself. */
  showMove(v) {
    const o = SPOT[v], at = (x, y) => V(o.x + x, o.y + y, 0.5); if (v === SUM) { if (this.clap || this.tiles.some((T) => T.from)) return null; const h = this.hint() ?? (this.sum.picked ?? this.sum.tiles.findIndex((x) => x !== null)), p = h < 3 ? this.tiles[h].p.clone().setZ(0.5) : at(...S_KEY[h - 3]); return { a: p, go: () => this.press(h), rest: h < 3 && this.sum.sign ? 2 : 0.7 }; }
    if (v === TWO) { const dir = ["left", "down", "right", "down", "left", "up"][(this.swipeNo = ((this.swipeNo ?? -1) + 1) % 6)], d = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] }[dir]; return { a: at(T_X - d[0] * 0.2, 0.44 - d[1] * 0.2), b: at(T_X + d[0] * 0.2, 0.44 + d[1] * 0.2), go: () => this.slide(dir), rest: 0.75 }; }
    if (v === RAD) { const i = (this.found + 7) % 6; return { a: at(R_BAR(i), R_TALL[i] * 0.5 + 0.02), go: () => this.ask(i), rest: 1.6 }; } return this.showIn(v);
  }
  /** The robot makes its own next move, now. False while it can't: it isn't there yet, or its hands are full. */
  nudge() { const v = this.view, B2 = this.bot; if (!this.here || v < 0 || v > 7 || B2.where !== v || B2.fly) return false; const S = this.showMove(v); if (!S) return false; this.ringAt = { a: S.a, b: S.b ?? S.a, t: 0, quick: !!S.quick }; this.showing = true; S.go(); this.showing = false; return true; }
  /** Someone knows already what to do in this room, so its board stays away. */
  known(room) { this.played[room] ??= this.t; }
  /** The speech boards and the ring. */
  talk(dt, here, calmly) {
    const B2 = this.bot, w = B2.where, v = this.view, there = here && !B2.fly && B2.want === w && this.lit > 0.9, over = there && v === -1 && w === ROOF, inside = there && v === w && v < 8 && (this.played[v] === undefined || this.t - this.played[v] < 0.8), line = this.wording(over ? (this.met ? AGAIN : HI) : inside ? FIRST[v] : ""), which = over ? 0 : 1;
    this.boards.forEach((b, i) => { const want = line && which === i && this.said === line; b.k = calmly ? (want ? 1 : 0) : clamp(b.k + (want ? dt : -dt) / (want ? 0.26 : 0.14)); }); if (line && this.said !== line && this.boards.every((b) => b.k === 0)) { this.said = line; this.onLine?.(line.replace("\n", " ")); } if (!line && this.boards.every((b) => b.k === 0)) this.said = "";
    const o = SPOT[w] ?? V(), k = this.boards.map((b) => { const u = ease(b.k); return u + 0.08 * Math.sin(Math.PI * b.k); }), bob = calmly ? 0 : 0.008 * Math.sin(this.t * 2.2), at = [V(-0.42, TOP + 1.02 + bob, 0.58), V(o.x, o.y + 1.045 + bob, 0.58)]; this.boards.forEach((b, i) => { this.move(b.n, at[i], null, k[i]); b.l.t = this.said; b.l.on = k[i] > 0.3 ? 1 : 0; });
    const h = this.head.mid, i = k[0] > 0 ? 0 : 1, p = i === 0 ? V(at[0].x + 0.65 * k[0], at[0].y - 0.06, 0.548) : V(clamp(h.x, o.x - 0.45, o.x + 0.45), at[1].y - 0.1 * k[1], 0.548); this.move(this.beak, p, null, k[i]);
    const R = this.ringAt; let s = 0; if (R) { R.t += dt; const all = R.quick ? 0.34 : 0.95, e = step(0.3, 0.72, R.t); s = Math.sin(Math.PI * clamp(R.t / all) ** 0.7) * (R.quick ? 0.8 : 1); this.ring.a = clamp(s * 1.6); this.move(this.ringN, R.a.clone().lerp(R.b, e), null, 0.55 + 0.45 * s); if (R.t >= all) this.ringAt = null; } this.ring.on = R && s > 0.02 ? 1 : 0;
  }
  place() {
    const { P, Q, S, N, n, home, turn: T, size, node, show, own } = this; this.LA.set(this.A); this.LE.set(this.E);
    for (let i = 0; i < n; i++) { const o = node[i] * 10, a = i * 4, b = i * 3, k0 = N[o + 7], k1 = N[o + 8], k2 = N[o + 9], x = home[b] * k0, y = home[b + 1] * k1, z = home[b + 2] * k2, qx = N[o + 3], qy = N[o + 4], qz = N[o + 5], qw = N[o + 6], cx = qy * z - qz * y + qw * x, cy = qz * x - qx * z + qw * y, cz = qx * y - qy * x + qw * z, tx = T[a], ty = T[a + 1], tz = T[a + 2], tw = T[a + 3], v = show[i];
      P[a] = N[o] + x + 2 * (qy * cz - qz * cy); P[a + 1] = N[o + 1] + y + 2 * (qz * cx - qx * cz); P[a + 2] = N[o + 2] + z + 2 * (qx * cy - qy * cx); P[a + 3] = own[i] ? 0.001 : 2.001; Q[a] = qw * tx + tw * qx + qy * tz - qz * ty; Q[a + 1] = qw * ty + tw * qy + qz * tx - qx * tz; Q[a + 2] = qw * tz + tw * qz + qx * ty - qy * tx; Q[a + 3] = qw * tw - qx * tx - qy * ty - qz * tz; S[a] = size[b] * k0 * v; S[a + 1] = size[b + 1] * k1 * v; S[a + 2] = size[b + 2] * k2 * v; S[a + 3] = 0; }
    if (this.bot.fly) this.carry(); this.dirty = true;
  }
  /** Where a label is: place, turn and size. */
  label(l, p, q) { const N = this.N, o = l.node * 10; q.set(N[o + 3], N[o + 4], N[o + 5], N[o + 6]); p.set(l.p.x * N[o + 7], l.p.y * N[o + 8], l.p.z * N[o + 9]).applyQuaternion(q); p.x += N[o]; p.y += N[o + 1]; p.z += N[o + 2]; const hidden = l.dim === BOT && this.lit < 1; return hidden || !l.on ? 0 : Math.min(N[o + 7], N[o + 8]); }

  // ---- fingers
  /** What a ray meets: a room, a drawer, the empty frame, or a thing in the room that is open. */
  hit(ray) {
    const on = (z) => { const k = (z - ray.origin.z) / ray.direction.z; return V(ray.origin.x + ray.direction.x * k, ray.origin.y + ray.direction.y * k, z); }, f = on(DP / 2), room = f.y > Y(0) - TH && f.y < TOP && Math.abs(f.x) < RW + TH ? (3 - clamp(Math.floor((f.y - Y(0)) / (RH + TH)), 0, 3)) * 2 + (f.x > 0 ? 1 : 0) : -1, near = (list, r) => { let best = null; list.forEach((p, i) => { const v = p.clone().sub(ray.origin), a = v.dot(ray.direction), m = Math.sqrt(Math.max(0, v.lengthSq() - a * a)); if (m < r && (!best || m < best.m)) best = { i, m }; }); return best; };
    if (this.view >= 0 && this.view < 8) { const o = SPOT[this.view]; if (room !== this.view) return { what: "out", room, p: f }; const at = this.bot.where === this.view && !this.bot.fly; if (at && this.view === SUM) { const a = near(this.tiles.map((T, i) => (this.shown[i] === null ? V(0, -99, 0) : T.p)), 0.13), b = near(this.signs.map((s) => V(...this.N.subarray(s.n * 10, s.n * 10 + 3))), 0.1); if (a && (!b || a.m <= b.m)) return { what: "tile", i: a.i, p: f }; if (b) return { what: "sign", i: b.i, p: f }; } if (at && this.view === RAD) { const p = on(R_Z + 0.05), i = Math.round((p.x - o.x + 0.5) / 0.2); if (p.y - o.y < 0.42 && i >= 0 && i < 6) return { what: "bar", i, p: f }; } if (at) { const h = this.hitIn(this.view, on, near); if (h) return { ...h, p: f }; } const h = near([this.head.mid.clone()], 0.17); return { what: h ? "bot" : "room", room, i: this.view, p: f }; }
    if (f.y < Y0 && f.y > -0.05 && Math.abs(f.x) < RW + TH + 0.1) return { what: "drawer", i: clamp(Math.floor(f.x / WD(f.y <= 0.28) + inRow(f.y <= 0.28) / 2), 0, inRow(f.y <= 0.28) - 1) + (f.y > 0.28 ? 0 : ROW), p: f }; if (this.bot.where === ROOF && near([this.head.mid.clone(), this.head.mid.clone().add(V(0, -0.4, 0))], 0.36)) return { what: "bot", p: f }; if (f.y >= TOP && f.y < TOP + 0.85 && f.x < 0.05 && f.x > -(RW + TH + 0.1)) return { what: "next", p: f }; return room >= 0 ? { what: "room", room, i: room, p: f } : { what: "out", room: -1, p: f };
  }
  /** What the view has to show: its middle, how wide and how high. */
  frame() { const v = this.view; if (v < 0) return { x: 0, y: 3.0, w: 3.05, h: 6.35 }; if (v === 8) return { x: clamp(DW(this.drawer).x, -0.72, 0.72), y: 0.32, w: 1.62, h: 1.0 }; return { x: SPOT[v].x, y: SPOT[v].y + RH / 2 + 0.075, w: 1.34, h: 1.34 }; }
}
