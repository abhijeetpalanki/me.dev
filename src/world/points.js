// Gold points: how one shape becomes another. Every block shrinks to a point where it is, all points fly at once, and grow in their new place.
// Two never cross on the way. Blocks and places are paired so that straight paths keep apart, and every turn moves the whole room at once.
import { AIR } from "./shift.js";
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const GOLD = [0.83, 0.48, 0.15, 1, 0, 0, 0, 0.2], HOT = [1.25, 0.46, 0.09];

/**
 * Pairs starts with ends, both three numbers each. of: which end each start has now. It swaps any two whose paths come close,
 * until for every pair the way between the starts and the way between the ends point to the same side: then no two can meet.
 */
export function pair(...a) { const work = pairs(...a); for (let r = work.next(); ; r = work.next()) if (r.done) return r.value; }
/** The same, one round at a time, so a page can spread it over many frames. */
export function* pairs(n, A, B, of, flat = false) {
  const E = new Float64Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) E[i * 3 + k] = B[of[i] * 3 + k]; let swaps = 0;
  for (let round = 0, any = true; any && round < 200; round++) {
    any = false;
    for (let i = 0; i < n; i++) { const a = i * 3; for (let j = i + 1; j < n; j++) { const b = j * 3; if ((A[a] - A[b]) * (E[a] - E[b]) + (A[a + 1] - A[b + 1]) * (E[a + 1] - E[b + 1]) + (flat ? 0 : (A[a + 2] - A[b + 2]) * (E[a + 2] - E[b + 2])) < -1e-9) { for (let k = 0; k < 3; k++) { const v = E[a + k]; E[a + k] = E[b + k]; E[b + k] = v; } const v = of[i]; of[i] = of[j]; of[j] = v; any = true; swaps++; } } if (i % 200 === 199) yield; }
  }
  return swaps;
}
/** A fair start for pair: both shapes in thin upright slices, each slice from bottom to top. */
export function slices(n, A, B, cols = 26) {
  const cut = (P) => { const ids = Array.from({ length: n }, (_, i) => i).sort((a, b) => P[a * 3] - P[b * 3]), out = []; for (let c = 0; c < cols; c++) out.push(...ids.slice(Math.round((c * n) / cols), Math.round(((c + 1) * n) / cols)).sort((a, b) => P[a * 3 + 1] - P[b * 3 + 1])); return out; };
  const a = cut(A), b = cut(B), of = new Int32Array(n), layer = new Float32Array(n); a.forEach((i, k) => { of[i] = b[k]; layer[i] = ((k * 3) % 5) / 2 - 1; }); return { of, layer };
}
/** How far each point's closest neighbor is, squared, up to a limit. */
export function closest(n, P, limit, gap) {
  const id = Array.from({ length: n }, (_, i) => i).sort((a, b) => P[a * 3 + 1] - P[b * 3 + 1]), m = limit * limit; gap.fill(m);
  for (let s = 0; s < n; s++) { const i = id[s], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (let t = s + 1; t < n; t++) { const j = id[t], dy = P[j * 3 + 1] - y; if (dy > limit) break; const dx = P[j * 3] - x, dz = P[j * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < gap[i]) gap[i] = d; if (d < gap[j]) gap[j] = d; } }
}
/** How small each block has to be at every moment of the way. at(i, e, out) says where it is; loose blocks, like the arms, get more room. */
export function sizes(...a) { const work = measure(...a); for (let r = work.next(); ; r = work.next()) if (r.done) return r.value; }
export function* measure(n, looks, at, loose) {
  const P = new Float64Array(n * 3), M = [0, 0, 0, 0], gap = new Float64Array(n), raw = new Float32Array(n * (looks + 1)), small = new Float32Array(n * (looks + 1));
  for (let k = 0; k <= looks; k++) { for (let i = 0; i < n; i++) { at(i, k / looks, M); P[i * 3] = M[0]; P[i * 3 + 1] = M[1]; P[i * 3 + 2] = M[2]; } closest(n, P, 0.46, gap); for (let i = 0; i < n; i++) raw[i * (looks + 1) + k] = clamp(Math.sqrt(gap[i]) * (loose(i) ? 0.21 : 0.42) - 0.003, 0.005, 0.09); yield; }
  for (let i = 0; i < n; i++) { const o = i * (looks + 1); for (let k = 0; k <= looks; k++) small[o + k] = Math.min(raw[o + Math.max(k - 1, 0)], raw[o + k], raw[o + Math.min(k + 1, looks)]); } return small; // careful between two looks
}

