// The robot at rest: every block becomes one stone of the AP logo, and flies back when someone touches it.
// Two blocks never cross on the way: each pair is matched so that straight paths keep apart, all blocks set off together,
// and the swirl moves the whole space at once, so it can't push one block through another.
import { pairs, measure, slices } from "./points.js";
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const LOGO = { wide: 3.5, foot: 0.07, ring: 0.095, row: 0.088, gap: 0.012, deep: 0.36 };
const UNIT = LOGO.wide / 982, X = (x) => (x - 488) * UNIT, Y = (y) => LOGO.foot + (899 - y) * UNIT;
// the drawing itself, the same one as on the badge, going round each part. Its bowls are many short sides
const line = (list) => list.map(([x, y]) => [X(x), Y(y)]), bowl = (cx, cy, r, sides, from = -Math.PI / 2) => Array.from({ length: sides + 1 }, (_, i) => { const a = from + ((Math.PI / 2 - from) * i) / sides; return [cx + Math.cos(a) * r, cy - Math.sin(a) * r]; });
const PARTS = [
  { side: -1, line: line([[418, 336], [418, 576], [150, 576], [452, 26], [491, 1], [531, 26], [976, 838], [970, 888], [938, 899], [498, 899], ...bowl(508, 496, 160, 17, -Math.PI / 2 - 0.0625)]) },
  { side: -1, line: line([[418, 658], [418, 899], [42, 899], [2, 865], [7, 834], [105, 658]]) },
  { side: 1, line: line([[498, 416], ...bowl(498, 496, 80, 6).slice(0, -1)]) },
]; // side: which hand the inside is on

/** The sides of one part, in order. */
const edges = ({ line: L }) => L.map(([ax, ay], i) => { const [bx, by] = L[(i + 1) % L.length], l = Math.hypot(bx - ax, by - ay); return { ax, ay, l, ux: (bx - ax) / l, uy: (by - ay) / l }; });
const far = (e, x, y) => { const t = clamp((x - e.ax) * e.ux + (y - e.ay) * e.uy, 0, e.l); return Math.hypot(x - e.ax - e.ux * t, y - e.ay - e.uy * t); };
/** Counts how often a ray to the right meets the outline. */
const within = (P, x, y) => { let n = 0; for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]; if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) n++; } return n % 2 === 1; };

