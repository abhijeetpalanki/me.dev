// Where every block is, and the armor's flights between the robot and the steps of the climb.
// A flight can turn round at any moment. All other changes, by gold points, are in points.js.
import { GOLD, HOT } from "./points.js";
export const ROBOT = 0, CREW_ = 1, HOUSE_ = 2, STAIRS = 3, HIDE = 4, LOGO_ = 5, AIR = -1;
export const SHAPES = { robot: ROBOT, crew: CREW_, house: HOUSE_, jobs: STAIRS, logo: LOGO_ };
const smooth = (a, b, v) => { const t = Math.min(Math.max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const SMALL = 0.075, LIFT = 0.13;

export class Shift {
  /**
   * blocks: count, home (place in the bone's space + bone), turn, size, order (when it wakes).
   * places: for the crew, the house (nothing of the robot is seen in either) and the stairs, p, s, paint (8 numbers a block) and order.
   */
  constructor({ count: n, home, turn, size, order, seeds, out: face, behind, over, reach, tight, shy }, places) {
    Object.assign(this, { n, home, turn, size, order, seeds, places, face, behind, over, reach, tight, shy }); this.behindList = behind ? [...behind.keys()].filter((i) => behind[i]) : []; const f = (k) => new Float32Array(n * k);
    // what the graphics chip reads: place + how far from being robot, turn, size + heat, color + metal, light + roughness
    this.P = f(4); this.Q = f(4); this.S = f(4); this.A = f(4); this.E = f(4);
    this.at = new Int8Array(n); this.to = new Int8Array(n); this.wait = f(1); this.age = f(1); this.time = f(1).fill(1); this.v = f(3);
    this.p0 = f(3); this.q0 = f(4); this.s0 = f(3); this.v0 = f(3); this.m0 = f(1); this.c0 = f(8); this.R = [0, 0, 0, 0, 0, 0, 1]; this.tidy = new Uint8Array(n); this.route = new Uint8Array(n); this.floor = 0; this.rush = 1; this.loose = new Uint8Array(n); this.way = new Float64Array(30); this.legs = new Float64Array(10); this.D = [0, 0, 0];
    this.lay = [null, places.crew, places.house, places.jobs, null, places.logo]; this.level = 0; this.goal = "robot"; this.moving = 0; this.flying = 0; this.dirty = true; for (let i = 0; i < n; i++) this.settle(i, ROBOT);
  }
  /** Where block i belongs in a shape. */
  placeOf(i, shape) { const k = SHAPES[shape]; if (k === STAIRS) { const g = this.places.jobs.group[i]; return g <= this.level ? ROBOT : k; } return k; }

  settle(i, place) {
    this.at[i] = this.to[i] = place; this.wait[i] = 0; this.v.fill(0, i * 3, i * 3 + 3); this.S[i * 4 + 3] = 0;
    if (place === ROBOT) this.P[i * 4 + 3] = 0; else this.follow(i, place);
  }
  /** Everything at once, with no flight. */
  jump(shape) { this.goal = shape; for (let i = 0; i < this.n; i++) this.settle(i, this.placeOf(i, shape)); this.moving = this.flying = 0; this.dirty = true; }

  /** Sits exactly where its place is now. */
  follow(i, place) {
    const L = this.lay[place], a = i * 4, b = i * 3, c = i * 8;
    this.P[a] = L.p[b]; this.P[a + 1] = L.p[b + 1]; this.P[a + 2] = L.p[b + 2]; this.P[a + 3] = L.cut ? L.cut[i] : 1; if (L.q) for (let k = 0; k < 4; k++) this.Q[a + k] = L.q[a + k]; else { this.Q[a] = this.Q[a + 1] = this.Q[a + 2] = 0; this.Q[a + 3] = 1; } this.S[a] = L.s[b]; this.S[a + 1] = L.s[b + 1]; this.S[a + 2] = L.s[b + 2]; this.S[a + 3] = 0;
    for (let k = 0; k < 4; k++) { this.A[a + k] = L.paint[c + k]; this.E[a + k] = L.paint[c + 4 + k]; }
  }
  /** Where block i sits on the robot this moment. */
  onBody(i, B) {
    const a = i * 4, o = this.home[a + 3] * 8, x = this.home[a], y = this.home[a + 1], z = this.home[a + 2], qx = B[o + 4], qy = B[o + 5], qz = B[o + 6], qw = B[o + 7], R = this.R;
    let cx = qy * z - qz * y + qw * x, cy = qz * x - qx * z + qw * y, cz = qx * y - qy * x + qw * z; R[0] = B[o] + x + 2 * (qy * cz - qz * cy); R[1] = B[o + 1] + y + 2 * (qz * cx - qx * cz); R[2] = B[o + 2] + z + 2 * (qx * cy - qy * cx);
    const tx = this.turn[a], ty = this.turn[a + 1], tz = this.turn[a + 2], tw = this.turn[a + 3];
    R[3] = qw * tx + tw * qx + qy * tz - qz * ty; R[4] = qw * ty + tw * qy + qz * tx - qx * tz; R[5] = qw * tz + tw * qz + qx * ty - qy * tx; R[6] = qw * tw - qx * tx - qy * ty - qz * tz; return R;
  }

  /** Where every block sits in this pose: place and turn, seven numbers each. */
  resting(pose) { const out = new Float64Array(this.n * 7); for (let i = 0; i < this.n; i++) out.set(this.onBody(i, pose), i * 7); return out; }

  go(shape) {
    if (shape === this.goal) return; this.goal = shape; this.send(1);
  }
  /** The badge moves out of the way while the plates behind it come or go. */
  /** Is armor on its way between the steps and the robot? */
  get dressing() { if (this.moving) for (let i = 0; i < this.to.length; i++) if (this.tidy[i] && this.at[i] !== this.to[i]) return true; return false; }
  get chestBusy() { if (!this.moving) return false; for (const i of this.behindList) if (this.at[i] !== this.to[i] && (this.tidy[i] || this.at[i] !== AIR)) return this.at[i] === AIR || this.at[i] === ROBOT || this.at[i] === STAIRS; return false; }
  /** On the stairs: wears the armor of every job up to this one, and leaves the rest where it lies. */
  wear(level) { if (level === this.level) return; this.level = level; if (this.goal === "jobs") this.send(0.55); }
  send(spread) {
    const shape = this.goal;
    for (let i = 0; i < this.n; i++) {
      const place = this.placeOf(i, shape); if (this.to[i] === place) continue; this.to[i] = place;
      if (this.at[i] === place) { this.wait[i] = 0; continue; } // it hadn't left yet, so it stays
      if (this.at[i] === AIR) { this.launch(i); continue; } // turned round in the air, with the speed it has
      if (this.at[i] === STAIRS) { this.wait[i] = (shape === "robot" ? (this.away ? 0.5 : 0.9) : 0.02) + (shape === "jobs" ? 0.55 : 0.35) * this.places.jobs.order[i] + (this.over?.[i] && place === ROBOT ? (this.away ? 0.4 : 0.6) : 0); continue; } // on its way down the robot jumps first, then its armor comes to it
      this.wait[i] = 0.02 + (place === STAIRS ? (this.behind?.[i] ? 0.35 : 0) + (this.over?.[i] ? 0 : 0.6) : 0) + spread * (place === ROBOT ? this.order[i] : this.lay[place].order[i]);
    }
    this.moving = 1; this.dirty = true;
  }

  /** Armor that lay where the robot jumped off, when the climb starts over before it was fetched: it flies to its new place. */
  stranded(i) { return this.to[i] === STAIRS && Math.abs(this.P[i * 4] - this.lay[STAIRS].p[i * 3]) > 2; }
  fetch(i) { const b = i * 3; this.at[i] = AIR; this.tidy[i] = 1; this.v[b] = this.v[b + 1] = this.v[b + 2] = 0; this.launch(i); this.moving = Math.max(1, this.moving); }

  launch(i) {
    const a = i * 4, b = i * 3, c = i * 8, air = this.at[i] === AIR; this.tidy[i] = 1;
    for (let k = 0; k < 3; k++) { this.p0[b + k] = this.P[a + k]; this.s0[b + k] = this.S[a + k]; this.v0[b + k] = air ? this.v[b + k] : 0; }
    for (let k = 0; k < 4; k++) { this.q0[a + k] = this.Q[a + k]; this.c0[c + k] = this.A[a + k]; this.c0[c + 4 + k] = this.E[a + k]; }
    this.m0[i] = this.P[a + 3]; const speed = Math.hypot(this.v0[b], this.v0[b + 1], this.v0[b + 2]); if (speed > 7) for (let k = 0; k < 3; k++) this.v0[b + k] *= 7 / speed;
    const T = this.aim(i), far = Math.hypot(T[0] - this.p0[b], T[1] - this.p0[b + 1], T[2] - this.p0[b + 2]); this.loose[i] = air ? 1 : 0; this.route[i] = 0; this.age[i] = 0; this.time[i] = 1.5 + Math.min(0.7, far * 0.09); this.at[i] = AIR;
  }
  /** The place block i is flying to, right now. */
  aim(i) {
    if (this.to[i] === ROBOT) return this.onBody(i, this.bones); const L = this.lay[this.to[i]], b = i * 3, R = this.R; R[0] = L.p[b]; R[1] = L.p[b + 1]; R[2] = L.p[b + 2]; R[3] = R[4] = R[5] = 0; R[6] = 1; return R;
  }

  /** Which way is out for block i, on the robot this moment. */
  outward(i, B) { const o = this.home[i * 4 + 3] * 8, b = i * 3, x = this.face[b], y = this.face[b + 1], z = this.face[b + 2], qx = B[o + 4], qy = B[o + 5], qz = B[o + 6], qw = B[o + 7], cx = qy * z - qz * y + qw * x, cy = qz * x - qx * z + qw * y, cz = qx * y - qy * x + qw * z, D = this.D; D[0] = x + 2 * (qy * cz - qz * cy); D[1] = y + 2 * (qz * cx - qx * cz); D[2] = z + 2 * (qx * cy - qy * cx); return D; }
  /**
   * Armor on its way between the stairs and the robot. It folds small, comes straight out, keeps to the free air in front
   * (or passes the robot's side at arm's length when it belongs on the back), and goes in along the plate's own outward line.
   */
  carry(i, t, dt) {
    if (this.to[i] !== ROBOT && !this.loose[i] && t < 0.2) { const R = this.onBody(i, this.bones); for (let k = 0; k < 3; k++) this.p0[i * 3 + k] = R[k]; for (let k = 0; k < 4; k++) this.q0[i * 4 + k] = R[3 + k]; } // while it lifts off it still moves with the body
    const { P, Q, S, A, E, way: W, legs: K } = this, a = i * 4, b = i * 3, c = i * 8, on = this.to[i] === ROBOT, T = this.aim(i), x1 = T[0], y1 = T[1], z1 = T[2], x0 = this.p0[b], y0 = this.p0[b + 1], z0 = this.p0[b + 2]; let n = 0; const put = (x, y, z) => { W[n * 3] = x; W[n * 3 + 1] = y; W[n * 3 + 2] = z; n++; };
    const body = (x, y, z, away) => { const N = this.outward(i, this.bones), k = (this.route[i] ||= 4 | (N[2] < -0.12 ? 1 : 0) | (x < 0 ? 2 : 0)), back = k & 1, s = k & 2 ? -1 : 1, near = this.tight?.[i], up = near ? 0.065 : LIFT, far = near ? 0.1 : this.reach?.[i] ? 0.36 : 0.19, dx = x + N[0] * far, dy = y + N[1] * far, dz = z + N[2] * far, high = this.floor + Math.min(Math.max(y - this.floor, 1.75), 4.4), list = [[x + N[0] * up, y + N[1] * up, z + N[2] * up], [dx, dy, dz]]; if (this.behind?.[i]) { const m = this.bones[8], e = m + (x < m ? -0.52 : 0.52); list.push([e, dy, dz], [e, dy, 1.55]); } else list.push([dx, dy, back ? -1.5 : 1.55]); if (back) list.push([s * 1.9, high, -1.4], [s * 1.9, high, 1.5]); if (away) for (const p of list) put(...p); else for (const p of list.reverse()) put(...p); };
    if (on) put(x0, y0, z0); if (on) { put(x0, y0, z0 < -0.3 && z0 < 0.9 && Math.abs(x0) < 1.7 ? -1.5 : Math.max(z0, 1.55)); body(x1, y1, z1, false); } else { if (this.loose[i]) { put(x0, y0, z0); put(x0, y0, z0 < -0.3 && Math.abs(x0) < 1.7 ? -1.5 : 1.55); if (z0 < -0.3) put((x0 < 0 ? -1 : 1) * 1.9, y0, -1.4), put((x0 < 0 ? -1 : 1) * 1.9, y0, 1.5); } else body(x0, y0, z0, true); put(x1, y1, 1.55); put(x1, y1, z1); }
    let L = 0; for (let k = 1; k < n; k++) L += K[k] = Math.hypot(W[k * 3] - W[k * 3 - 3], W[k * 3 + 1] - W[k * 3 - 2], W[k * 3 + 2] - W[k * 3 - 1]);
    if (on && !this.loose[i] && z0 < 1.2) for (let k = 0; k < 2; k++) W[k * 3 + 1] += SMALL * 0.55 * smooth(0, 0.1, t); // off the step first
    const e = smooth(this.loose[i] ? 0 : on ? 0.1 : 0.2, on ? 0.78 : 0.86, t) * L, lift = on ? 1 - smooth(0.93, 1, t) : this.loose[i] ? 1 : (this.tight?.[i] || this.shy?.[i]) ? smooth(0.07, 0.17, t) : smooth(0, 0.07, t); let x = 0, y = 0, z = 0; for (let m = -1; m < 2; m++) { let d = Math.min(Math.max(e + m * Math.min(0.12, e, L - e), 0), L), k = 1; while (k < n - 1 && d > K[k]) d -= K[k++]; const f = K[k] > 1e-6 ? Math.min(d / K[k], 1) : 1, w = k * 3; x += W[w - 3] + (W[w] - W[w - 3]) * f; y += W[w - 2] + (W[w + 1] - W[w - 2]) * f; z += W[w - 1] + (W[w + 2] - W[w - 1]) * f; }
    x /= 3; y /= 3; z /= 3; if (lift < 1) { const w = on ? n * 3 - 3 : 0, X = on ? x1 : x0, Y = on ? y1 : y0, Z = on ? z1 : z0; x = X + (W[w] - X) * lift; y = Y + (W[w + 1] - Y) * lift; z = Z + (W[w + 2] - Z) * lift; } const inv = 1 / Math.max(dt, 1e-3); this.v[b] = (x - P[a]) * inv; this.v[b + 1] = (y - P[a + 1]) * inv; this.v[b + 2] = (z - P[a + 2]) * inv; P[a] = x; P[a + 1] = y; P[a + 2] = z; const m1 = on ? 0 : 1; P[a + 3] = Math.max(0.001, this.m0[i] + (m1 - this.m0[i]) * (on ? smooth(0.8, 0.93, t) : smooth(0.05, 0.2, t)));
    const q = this.q0, s = q[a] * T[3] + q[a + 1] * T[4] + q[a + 2] * T[5] + q[a + 3] * T[6] < 0 ? -1 : 1, k = smooth(0.2, 0.76, t); let len = 0; for (let j = 0; j < 4; j++) { const v = q[a + j] + (s * T[3 + j] - q[a + j]) * k; Q[a + j] = v; len += v * v; } len = 1 / Math.sqrt(len); for (let j = 0; j < 4; j++) Q[a + j] *= len;
    const G = this.lay[this.to[i]], shut = 1 - (on ? smooth(0, 0.11, t) : (this.tight?.[i] || this.shy?.[i]) ? smooth(0, 0.1, t) : smooth(0.07, 0.2, t)), grow = on ? smooth(0.78, 0.93, t) : smooth(0.86, 1, t); for (let j = 0; j < 3; j++) { const goal = G ? G.s[b + j] : this.size[b + j], was = this.s0[b + j], small = Math.min(SMALL, Math.max(goal, 0.03)); S[a + j] = grow > 0 ? small + (goal - small) * grow : small + (was - small) * shut; }
    // a gold point on the way, like in every other change
    const gold = this.loose[i] ? 1 : smooth(0.05, 0.2, t), own = G ? grow : 0, hot = (0.35 + 0.65 * Math.min(1, Math.abs(this.seeds[c]))) * gold * (1 - grow), C = this.c0; S[a + 3] = hot * 0.75;
    for (let j = 0; j < 4; j++) { const g0 = this.m0[i] < 0.4 ? GOLD[j] : C[c + j] + (GOLD[j] - C[c + j]) * gold, e1 = j < 3 ? HOT[j] * 0.35 * hot : GOLD[7], g1 = this.m0[i] < 0.4 ? e1 : C[c + 4 + j] + (e1 - C[c + 4 + j]) * gold; A[a + j] = g0 + ((G ? G.paint[c + j] : 0) - g0) * own; E[a + j] = g1 + ((G ? G.paint[c + 4 + j] : 0) - g1) * own; }
  }

  /** bones: the robot's pose now. Returns true while anything changes. */
  step(dt, bones) {
    this.bones = bones; if (!this.moving) return false; let moving = 0, flying = 0; const { P, Q, S, A, E } = this;
    for (let i = 0; i < this.n; i++) {
      const at = this.at[i], to = this.to[i], a = i * 4, b = i * 3, c = i * 8; if (to === HIDE) { if (at !== HIDE) { moving++; this.vanish(i, dt); } continue; }
      if (at !== AIR) {
        if (at === to) continue; moving++; if ((this.wait[i] -= dt) > 0) continue;
        if (at === ROBOT) { const R = this.onBody(i, bones); P[a] = R[0]; P[a + 1] = R[1]; P[a + 2] = R[2]; P[a + 3] = 0.001; Q[a] = R[3]; Q[a + 1] = R[4]; Q[a + 2] = R[5]; Q[a + 3] = R[6]; S[a] = this.size[b]; S[a + 1] = this.size[b + 1]; S[a + 2] = this.size[b + 2]; const L = this.lay[to]; for (let k = 0; k < 4; k++) { A[a + k] = L.paint[c + k]; E[a + k] = L.paint[c + 4 + k]; } }
        this.launch(i); flying++; continue;
      }
      moving++; flying++; const t = Math.min(1, (this.age[i] += this.tidy[i] ? dt * this.rush : dt) / this.time[i]);
      if (t >= 1) { this.settle(i, to); continue; }
      this.carry(i, t, dt);
    }
    this.moving = moving; this.flying = flying; this.dirty = true; return true;
  }
}