/** The way through the room: round the middle, once. It moves everything at once, so it can't push one point through another. */
const whirl = (p, q, e, layer, out) => { const b = Math.sin(Math.PI * e), bb = b * b, x = p[0] + (q[0] - p[0]) * e, y = p[1] + (q[1] - p[1]) * e, z = p[2] + (q[2] - p[2]) * e + layer * 0.7 * bb, a = TAU * e + 0.3 * bb * (y - 2.6), w = 1 - 0.1 * bb, c = Math.cos(a), s = Math.sin(a); out[0] = (x * c + z * s) * w; out[1] = y + 0.15 * bb; out[2] = (z * c - x * s) * w; };

/**
 * One set of blocks becomes another, like one robot and six, as one number from 0 to 1 that can turn round at any moment. The blocks shrink
 * to points where they stand, the largest let go of more points when the other set has more blocks, and every point grows into a block there.
 * a set: name, n, its arrays (P, Q, S and LA or A, LE or E), rest (place and turn of every block at rest, 7 numbers), first (who shrinks first),
 * long (the longest side of each), loose (blocks that never stand quite still), live(i, R, s): where block i is this moment and its size.
 */
export class Split {
  static SHRUNK = 0.27; static LAND = 0.75; static LOOKS = 60; static NEW = [0.262, 0.4];
  constructor(shift, few, many, { time = 2.9, cols = 30 } = {}) {
    this.cols = cols;
    Object.assign(this, { shift, few, many, ends: [few.name, many.name], time, u: 0, dir: 0, hurry: 1, done: false }); for (const [k, X] of [["a", few], ["b", many]]) this["ink" + k] = [X.set.LA ?? X.set.A, X.set.LE ?? X.set.E]; this.p = [0, 0, 0]; this.r = [0, 0, 0]; this.M = [0, 0, 0]; this.R = [0, 0, 0, 0, 0, 0, 1]; this.s = [0, 0, 0]; this.R1 = [0, 0, 0, 0, 0, 0, 1]; this.s1 = [0, 0, 0]; this.work = this.prepare();
  }
  /** Who becomes what, and how small the points have to be. A little at a time. */
  *prepare() {
    const { few, many } = this, n = few.n, m = many.n, long = few.long, parts = new Uint8Array(n).fill(1), host = new Int32Array(m), side = new Float32Array(m); for (let i = 0; i < n; i++) host[i] = i;
    for (let k = 0; k < m - n; k++) { let best = 0, w = -1; for (let i = 0; i < n; i++) { const v = long[i] / (parts[i] + 1); if (parts[i] < 3 && v > w) { w = v; best = i; } } host[n + k] = best; side[n + k] = parts[best] === 1 ? 0.34 : -0.34; parts[best]++; if (k % 100 === 99) yield; }
    const A = new Float64Array(m * 3), R = [0, 0, 0], s = this.s; this.host = host; this.side = side; this.axis = new Uint8Array(n); for (let i = 0; i < n; i++) { few.live(i, this.R, s); this.axis[i] = s[0] >= s[1] && s[0] >= s[2] ? 0 : s[1] >= s[2] ? 1 : 2; } for (let j = 0; j < m; j++) { few.live(host[j], this.R, s); this.start(j, few.rest.subarray(host[j] * 7, host[j] * 7 + 7), s, R); A.set(R, j * 3); } this.A = A;
    const B = new Float64Array(m * 3); for (let j = 0; j < m; j++) for (let k = 0; k < 3; k++) B[j * 3 + k] = many.rest[j * 7 + k]; const fair = slices(m, A, B, this.cols); yield; yield* pairs(m, A, B, fair.of); this.of = fair.of; this.layer = fair.layer; // point j becomes block of[j] of the larger set
    const to = (this.to = new Float64Array(m * 3)); fair.of.forEach((b, j) => to.set(B.subarray(b * 3, b * 3 + 3), j * 3)); let top = 0; for (let j = 0; j < m; j++) top = Math.max(top, to[j * 3 + 1]); this.last = Float32Array.from({ length: m }, (_, j) => to[j * 3 + 1] / top); const { p: a, r: b } = this;
    this.small = yield* measure(m, Split.LOOKS, (j, e, out) => { for (let k = 0; k < 3; k++) { a[k] = A[j * 3 + k]; b[k] = to[j * 3 + k]; } whirl(a, b, e, this.layer[j], out); }, (j) => few.loose(host[j]) || many.loose(fair.of[j])); this.done = true;
  }
  /** Works on the preparation for a few milliseconds, or until it is finished. */
  ready(ms = Infinity) { const end = performance.now() + ms; while (!this.done && performance.now() < end) this.work.next(); return this.done; }
  /** Where point j starts: in the middle of a block, or along its longest side. */
  start(j, R, s, out) { const h = this.host[j], d = this.side[j]; out[0] = R[0]; out[1] = R[1]; out[2] = R[2]; if (d) { const k = this.axis[h], x = k === 0 ? s[0] * d : 0, y = k === 1 ? s[1] * d : 0, z = k === 2 ? s[2] * d : 0, qx = R[3], qy = R[4], qz = R[5], qw = R[6], cx = qy * z - qz * y + qw * x, cy = qz * x - qx * z + qw * y, cz = qx * y - qy * x + qw * z; out[0] += x + 2 * (qy * cz - qz * cy); out[1] += y + 2 * (qz * cx - qx * cz); out[2] += z + 2 * (qx * cy - qy * cx); } return out; }
  tiny(m, e) { const K = Split.LOOKS, x = e * K, k = Math.min(Math.floor(x), K - 1), o = m * (K + 1) + k; return this.small[o] + (this.small[o + 1] - this.small[o]) * (x - k); }
  begin(shape) { this.ready(); this.u = shape === this.ends[0] ? 0 : 1; this.toward(this.ends[this.u ? 0 : 1]); const F = this.shift; for (let i = 0; i < F.n; i++) { F.at[i] = AIR; F.tidy[i] = 0; } F.moving = F.n; }
  toward(shape) { const dir = shape === this.ends[1] ? 1 : -1; if (dir === this.dir) return; this.dir = dir; const F = this.shift; F.goal = shape; for (let i = 0; i < F.n; i++) F.to[i] = F.placeOf(i, shape); }
  /** Whose blocks are drawn right now? */
  shows(name) { return this.ends[this.u < Split.SHRUNK ? 0 : 1] === name; }
  /** Gold, or part of the way back to a block's own paint: k is 1 for gold. Painted blocks keep their curve and say so. */
  gild(X, [A, E], i, k, hot) { const C = X.set, a = i * 4, inked = C.own && !C.own[i]; C.P[a + 3] = Math.max(0.001, k) + (inked ? 2 : 0); C.S[a + 3] = hot * 0.75; const g = inked ? k : 1; for (let j = 0; j < 4; j++) { A[a + j] = GOLD[j] * g + (g < 1 ? C.A[a + j] * (1 - g) : 0); E[a + j] = (j < 3 ? HOT[j] * 0.35 * hot : GOLD[7]) * g + (g < 1 ? C.E[a + j] * (1 - g) : 0); } }
  /** Returns the shape it has become, or null while it is on its way. */
  step(dt, bones, seeds) {
    const F = this.shift, { few, many, R, s, R1, s1, p, r, M } = this, L = F.n * 8; F.bones = bones; this.u = clamp(this.u + (this.dir * dt * this.hurry) / this.time); F.dirty = few.set.dirty = many.set.dirty = true; if (this.u === 0 || this.u === 1) { this.dir = 0; return this.ends[this.u]; } const u = this.u;
    if (u < Split.SHRUNK) { // the first set, shrinking where it stands
      const { P, Q, S } = few.set; for (let i = 0; i < few.n; i++) { few.live(i, R, s); const a = i * 4, sm = this.tiny(i, 0), t0 = 0.12 * few.first[i], k = smooth(t0, t0 + 0.14, u); for (let j = 0; j < 3; j++) { P[a + j] = R[j]; const v = Math.min(s[j], sm); S[a + j] = v + (s[j] - v) * (1 - k); } for (let j = 0; j < 4; j++) Q[a + j] = R[3 + j]; this.gild(few, this.inka, i, smooth(t0 + 0.05, t0 + 0.14, u), (0.35 + 0.65 * seeds[(i * 8) % L]) * k); }
      return null;
    }
    const { P, Q, S } = many.set, e = smooth(Split.SHRUNK, Split.LAND, u), air = Math.sin(Math.PI * e), leave = smooth(0, 0.3, e), near = 1 - smooth(0.7, 1, e), born = smooth(...Split.NEW, u), g = smooth(0.2, 0.8, e);
    for (let j = 0; j < many.n; j++) {
      const h = this.host[j], i = this.of[j], a = i * 4, c = (h * 8) % L, extra = this.side[j] !== 0, sm = this.tiny(j, e) * (extra ? born : 1); few.live(h, R, s); this.start(j, R, s, p); many.live(i, R1, s1);
      for (let k = 0; k < 3; k++) { p[k] += (this.A[j * 3 + k] - p[k]) * leave; r[k] = R1[k] + (this.to[j * 3 + k] - R1[k]) * near; } whirl(p, r, e, this.layer[j], M); const t1 = Split.LAND + 0.12 * this.last[j], grow = smooth(t1, t1 + 0.125, u);
      for (let k = 0; k < 3; k++) { P[a + k] = M[k]; const v0 = Math.min(s[k], sm), mid = v0 + (Math.min(s1[k], sm) - v0) * e; S[a + k] = mid + (s1[k] - mid) * grow; }
      const sg = R[3] * R1[3] + R[4] * R1[4] + R[5] * R1[5] + R[6] * R1[6] < 0 ? -1 : 1, x = R[3] + (sg * R1[3] - R[3]) * g, y = R[4] + (sg * R1[4] - R[4]) * g, z = R[5] + (sg * R1[5] - R[5]) * g, w = R[6] + (sg * R1[6] - R[6]) * g;
      const tw = air * 5 * (seeds[c + 1] - 0.5), sw = Math.cos(tw), ss = Math.sin(tw), ax = seeds[c + 5] * ss, ay = seeds[c + 6] * ss, az = seeds[c + 7] * ss, nx = w * ax + sw * x + y * az - z * ay, ny = w * ay + sw * y + z * ax - x * az, nz = w * az + sw * z + x * ay - y * ax, nw = w * sw - x * ax - y * ay - z * az, l = 1 / Math.hypot(nx, ny, nz, nw); Q[a] = nx * l; Q[a + 1] = ny * l; Q[a + 2] = nz * l; Q[a + 3] = nw * l;
      this.gild(many, this.inkb, i, 1 - smooth(t1, t1 + 0.09, u), (0.35 + 0.65 * seeds[c]) * (1 - grow));
    }
    return null;
  }
}