/** Where stones can lie: a gold rim that follows the outline, and rows of white ones inside it. */
function* beds() {
  const beds = [], w = LOGO.ring, EPS = 1e-4;
  for (const [which, part] of PARTS.entries()) {
    const E = edges(part), P = part.line, free = (x, y, d) => within(P, x, y) && E.every((e) => far(e, x, y) > d - EPS), runs = (ok, size, put) => { for (let i = 0; i < ok.length; i++) if (ok[i]) { let j = i; while (j < ok.length - 1 && ok[j + 1]) j++; if (j > i) put((i / (ok.length - 1)) * size, (j / (ok.length - 1)) * size); i = j; } };
    // the rim: every stone is cut at its ends, so corners meet in a clean miter and bowls close without gaps
    const bend = (p, q) => Math.atan2(p.ux * q.uy - p.uy * q.ux, p.ux * q.ux + p.uy * q.uy), S = part.side, last = E.length - 1;
    /** Where stone k of n starts and how long it is. A stone with a slanted end is long enough for its whole cut. */
    const share = (k, n, len, t0, t1) => { const end = (t) => (Math.abs(t) > 0.25 ? Math.max(len / n, (w * Math.abs(t)) / 2 + 0.028) : len / n), a = n > 1 ? end(t0) : len, b = n > 1 ? end(t1) : 0, mid = n > 2 ? (len - a - b) / (n - 2) : 0; return k === 0 ? [0, a] : k === n - 1 ? [len - b, b] : [a + mid * (k - 1), mid]; };
    let along = 0; E.forEach((e, i) => { const t0 = Math.tan((S * bend(E[i ? i - 1 : last], e)) / 2), t1 = Math.tan((S * bend(e, E[i === last ? 0 : i + 1])) / 2), from = (w / 2) * t0, len = e.l - from - (w / 2) * t1, start = along; along += e.l;
      beds.push({ rim: true, which, len, along: start, at: (k, n) => { const [a, b] = share(k, n, len, t0, t1), t = from + a + b / 2; return { x: e.ax + e.ux * t - (e.uy * S * w) / 2, y: e.ay + e.uy * t + (e.ux * S * w) / 2, a: Math.atan2(e.uy, e.ux), w: b, h: w, cutA: k ? 0 : S * t0, cutB: k < n - 1 ? 0 : -S * t1 }; } }); });
    const ys = P.map((p) => p[1]), lo = Math.min(...ys) + w + LOGO.gap, hi = Math.max(...ys) - w - LOGO.gap, rows = Math.round((hi - lo) / LOGO.row), h = (hi - lo) / rows; for (let r = 0; r < rows; r++) { const y = lo + r * h, x0 = -LOGO.wide / 2, ok = []; for (let i = 0; i <= 560; i++) { const x = x0 + (i / 560) * LOGO.wide; let good = true; for (let k = 0; k < 4 && good; k++) good = free(x, y + 0.002 + ((h - 0.004) * k) / 3, w + LOGO.gap); ok.push(good); }
      if (r % 4 === 3) yield;
      runs(ok, LOGO.wide, (a, b) => { if (b - a > 0.025) beds.push({ rim: false, which, len: b - a, row: r, at: (k, n) => ({ x: x0 + a + ((b - a) * (k + 0.5)) / n, y: y + h / 2, a: 0, w: (b - a) / n, h }) }); }); }
  }
  return beds;
}
/** Exactly n stones: first the length that comes closest, then one more in the beds with the longest stones. */
export function layout(n) { const work = stones(n); for (;;) { const { done, value } = work.next(); if (done) return value; } }
/** The same, a few rows at a time. */
export function* stones(n) {
  const B = yield* beds(), size = (b, m) => Math.max(1, Math.round((b.len / m) * (b.rim ? 0.85 : 1))); let a = 0.02, b = 0.6; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (B.reduce((s, q) => s + size(q, m), 0) > n) a = m; else b = m; }
  const N = B.map((q) => size(q, b)); let left = n - N.reduce((s, v) => s + v, 0); while (left-- > 0) { let i = 0; B.forEach((q, k) => { if (q.len / N[k] > B[i].len / N[i]) i = k; }); N[i]++; }
  return B.flatMap((q, i) => Array.from({ length: N[i] }, (_, k) => ({ ...q.at(k, N[i]), rim: q.rim, all: q.all, which: q.which, row: q.row ?? 0, along: q.rim ? q.along + (q.len * (k + 0.5)) / N[i] : 0 })));
}

// color, metal, light, roughness
const INK = { gold: [0.83, 0.48, 0.15, 1, 0, 0, 0, 0.2], white: [0.6, 0.555, 0.48, 0, 0, 0, 0, 0.22] };
const HOT = [1.25, 0.46, 0.09], DEEP = LOGO.deep;

