// What stands in the last five rooms, how each is played, and what the robot does with it: AbhiYourPal Originals, Shirty, Beat Maker, Mapped and 3D Effects.
import { Color, Vector3 } from "three";
import { COLOR } from "./robot.js";
import { turn } from "./pose.js";
import { B } from "./crew.js";
import { EVENTS, NOVELS } from "../content/projects.ts";

export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), W = COLOR.green, D = COLOR.dark, G = COLOR.brass, clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), ease = (t) => t * t * (3 - 2 * t), step = (a, b, t) => ease(clamp((t - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
/** Paint from a screen color: color and metal, then its own light and roughness. */
export const ink = (hex, { glow = 0, metal = 0.1, rough = 0.3 } = {}) => { const c = new Color(hex); return [c.r, c.g, c.b, metal, c.r * glow, c.g * glow, c.b * glow, rough]; };
const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const RW = 1.22, RH = 0.98, TH = 0.12, DP = 0.92, X = [-(RW + TH) / 2, (RW + TH) / 2], Y0 = 0.52, Y = (r) => Y0 + r * (RH + TH) + TH, TOP = Y(4);
export const [SUM, RAD, TWO, MUSE, SHIRT, BEAT, MAP, FX] = [0, 1, 2, 3, 4, 5, 6, 7], ROOF = 8;
/** The middle of each room's floor. */
export const SPOT = [[0, 3], [1, 3], [0, 2], [1, 2], [0, 1], [1, 1], [0, 0], [1, 0]].map(([c, r]) => V(X[c], Y(r), 0));

// ---- AbhiYourPal Originals: a big book on a stand. A page is drawn round the spine: x across it, y up it, z out of it
const M_AT = V(0.215, 0.105, 0.3), M_TILT = turn(-0.57, 0, 0), M_OPEN = 0.16, BOOKS = ["#2ad4c0", "#e4574c", "#f0b84a", "#5d7df0", "#b15df0", "#f4efe2", "#3fae6a", "#f2784b", "#4fb8e8", "#d14fb8", "#e8857c", "#8fb34a", "#8a4be8", "#f6d36b"].map((c) => [ink(c, { glow: 0.22 }), ink(c, { glow: 0.95 })]), page = (a) => M_TILT.clone().multiply(turn(0, -a, 0)), PI = Math.PI;
const bookAt = (i) => V(-0.07 + (i % 7) * 0.092, (i < 7 ? 0.71 : 0.47) + 0.017, -0.325), bookTall = (i) => 0.13 + ((i * 7 + (i > 6 ? 3 : 0)) % 4) * 0.014;
// ---- Shirty: a shirt of soft blocks, five colors, four prints
const S_CELL = 0.076, S_ROWS = [".##...##.", "#########", "#########", "#########", "..#####..", "..#####..", "..#####..", "..#####.."], DYES = [["Red", "#e2342b"], ["Yellow", "#f0b429"], ["Green", "#35b26a"], ["Blue", "#3b7de8"], ["Purple", "#8a4be8"]], cloth = (hex) => ink(hex, { rough: 0.6, metal: 0, glow: 0.45 }), CHALK = ink("#f4efe2", { rough: 0.6, glow: 0.2 }), dyeX = (i) => -0.16 + i * 0.15;
const PRINTS = [["The logo", "2,4 3,3 3,4 3,5 4,3 4,5"], ["A heart", "2,3 2,5 3,2 3,3 3,4 3,5 3,6 4,3 4,4 4,5 5,4"], ["Stripes", "2,0 2,1 2,2 2,3 2,4 2,5 2,6 2,7 2,8 4,2 4,3 4,4 4,5 4,6 6,2 6,3 6,4 6,5 6,6"], ["A smile", "2,3 2,5 4,2 5,3 5,4 5,5 4,6"], ["Plain", ""]].map(([name, list]) => [name, new Set(list.split(" "))]);
// ---- Beat Maker: six pads on a slope, a bar of light over each
const PADS = [["Bubbles", "#60d394"], ["Clay", "#d36060"], ["Confetti", "#c060d3"], ["Glimmer", "#d3d160"], ["Moon", "#606bd3"], ["UFO", "#60c2d3"]].map(([name, hex]) => [name, ink(hex, { glow: 0.25 }), ink(hex, { glow: 1.3 }), ink(hex, { glow: 0.55 })]), B_X = (i) => -0.11 + i * 0.125, KIT = { y: 0.237, z: 0.206, bot: -0.019, uy: -0.92, fx: -1.755, fy: 1.186, stick: 0.616, px: 1, py: -0.22, hang: 0.074, curl: 1.071 }, B_N = V(0, Math.SQRT1_2, Math.SQRT1_2), B_REST = [3, 6, 4, 7, 5, 4], B_ALL = 8, B_K = 0.3, B_BOT = () => V(0.2, 0.002, KIT.bot);
/** What the robot plays when it's left alone. */
const BEAT_LINE = [0, 3, 1, 3, 0, 0, 1, 4, 0, 3, 1, 5, 2, 3, 1, 4];
// ---- Mapped: a map of blocks and seven pins
const MAPS = ["..######...##....", ".#######..#######", "..#####..########", "...###...#######.", "....#...####.##..", "....##...###..#..", "....##...##...##.", "....#.....#......"], P_X = -0.168, P_C = 0.0462, mapX = (c) => P_X + (c - 8) * P_C, mapY = (r) => 0.73 - r * 0.06, PIN = ink("#ff6a3d", { glow: 0.8 }), PINHOT = ink("#ffd06a", { glow: 1.5 }), P_K = 0.27, P_BOT = V(0.395, 0.002, 0.2), P_YAW = -0.9;
// ---- 3D Effects: a ball to roll under the robot's feet, a row of lamps, and a new pattern for the ball each time a lit one is reached
const F_R = 0.2, F_Y = 0.208, F_Z = 0.02, F_MAX = 0.2, F_LAMPS = [-0.2, -0.1, 0, 0.1, 0.2], F_K = 0.205, OFF = ink("#28406e", { glow: 0.25 }), LAMP = ink("#ffc24d", { glow: 1.7 });
const hue = (h, glow = 0.3) => { const c = new Color().setHSL(((h % 1) + 1) % 1, 0.78, 0.55); return [c.r, c.g, c.b, 0.1, c.r * glow, c.g * glow, c.b * glow, 0.25]; }, RED = ink("#ff5148", { rough: 0.25, glow: 0.16 }), PALE = ink("#f6efe2", { rough: 0.3, glow: 0.12 }), NAVY = ink("#1d3f8f", { rough: 0.3, glow: 0.2 }), GOLD = ink("#ffbe4a", { metal: 0.6, glow: 0.35 });
/** Each pattern paints a plate from its place on the ball: u round it, v from top to bottom, and the time. */
const LOOKS = [["Plain", () => RED], ["Stripes", (u, v) => (Math.floor(v * 6) % 2 ? PALE : RED)], ["Checkers", (u, v) => ((Math.floor(u * 6) + Math.floor(v * 6)) % 2 ? PALE : NAVY)], ["Rainbow", (u, v, t) => hue(u + t * 0.12)], ["Pulse", (u, v, t) => blend(NAVY, hue(0.52, 1.3), 0.5 + 0.5 * Math.sin(t * 4 - v * 9))], ["Spiral", (u, v, t) => (((u + v * 1.4 - t * 0.25) % 1) + 1) % 1 < 0.5 ? GOLD : NAVY], ["Halves", (u) => (u < 0.5 ? GOLD : PALE)], ["Twinkle", (u, v, t) => blend(NAVY, PALE, Math.max(0, Math.sin(t * 3 + u * 37 + v * 91)) ** 6)]];

/** The house builds on this. It has the nodes, the clock and the robot; this has the five rooms. */
export class Rooms {
  /** on: puts what it draws on a node. box and text are placed from the middle of the room's floor. */
  furnish({ box, text, room, on, list, K, o }) {
    const local = (n, f) => on(n, () => { const a = this.at0[n], b = o(); f((x, y, z, ...r) => box(a.x - b.x + x, a.y - b.y + y, a.z - b.z + z, ...r), (t, x, y, z, ...r) => text(t, a.x - b.x + x, a.y - b.y + y, a.z - b.z + z, ...r)); }), hang = (v) => { const b = o(); return this.hang(b.x + v.x, b.y + v.y, b.z + v.z); };
    room(MUSE); for (const y of [0.47, 0.71]) box(0.206, y, -0.325, 0.71, 0.03, 0.15, G);
    this.books = NOVELS.map((_, i) => { const p = bookAt(i), n = hang(p); let b; local(n, (bx) => { b = bx(0, bookTall(i) / 2, 0, 0.066, bookTall(i), 0.11, BOOKS[i][0]); bx(0, bookTall(i) * 0.72, 0.0565, 0.05, 0.018, 0.003, G); }); return { n, b, out: 0 }; });
    box(M_AT.x, 0.02, 0.2, 0.26, 0.036, 0.2, D); box(M_AT.x, 0.0415, 0.2, 0.2, 0.007, 0.15, G); box(M_AT.x, 0.107, 0.15, 0.07, 0.122, 0.05, D);
    const cover = ink("#0fae9c"), paper = ink("#fbf3df", { rough: 0.7, glow: 0.12 }), INK = "#4a3517"; this.pages = [1, -1].map((d) => { const n = hang(M_AT); let l; local(n, (bx, tx) => { bx(d * 0.168, 0.165, -0.0495, 0.325, 0.35, 0.02, cover); bx(d * 0.156, 0.168, -0.022, 0.3, 0.315, 0.031, paper); l = tx(d > 0 ? NOVELS[0].page : "1", d * 0.156, 0.168, -0.0055, 0.27, 0.27, INK); }); return { n, l }; });
    this.leafN = hang(M_AT); local(this.leafN, (bx, tx) => { bx(0.156, 0.168, 0.0015, 0.292, 0.305, 0.005, paper); this.leafA = tx(NOVELS[0].page, 0.156, 0.168, 0.0046, 0.27, 0.27, INK); }); this.leafM = hang(M_AT); local(this.leafM, (bx, tx) => { this.leafB = tx("1", -0.156, 0.168, 0.0016, 0.27, 0.27, INK); });

    room(SHIRT); box(0.14, 0.885, -0.12, 0.9, 0.026, 0.03, G); for (const x of [-0.31, 0.575]) box(x, 0.436, -0.12, 0.03, 0.866, 0.03, G); box(0.14, 0.812, -0.12, 0.42, 0.024, 0.03, G); box(0.14, 0.848, -0.12, 0.028, 0.044, 0.028, G); this.cells = [];
    S_ROWS.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== "#") return; const sl = i < 2 || i > 6, x = 0.14 + (i - 4) * S_CELL, y = 0.755 - j * S_CELL - (sl && j > 0 ? 0.012 * (i === 0 || i === 8 ? 2 : 1) : 0); this.cells.push({ key: j + "," + i, x, y, b: box(x, y, -0.12, S_CELL * 0.95, S_CELL * 0.95, i === 0 || i === 8 ? 0.1 : 0.14, CHALK), u: 1, from: null }); }));
    this.dyes = DYES.map(([, hex], i) => { const n = hang(V(dyeX(i), 0.002, 0.32)); let b; local(n, (bx) => { b = bx(0, 0.045, 0, 0.11, 0.09, 0.11, ink(hex, { glow: 0.15 })); }); return { n, b, a: ink(hex, { glow: 0.15 }), z: ink(hex, { glow: 0.9 }), press: 0 }; });

    room(BEAT); const q = turn(-PI / 4, 0, 0), put = (n, dz, sx, sy, sz, c) => { const b = box(0, 0, 0, sx, sy, sz, c); b.q = [q.x, q.y, q.z, q.w]; const p = B_N.clone().multiplyScalar(dz).add(n ? V() : V(0.2, KIT.y, KIT.z).add(o())); b.p = p.toArray(); return b; }; box(0.2, 0.034, 0.17, 0.7, 0.064, 0.14, D); for (const x of [-0.12, 0.52]) box(x, (KIT.y + 0.031) / 2, 0.142, 0.05, KIT.y - 0.107, 0.05, G); put(0, -0.034, 0.79, 0.215, 0.026, D); put(0, -0.0145, 0.775, 0.2, 0.008, G);
    this.pads = PADS.map(([, dull], i) => { const n = hang(V(B_X(i), KIT.y, KIT.z)); let b; on(n, () => { b = put(n, 0.008, 0.108, 0.165, 0.03, dull); }); return { n, b, press: 0, hot: 0 }; }); this.bulbs = PADS.map(([, , , c], i) => Array.from({ length: B_ALL }, (_, j) => box(B_X(i), 0.3 + j * 0.075, -0.393, 0.1, 0.06, 0.03, c))); this.level = [...B_REST];

    room(MAP); box(P_X, 0.52, -0.39, 0.8, 0.54, 0.03, ink("#1f6f9e", { rough: 0.4, glow: 0.35 })); MAPS.forEach((r, j) => { let i = 0; while (i < r.length) { if (r[i] !== "#") { i++; continue; } let n = i; while (r[n] === "#" && n - i < 4) n++; const w = n - i; box(mapX(i + w / 2 - 0.5), mapY(j), -0.36, w * P_C - 0.005, 0.055, 0.026, ink(j < 2 ? "#dfe6c8" : "#8cbf5a", { glow: 0.3 })); i = n; } });
    this.pins = EVENTS.map((e) => { const p = V(mapX(e.at[0]), mapY(e.at[1]), -0.34), n = hang(p); let b; local(n, (bx) => { bx(0, 0, 0.04, 0.014, 0.014, 0.085, G); b = bx(0, 0, 0.108, 0.044, 0.044, 0.044, PIN, 0, 0, PI / 4); }); return { n, b, p, hop: 0 }; });
    this.flag = hang(V(P_X, 0.6, -0.14)); local(this.flag, (bx, tx) => { bx(0, 0, 0, 0.19, 0.088, 0.022, D); bx(0, -0.0495, 0, 0.19, 0.01, 0.026, G); this.year = tx(EVENTS[0].year, 0, 0.002, 0.0118, 0.18, 0.085, "#ffd06a"); });

    room(FX); this.ballN = hang(V(0, F_Y, F_Z)); this.skin = []; on(this.ballN, () => { let v = 0; for (const [a, b2, m] of [[0, 0.18, 6], [0.18, 0.34, 9], [0.34, 0.5, 12], [0.5, 0.66, 12], [0.66, 0.82, 9], [0.82, 1, 6]]) { const f = K.ball([0, 0, 0], [F_R, F_R, F_R]); for (let i = 0; i < m; i++) for (const b of K.cutOut(() => K.plate("pelvis", f, i / m, (i + 1) / m, a, b2, { t: F_R * 0.2, color: 0, gap: 0.001 }))) { list.push({ ...b, cut: 0, ink: RED, node: this.ballN, dim: FX, u: (i + 0.5) / m, v }); this.skin.push(list.at(-1)); } v += 1 / 6; } }); local(this.ballN, (bx) => bx(0, 0, 0, F_R * 0.8, F_R * 0.8, F_R * 0.8, D));
    this.lamps5 = F_LAMPS.map((x) => { box(x, 0.0085, 0.4, 0.088, 0.013, 0.06, G); return box(x, 0.0325, 0.4, 0.068, 0.033, 0.042, OFF); });
  }
  resetRooms() {
    this.novel = 0; this.leaf = null; this.sweeps = this.swept = 0; this.dye = 3; this.print = 0; this.cells?.forEach((c) => { c.u = 1; c.want = this.tintOf(c); c.is = c.want; }); this.wear = DYES[3][1]; this.wearAt = null; this.hits = [1, 4].map((i) => ({ i, t: 9 })); this.heard = new Set(); this.show6 = 9; this.pin = -1; this.pinAt = -9; this.sign6 = 0; this.aimAt = V(-0.2, 0.6, -0.23); this.ballX = 0; this.ballGoal = 0; this.ballV = 0; this.look5 = 0; this.lamp = 3; this.onLamp = 0; this.stride = 0;
  }
  /** Everything in the five rooms is back in its place. */
  get tidy() { return !this.leaf && Math.abs(this.ballX) < 0.0005 && this.cells.every((c) => c.u === 1) && this.sign6 === 0 && this.hits.every((h) => h.t > 0.5); }

  // ---- AbhiYourPal Originals
  /** Opens the book at a novel. The page turns forward for a later one, back for an earlier one. held: a finger has the page. */
  open(i, held = false) {
    if (this.bot.where !== MUSE || this.bot.fly || this.leaf) return false; const n = NOVELS.length, to = ((i % n) + n) % n; if (to === this.novel) return false; const d = i > this.novel ? 1 : -1, was = this.novel; this.did(); this.leaf = { d, was, to, u: 0, held, v: 0 }; const a = d > 0 ? was : to, b = d > 0 ? to : was; this.leafA.t = NOVELS[a].page; this.leafB.t = String(b + 1); this.pages[0].l.t = NOVELS[b].page; this.pages[1].l.t = String(a + 1); if (!held) this.arrive(); return true;
  }
  arrive() { const N = NOVELS[(this.novel = this.leaf.to)]; this.leaf.told = true; this.tell(`${N.name}. ${N.kind}, ${N.chapters} chapters.`); }
  /** A finger drags the page: how far across the screen it has gone, -1 to 1. */
  drag(dx) { const L = this.leaf; if (!L) { if (Math.abs(dx) > 0.03) this.open(this.novel + (dx < 0 ? 1 : -1), true); return; } if (L.held) L.goal = clamp((-dx * L.d - 0.03) * 1.9, 0, 1); }
  /** Lets go of the page: past a third it goes over, before that it falls back. */
  let(fast = false) { const L = this.leaf; if (!L?.held) return; L.held = false; if (L.goal > 0.33 || fast) this.arrive(); else L.back = true; }
  stepMuse(dt) {
    const L = this.leaf, on = this.bot.where === MUSE && !this.bot.fly; let a = M_OPEN; if (L) { if (L.held) L.u = damp(L.u, L.goal ?? 0, 18, dt); else L.u = clamp(L.u + ((L.back ? -1 : 1) * dt) / 0.75); const e = L.held || L.back ? L.u : L.u < 1 ? mix(L.u, ease(L.u), 0.6) : 1; a = mix(M_OPEN + 0.02, PI - M_OPEN - 0.02, L.d > 0 ? e : 1 - e); if (!L.held && (L.back ? L.u === 0 : L.u === 1)) { this.leaf = null; this.pages[0].l.t = NOVELS[this.novel].page; this.pages[1].l.t = String(this.novel + 1); if (!L.back && this.novel % 7 === 6) this.feel("joyful", 1.4); } }
    this.pages.forEach((p, i) => this.move(p.n, null, page(i ? -M_OPEN : M_OPEN), 1)); this.sweeps = damp(this.sweeps, L ? 1 : 0, 10, dt); if (L) this.swept = damp(this.swept, (a - M_OPEN) / (PI - 2 * M_OPEN), 14, dt); const k = L ? 1 : 0, q = page(a); this.move(this.leafN, null, q, k); this.move(this.leafM, null, q.clone().multiply(turn(0, PI, 0)), k); this.leafA.on = this.leafB.on = k;
    this.books.forEach((b, i) => { b.out = damp(b.out, on && i === this.novel ? 1 : 0, 9, dt); if (b.out < 0.001) b.out = 0; this.lift(b.n, 0, 0, 0.05 * b.out); this.paint(b.b.i, blend(BOOKS[i][0], BOOKS[i][1], b.out)); });
  }

  // ---- Shirty
  tintOf(c, dye = this.dye, print = this.print) { return PRINTS[print][1].has(c.key) ? CHALK : cloth(DYES[dye][1]); }
  /** A new color runs over the shirt from its block, and the robot puts on the same. */
  dip(i) { if (this.bot.where !== SHIRT || this.bot.fly) return false; this.did(); this.dyes[i].press = 1; if (i === this.dye && this.cells.every((c) => c.u === 1)) { this.feel("curious", 1); this.tell(`It's ${DYES[i][0].toLowerCase()} already. Try another.`); return true; } this.dye = i; this.run(dyeX(i), 0); this.wearAt = this.t + 0.55; this.tell(`${DYES[i][0]}. I'll wear it too.`); return true; }
  /** The next print, from the middle outward. */
  stamp() { if (this.bot.where !== SHIRT || this.bot.fly) return false; this.did(); this.print = (this.print + 1) % PRINTS.length; this.run(0.14, 0.52); this.feel("curious", 1); this.tell(`${PRINTS[this.print][0]}${this.print === PRINTS.length - 1 ? ", no print" : ", in white"}.`); return true; }
  run(x, y) { for (const c of this.cells) { c.want = this.tintOf(c); c.wait = Math.hypot(c.x - x, c.y - y) * 0.75; if (c.u >= 1) c.u = 0; else if (c.u > 0.5) c.u = 1 - c.u; } }
  stepShirt(dt) {
    for (const c of this.cells) { if (c.u < 1) { if (c.wait > 0) c.wait -= dt; else { c.u = Math.min(1, c.u + dt / 0.36); if (c.u >= 0.5) c.is = c.want; } } this.show[c.b.i] = 1 - 0.6 * Math.sin(PI * c.u); this.paint(c.b.i, c.is); }
    this.dyes.forEach((d, i) => { d.press = damp(d.press, 0, 7, dt); this.move(d.n, null, null, [1, 1 - 0.55 * d.press, 1]); this.paint(d.b.i, i === this.dye ? d.z : d.a); }); if (this.wearAt !== null && this.t > this.wearAt) { this.wearAt = null; this.wear = DYES[this.dye][1]; this.bot.coat = -1; this.dress(this.bot.fly && this.bot.fly.to !== SHIRT ? this.bot.fly.from : this.bot.where); this.feel("joyful", 1.5); this.flash = this.t; }
  }

  // ---- Beat Maker
  /** A pad: the robot's nearer stick comes down on it, and its bar jumps. The page makes the sound. */
  hitPad(i) { if (this.bot.where !== BEAT || this.bot.fly) return false; this.did(); const h = this.hits[i > 2 ? 1 : 0]; h.from = this.tip(i > 2 ? 1 : 0); h.i = i; h.t = 0; const p = this.pads[i]; p.press = 1; p.hot = 1; this.level[i] = B_ALL; this.onPad?.(i, !!this.showing); if (!this.showing) { this.heard.add(i); const left = 6 - this.heard.size; if (!left) { this.heard.clear(); this.show6 = 0; this.feel("joyful", 2.4); this.tell("All six! That's the whole kit."); } else this.tell(`${PADS[i][0]}. ${this.heard.size} of 6 sounds found.`); } return true; }
  /** Where the end of a stick is, from the middle of the room: hanging over its pad, or on the way down to it. */
  tip(side) { const h = this.hits[side], up = (lift) => V(B_X(h.i), KIT.y, KIT.z).addScaledVector(B_N, lift), idle = h.t > 0.5 ? KIT.hang + 0.01 * Math.sin(this.t * 3 + side * 2) * (1 - this.quiet) : KIT.hang; if (h.t < 0.07) return (h.from ?? up(idle)).clone().lerp(up(0.042), step(0, 0.07, h.t)); return up(mix(0.042, idle, step(0.09, 0.3, h.t))); }
  stepBeat(dt) {
    this.show6 += dt; for (const h of this.hits) h.t += dt; this.pads.forEach((p, i) => { p.press = damp(p.press, 0, 11, dt); p.hot = damp(p.hot, 0, 5, dt); const s = this.show6 < 2 ? Math.max(0, Math.sin(this.show6 * 11 - i * 0.9)) : 0; const a = this.at0[p.n], e = -0.0045 * Math.sin(Math.min(1, p.press) * PI * 0.5); this.move(p.n, a.clone().addScaledVector(B_N, e)); this.paint(p.b.i, blend(PADS[i][1], PADS[i][2], Math.max(p.hot, s))); });
    const on = this.bot.where === BEAT && !this.bot.fly && !this.leaving; this.level.forEach((v, i) => { const goal = !on ? B_REST[i] : this.show6 < 2 ? 4.5 + 3.5 * Math.sin(this.show6 * 11 - i * 0.9) : 1.2; this.level[i] = damp(v, goal, on ? 3.4 : 6, dt); if (!on && Math.abs(this.level[i] - goal) < 0.02) this.level[i] = goal; this.bulbs[i].forEach((b, j) => { this.show[b.i] = clamp(this.level[i] - j); }); });
  }

  // ---- Mapped
  tellPin(i) { if (this.bot.where !== MAP || this.bot.fly) return false; this.did(); this.pin = i; this.pinAt = this.t; this.pins[i].hop = 1; const e = EVENTS[i]; this.tell(`${e.year}, ${e.place}. ${e.text}`); this.onPing?.(); return true; }
  stepMap(dt) {
    const on = this.bot.where === MAP && !this.bot.fly && !this.leaving, at = on ? this.pin : -1; this.pins.forEach((p, i) => { p.hop = damp(p.hop, 0, 4, dt); p.lit = damp(p.lit ?? 0, i === at ? 1 : 0, 9, dt); this.lift(p.n, 0, 0, 0); this.move(p.n, null, null, 1 + 0.2 * p.lit + 0.15 * Math.sin(p.hop * PI)); this.paint(p.b.i, blend(PIN, PINHOT, p.lit)); });
    const same = this.pinShown === at && at >= 0; this.sign6 = clamp(this.sign6 + (same ? dt : -dt) / 0.16); if (!same && this.sign6 === 0 && at >= 0) { this.pinShown = at; this.year.t = EVENTS[at].year; } const s = EVENTS[this.pinShown ?? 0], p = this.pins[this.pinShown ?? 0].p, k = ease(this.sign6), o = SPOT[MAP]; this.move(this.flag, V(o.x + clamp(p.x, -0.45, 0.1), o.y + p.y + (s.under ? -0.105 : 0.105), o.z - 0.14), null, k); this.year.on = k > 0.3 ? 1 : 0; if (at >= 0) this.aimAt.lerp(this.pins[at].p, 1 - Math.exp(-8 * dt));
  }

  // ---- 3D Effects
  /** Rolls the ball sideways under the robot. */
  roll(dx) { if (this.bot.where !== FX || this.bot.fly) return; this.did(); this.ballGoal = clamp(this.ballGoal + dx, -F_MAX, F_MAX); }
  rollTo(x) { this.roll(x - this.ballGoal); }
  toLamp(i) { this.rollTo(F_LAMPS[i]); }
  /** The next or last one, for the arrow keys: a color, a pin or a lamp. */
  along(d) { const v = this.view; if (v === MUSE) return this.open(this.novel + d); if (v === SHIRT) return this.dip((this.dye + d + 5) % 5); if (v === MAP) return this.tellPin((Math.max(this.pin, d > 0 ? -1 : 0) + d + this.pins.length) % this.pins.length); if (v === FX) { this.roll(d * 0.1); return true; } return false; }
  /** What the card says on coming in. */
  opening(v) { const N = NOVELS[this.novel]; return v === MUSE ? `Open at ${N.name}, ${this.novel + 1} of ${NOVELS.length}.` : v === SHIRT ? `${DYES[this.dye][0]}, with ${PRINTS[this.print][0].toLowerCase()}.`.replace(", with plain", ", no print") : v === BEAT ? "Find all six sounds." : v === MAP ? "Seven of its 78 events are on this map." : `${LOOKS.length} patterns to find for the ball.`; }
  stepBall(dt) {
    const on = this.bot.where === FX && !this.bot.fly && !this.leaving && this.bot.want === FX, was = this.ballX; if (!on) this.ballGoal = 0; const go = clamp((this.ballGoal - this.ballX) * 6, -0.62, 0.62); this.ballV = damp(this.ballV, go, 9, dt); this.ballX = clamp(this.ballX + this.ballV * dt, -F_MAX, F_MAX); if (Math.abs(this.ballGoal - this.ballX) < 0.0006 && Math.abs(this.ballV) < 0.01) { this.ballX = this.ballGoal; this.ballV = 0; } this.stride += (this.ballX - was) / 0.034;
    const L = F_LAMPS[this.lamp]; this.onLamp = on && Math.abs(this.ballX - L) < 0.022 ? this.onLamp + dt : 0; if (this.onLamp > 0.16) { this.look5 = (this.look5 + 1) % LOOKS.length; this.lookAt = this.t; this.lamp = (this.lamp + [2, 3, 1, 3][this.look5 % 4]) % 5; this.onLamp = 0; this.feel("joyful", 1.3); this.tell(`Pattern ${this.look5 + 1} of ${LOOKS.length}: ${LOOKS[this.look5][0].toLowerCase()}. Now the next lamp.`); if (!this.showing) this.onPing?.(); }
    const o = SPOT[FX]; this.move(this.ballN, V(o.x + this.ballX, o.y + F_Y, F_Z), turn(0, 0, -this.ballX / F_R), 1); const f = LOOKS[this.look5][1], e = clamp((this.t - (this.lookAt ?? -9)) / 0.45), before = LOOKS[(this.look5 + LOOKS.length - 1) % LOOKS.length][1]; for (const b of this.skin) this.paint(b.i, e < 1 && b.v > e * 1.2 ? before(b.u, b.v, this.t) : f(b.u, b.v, this.t)); this.lamps5.forEach((b, i) => { b.g = damp(b.g ?? 0, on && i === this.lamp ? 1 : 0, 10, dt); this.paint(b.i, blend(OFF, LAMP, b.g * (0.8 + 0.2 * Math.sin(this.t * 5)))); });
  }

  /** How the robot stands in one of the five rooms, and what its hands do. P: how it stands anywhere. */
  standIn(where, P, at, H, wig, sway) {
    const t = this.t, a = 1 - this.quiet, o = SPOT[where];
    if (where === MUSE) { const s = this.sweeps * a; return { ...P, at: at(-0.335, -0.07, 0.002), yaw: 0.45, hands: [H(-1), { p: [mix(0.86, mix(1.0, 0.62, this.swept), s), mix(1.36 + 0.03 * sway, 1.6 + 0.05 * Math.sin(this.swept * PI), s), mix(0.42, 0.52, s)], down: [mix(0.15, mix(0.5, -0.5, this.swept), s), mix(0.5, 0.8, s), mix(0.8, 0.4, s)], palm: [mix(-0.6, -1, s), 0.4, 0.2], pole: [1, -0.8, -0.2], curl: 0.2 }], head: [0.1, 0.1, 0.04] }; }
    if (where === SHIRT) { const u = clamp((t - (this.flash ?? -9)) / 1.2), j = Math.sin(u * PI) * a; return { ...P, at: at(-0.328, 0.13, 0.002), k: 0.3, yaw: 0.25 - 0.18 * j, hands: [H(-1), H(1)], head: [0.1 * j, 0.05, -0.04 - 0.08 * j], lean: 0.05 * Math.sin(u * PI * 4) * (1 - u) * a }; }
    if (where === BEAT) {
      const yaw = 0, hand = (side, d) => { const T = this.tip(side).sub(B_BOT()).divideScalar(B_K), u = V(d * -0.1, KIT.uy, 0.64).normalize(), f = V(-d * KIT.fx * -1, KIT.fy, -0.7), dn = f.sub(u.clone().multiplyScalar(f.dot(u))).normalize(), pm = u.clone().cross(dn).multiplyScalar(-d).normalize(), p = T.addScaledVector(u, -KIT.stick).addScaledVector(dn, -0.112).addScaledVector(pm, -0.09); return { p: p.toArray(), down: dn.toArray(), palm: pm.toArray(), pole: [d * KIT.px, KIT.py, -0.6], curl: KIT.curl, fist: true }; }, beat = Math.max(0, 1 - Math.min(this.hits[0].t, this.hits[1].t) / 0.25);
      return { ...P, at: B_BOT().add(o), k: B_K, yaw, hands: [hand(0, -1), hand(1, 1)], head: [0.07 * beat * a, 0, 0.03 * Math.sin(t * 2) * a] };
    }
    if (where === MAP) { const A = P_BOT, sh = V(-0.7, 1.38, 0), dir = this.aimAt.clone().sub(A).applyQuaternion(turn(0, -P_YAW, 0)).divideScalar(P_K).sub(sh), far = clamp(dir.length() - 1.02, 0.36, 0.67) * (1 - 0.3 * Math.sin(PI * clamp((t - this.pinAt) / 0.75) ** 0.6)); dir.normalize(); const p = sh.clone().addScaledVector(dir, far); return { ...P, at: A.clone().add(o), k: P_K, yaw: P_YAW, hands: [{ p: p.toArray(), down: dir.toArray(), palm: [0.1, -0.6, 0.8], pole: [-0.4, -1, 0.3], curl: 0.08 + 0.05 * sway }, H(1)], head: [-0.03, 0, 0] }; }
    const v = this.ballV / 0.62, l = clamp(v, -1, 1), s = Math.sin(this.stride * PI), run = Math.min(1, Math.abs(v) * 3), roll = 0.05 * Math.sin(t * 2.3) * a + 0.16 * l; return { ...P, at: at(this.ballX, F_Z, 0.4135), k: F_K, hands: [-1, 1].map((d) => ({ p: [d * 1.26, 1.52 - d * roll * 2.2, 0.12], down: [d, 0.1 - d * roll, 0], palm: [0, -1, 0.1], pole: [d * 0.2, -1, 0], curl: 0.1 })), feet: [[-0.17, Math.max(0, s) * 0.13 * run, 0, -0.1], [0.17, Math.max(0, -s) * 0.13 * run, 0, 0.1]], head: [0.05, 0, -roll * 0.6], lean: roll * 0.55 };
  }
  /** What it looks at while it works. */
  gazeIn(to) { const o = SPOT[to], since = this.t - (this.act ?? -9); if (to === MUSE) return this.leaf || since < 1.1 ? V(o.x + 0.2, o.y + 0.3, 0.3) : null; if (to === SHIRT) return since < 1 ? V(o.x + 0.2, o.y + 0.5, 0.05) : null; if (to === BEAT) { const h = this.hits[0].t < this.hits[1].t ? this.hits[0] : this.hits[1]; return h.t < 0.5 ? V(o.x + B_X(h.i), o.y + KIT.y, KIT.z + 0.2) : null; } if (to === MAP) return since < 1.3 && this.pin >= 0 ? this.pins[this.pin].p.clone().add(o) : null; if (to === FX) return Math.abs(this.ballV) > 0.05 ? V(o.x + F_LAMPS[this.lamp], o.y + 0.05, 0.45) : null; return null; }
  /** What a finger meets in one of the five rooms. on(z): where the ray crosses that depth. near: the closest of some points. */
  hitIn(v, on, near) {
    const o = SPOT[v], at = (p) => p.clone().add(o); if (v === MUSE) { const b = near(this.books.map((_, i) => at(bookAt(i)).add(V(0, bookTall(i) / 2, 0.055))), 0.075); if (b) return { what: "book", i: b.i }; const p = on(0.2), y = p.y - o.y, x = p.x - o.x; return y > 0.02 && y < 0.46 && x > -0.14 && x < 0.58 ? { what: "page", i: x > M_AT.x ? 1 : -1 } : null; }
    if (v === SHIRT) { const p = on(0.37), i = Math.round((p.x - o.x + 0.16) / 0.15); if (p.y - o.y < 0.14 && i >= 0 && i < 5) return { what: "dye", i }; const c = near(this.cells.map((k) => at(V(k.x, k.y, -0.05))), 0.075); return c ? { what: "shirt", i: 0 } : null; }
    if (v === BEAT) { const p = on(KIT.z), i = Math.round((p.x - o.x + 0.11) / 0.125), y = p.y - o.y; return y < 0.36 && y > -0.02 && i >= 0 && i < 6 ? { what: "pad", i } : null; }
    if (v === MAP) { const b = near(this.pins.map((p) => at(p.p).add(V(0, 0, 0.1))), 0.1); return b ? { what: "pin", i: b.i } : null; }
    const p = on(0.4), i = Math.round((p.x - o.x) / 0.1) + 2; return p.y - o.y < 0.08 && i >= 0 && i < 5 ? { what: "lamp", i } : null;
  }
  /** One move that shows how a room is played: where a finger would be, where it would go, and what it does. */
  showIn(v) {
    const o = SPOT[v], at = (x, y) => V(o.x + x, o.y + y, 0.5), n = (this.turnNo = (this.turnNo ?? -1) + 1); if (v === MUSE) return this.leaf ? null : { a: at(0.46, 0.27), b: at(-0.02, 0.27), go: () => this.open(this.novel + 1), rest: 2.3 };
    if (v === SHIRT) { const i = [0, 4, 1, 3, 2][(n >> 1) % 5]; return n % 2 ? { a: at(0.14, 0.52), go: () => this.stamp(), rest: 1.7 } : { a: at(dyeX(i), 0.06), go: () => this.dip(i), rest: 1.9 }; } if (v === BEAT) { const i = BEAT_LINE[(this.beatNo = ((this.beatNo ?? -1) + 1) % 16)]; return { a: at(B_X(i), KIT.y), go: () => this.hitPad(i), rest: 0.32, quick: true }; }
    if (v === MAP) { const i = (this.pin + 1) % this.pins.length, p = this.pins[i].p; return { a: at(p.x, p.y), go: () => this.tellPin(i), rest: 2.6 }; } const L = F_LAMPS[this.lamp]; return Math.abs(this.ballX - this.ballGoal) > 0.01 ? null : { a: at(this.ballX, 0.2), b: at(clamp(L * 1.3, -0.3, 0.3), 0.2), go: () => this.rollTo(L), rest: 1.5 };
  }
  roomWords() { return [[this.pages[0].l, NOVELS.map((n) => n.page)], [this.pages[1].l, NOVELS.map((_, i) => String(i + 1))], [this.year, EVENTS.map((e) => e.year)]]; }
}
/** The sticks it holds in Beat Maker's room, in the space of its hands. */
export const sticks = () => [["L", -1], ["R", 1]].flatMap(([k, d]) => [[KIT.stick / 2 - 0.09, KIT.stick + 0.1, 0.036, D], [KIT.stick - 0.015, 0.065, 0.065, G], [-0.14, 0.04, 0.055, G]].map(([x, l, w, c]) => ({ p: [d * x, -0.112, 0.09], q: [0, 0, 0, 1], s: [l, w, w], color: c, bone: B["palm" + k] })));
export { KIT };