/** The logo as a place for blocks to be: it turns slowly, breathes, and lights up along its edges and under a finger. */
export class Logo {
  constructor(n, stones = layout(n)) {
    this.n = n; this.stones = stones; this.p = new Float32Array(n * 3); this.s = new Float32Array(n * 3); this.q = new Float32Array(n * 4); this.paint = new Float32Array(n * 8); this.order = new Float32Array(n); this.cut = new Float32Array(n);
    this.of = new Int32Array(n); this.base = new Float32Array(n * 3); this.heat = new Float32Array(n); this.round = Math.max(...this.stones.map((s) => s.along)) || 1; this.turn = 0; this.finger = null; this.warm = 0; this.stones.forEach((_, i) => (this.of[i] = i)); this.deal();
  }
  /** Which block becomes which stone. */
  deal() { for (let i = 0; i < this.n; i++) { const s = this.stones[this.of[i]]; this.base.set([s.x, s.y, 0], i * 3); this.paint.set(s.rim ? INK.gold : INK.white, i * 8); const t = (v) => clamp(((v ?? 0) + 2.5) / 5) * 0.998; this.cut[i] = 2 + Math.round(t(s.cutA) * 200) + t(s.cutB); } this.step(0, 0); }
  /** From a point in the room to a point on the logo's own face. */
  local(x, z) { const c = Math.cos(this.turn), s = Math.sin(this.turn); return x * c - z * s; }
  step(dt, t, still = false) {
    this.turn = still ? 0 : 0.42 * Math.sin(t * 0.42); const c = Math.cos(this.turn), s = Math.sin(this.turn), hc = Math.cos(this.turn / 2), hs = Math.sin(this.turn / 2), F = this.finger; this.warm += ((F ? 1 : 0) - this.warm) * (1 - Math.exp(-6 * dt));
    if (F) this.last = F; const run = (t * 0.42) % 1, up = 1 - Math.exp(-12 * dt), down = 1 - Math.exp(-2.6 * dt);
    for (let i = 0; i < this.n; i++) {
      const S = this.stones[this.of[i]], a = i * 3, b = i * 4, k = i * 8; let near = 0; if (this.warm > 0.01) { const dx = S.x - this.last.x, dy = S.y - this.last.y; near = Math.exp(-(dx * dx + dy * dy) * 7) * this.warm; }
      let lit = 0; if (S.rim) { const d = (((S.along / this.lap(S.which) - run - S.which * 0.31) % 1) + 1) % 1; lit = Math.exp(-d * 9) + 0.6 * Math.exp(-(1 - d) * 60); } lit = Math.max(lit, near * (S.rim ? 1 : 0.55)); const was = this.heat[i], h = (this.heat[i] = was + (lit - was) * (lit > was ? up : down));
      const deep = (S.rim ? DEEP + 0.07 : DEEP + 0.022 * Math.sin(t * 1.3 + S.x * 1.9 - S.y * 1.5)) + near * (S.rim ? 0.05 : 0.16); this.s[a] = S.w - 0.003; this.s[a + 1] = S.h - 0.003; this.s[a + 2] = deep;
      this.p[a] = S.x * c; this.p[a + 1] = S.y; this.p[a + 2] = -S.x * s; const az = Math.sin(S.a / 2), aw = Math.cos(S.a / 2); this.q[b] = hs * az; this.q[b + 1] = hs * aw; this.q[b + 2] = hc * az; this.q[b + 3] = hc * aw; for (let j = 0; j < 3; j++) this.paint[k + 4 + j] = HOT[j] * h;
    }
  }
  lap(which) { return ((this.laps ??= [0, 1, 2].map((w) => Math.max(...this.stones.filter((s) => s.which === w && s.rim).map((s) => s.along)) + 0.05))[which]); }
}

/** The change itself, one number from robot (0) to logo (1). It can turn round at any moment. */
export class Melt {
  static SHRUNK = 0.27; static LAND = 0.75;
  /** rest: where every block's middle is on the standing robot, three numbers a block. rise: 0 at the feet, 1 at the head. sways: 1 for the arms, which are never quite still. */
  constructor(shift, logo, rest, rise, sways) {
    const n = shift.n; Object.assign(this, { shift, logo, n, rise, rest, sways }); this.u = 0; this.dir = 0; this.on = false; this.hurry = 1; this.wave = new Float32Array(n);
  }
  /** Finds the way of every block, a little at a time. */
  *prepare() {
    const { logo, n, rest, sways } = this;
    // a fair start, then swap any two whose paths would come close: in the end no pair can cross
    const flat = Float64Array.from(logo.stones.flatMap((s) => [s.x, s.y, 0])), fair = slices(n, rest, flat), E = new Float64Array(n * 2); yield; this.layer = fair.layer; this.swaps = yield* pairs(n, rest, flat, fair.of, true); logo.of.set(fair.of); fair.of.forEach((j, i) => { E[i * 2] = flat[j * 3]; E[i * 2 + 1] = flat[j * 3 + 1]; }); logo.deal(); yield;
    // how small each block has to be in the air, from its closest neighbor on the whole way
    this.small = yield* measure(n, Melt.LOOKS, (i, e, out) => this.swirl(rest[i * 3] + (E[i * 2] - rest[i * 3]) * e, rest[i * 3 + 1] + (E[i * 2 + 1] - rest[i * 3 + 1]) * e, rest[i * 3 + 2] * (1 - e) + this.deep(i, e), e, 0, out), (i) => sways[i]);
  }
  static LOOKS = 48;
  /** In the middle of the way the blocks spread out in depth. */
  deep(i, e) { const b = Math.sin(Math.PI * e); return this.layer[i] * 0.8 * b * b; }
  tiny(i, e) { const K = Melt.LOOKS, x = e * K, k = Math.min(Math.floor(x), K - 1), o = i * (K + 1) + k, a = this.small[o], b = this.small[o + 1]; return a + (b - a) * (x - k); }
  /** Turns, widens and twists the whole room at once. */
  swirl(x, y, z, e, extra, out) {
    const b = Math.sin(Math.PI * e), bb = b * b, a = TAU * e + 0.34 * bb * (y - 2.4) + extra * e, w = 1 + 0.7 * bb, c = Math.cos(a), s = Math.sin(a); out[0] = (x * c + z * s) * w; out[1] = y + 0.25 * bb; out[2] = (z * c - x * s) * w; out[3] = a;
  }
  /** on: to the logo, or back. from: the point that was touched, on the logo's face. */
  go(on, from = null) { this.dir = on ? 1 : -1; this.on = true; if (this.u === 1 || this.u === 0) { const [x, y] = from ?? [0, 1.7], S = this.logo.stones; let most = 0; for (let i = 0; i < this.n; i++) { const s = S[this.logo.of[i]]; most = Math.max(most, (this.wave[i] = Math.hypot(s.x - x, s.y - y))); } for (let i = 0; i < this.n; i++) this.wave[i] /= most; } }
  /** Straight to the logo or the robot, with no flight. */
  jump(on) { this.u = on ? 1 : 0; this.dir = 0; this.on = false; }
  step(dt, bones, seeds) {
    const F = this.shift, L = this.logo; this.u = clamp(this.u + (this.dir * dt) / (this.dir > 0 ? 3.4 : 2.9 / this.hurry)); if (this.u === 0 || this.u === 1) { this.on = false; this.dir = 0; return true; }
    const { P, Q, S, A, E, size } = F, u = this.u, e = smooth(Melt.SHRUNK, Melt.LAND, u), air = Math.sin(Math.PI * e), M = (this.M ??= [0, 0, 0, 0]);
    for (let i = 0; i < this.n; i++) {
      const a = i * 4, b = i * 3, c = i * 8, R = F.onBody(i, bones), sm = this.tiny(i, e);
      // small where it stands: the head first when it goes to rest, the feet first when it wakes
      const t0 = 0.12 * (1 - this.rise[i]), shrink = smooth(t0, t0 + 0.13, u), t1 = Melt.LAND + 0.13 * (1 - this.wave[i]), grow = smooth(t1, t1 + 0.12, u);
      this.swirl(R[0] + (L.base[b] - R[0]) * e, R[1] + (L.base[b + 1] - R[1]) * e, R[2] * (1 - e) + this.deep(i, e), e, L.turn, M); P[a] = M[0]; P[a + 1] = M[1]; P[a + 2] = M[2]; P[a + 3] = Math.max(0.001, smooth(t0 + 0.05, t0 + 0.14, u)); if (grow > 0) P[a + 3] = L.cut[i];
      for (let k = 0; k < 3; k++) { const own = Math.min(size[b + k], sm), stone = Math.min(L.s[b + k], sm), mid = own + (stone - own) * e; S[a + k] = u < 0.5 ? mid + (size[b + k] - mid) * (1 - shrink) : mid + (L.s[b + k] - mid) * grow; }
      // the short way round, with the swirl and a tumble on top while it is small
      const g = smooth(0.2, 0.8, e), sg = R[3] * L.q[a] + R[4] * L.q[a + 1] + R[5] * L.q[a + 2] + R[6] * L.q[a + 3] < 0 ? -1 : 1; let x = R[3] + (sg * L.q[a] - R[3]) * g, y = R[4] + (sg * L.q[a + 1] - R[4]) * g, z = R[5] + (sg * L.q[a + 2] - R[5]) * g, w = R[6] + (sg * L.q[a + 3] - R[6]) * g;
      const tw = air * 5 * (seeds[c + 1] - 0.5), sw = Math.cos(tw), ss = Math.sin(tw), ax = seeds[c + 5] * ss, ay = seeds[c + 6] * ss, az = seeds[c + 7] * ss, nx = w * ax + sw * x + y * az - z * ay, ny = w * ay + sw * y + z * ax - x * az, nz = w * az + sw * z + x * ay - y * ax, nw = w * sw - x * ax - y * ay - z * az, l = 1 / Math.hypot(nx, ny, nz, nw); Q[a] = nx * l; Q[a + 1] = ny * l; Q[a + 2] = nz * l; Q[a + 3] = nw * l;
      const hot = (0.35 + 0.65 * seeds[c]) * shrink * (1 - grow); S[a + 3] = hot * 0.75; const mix = grow; for (let k = 0; k < 4; k++) { A[a + k] = INK.gold[k] + (L.paint[c + k] - INK.gold[k]) * mix; E[a + k] = (k < 3 ? HOT[k] * 0.35 * hot : INK.gold[7]) + (L.paint[c + 4 + k] - (k < 3 ? HOT[k] * 0.35 * hot : INK.gold[7])) * mix; }
    }
    F.dirty = true; return false;
  }
}
