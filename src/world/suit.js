// What the climb adds to the robot: one bigger piece of armor for each job, and a cape for the last one.
import { COLOR, CUT } from "./robot.js";
import { AIR, HIDE, ROBOT, Shift, STAIRS } from "./shift.js";

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** The armor, cut from curved shapes around the bones. job says which step it is earned on. */
export function dress({ plate, tube, ball, both, out }) {
  const W = COLOR.green, G = COLOR.brass;
  const row = (bone, S, us, v0, v1, o) => { for (let i = 0; i < us.length - 1; i++) plate(bone, S, us[i], us[i + 1], v0, v1, { t: 0.045, ...(typeof o === "function" ? o(i) : o) }); };
  const job = (n, make) => { const from = out.length; make(); for (let i = from; i < out.length; i++) out[i].job = n; };
  // 1. shin guards, with a gold knee
  job(1, () => both((k) => {
    const g = tube(-0.2, -1.03, [[0.2, 0.245, 0.2], [0.21, 0.225, 0.23], [0.196, 0.2, 0.22], [0.172, 0.176, 0.19], [0.176, 0.182, 0.19]], 2.4), u = [-0.24, -0.075, 0.075, 0.24];
    row("shin" + k, g, u, 0.065, 0.5, (i) => ({ color: W, cut: i === 1 ? CUT.inlay : CUT.screws, lift: i === 1 ? 0.022 : 0 })); row("shin" + k, g, u, 0.5, 0.93, (i) => ({ color: W, cut: i === 1 ? CUT.inlay : CUT.line, lift: i === 1 ? 0.022 : 0 }));
    row("shin" + k, g, u, 0, 0.06, { color: G, lift: 0.024, gap: 0.004 }); row("shin" + k, g, u, 0.94, 1, { color: G, lift: 0.014, gap: 0.004 });
    const kn = tube(0.13, -0.19, [[0.12, 0.215, 0.1], [0.165, 0.25, 0.1], [0.19, 0.26, 0.1]], 2); row("shin" + k, kn, [-0.15, 0, 0.15], 0.02, 0.96, { color: G, lift: 0.01, gap: 0.008 });
  }));
  // 2. hip plates, that swing clear of the thighs
  job(2, () => both((k, s) => {
    const t = tube(0.02, -0.5, [[0.13, 0.26, 0.26], [0.2, 0.34, 0.31], [0.262, 0.385, 0.34]], 2.5), shift = (u, v) => { const p = t(u, v); p.x += s * 0.02; return p; }, us = [-0.045, 0.1, 0.25, 0.4].map((v) => v * s);
    row("hip" + k, shift, us, 0, 0.42, () => ({ color: W, cut: CUT.screws, lift: 0.03 })); row("hip" + k, shift, us, 0.46, 0.9, (i) => ({ color: W, cut: i ? CUT.line : CUT.circuit })); row("hip" + k, shift, us, 0.91, 1, { color: G, lift: 0.012, gap: 0.005 }); row("hip" + k, shift, us, 0.4, 0.455, { color: G, lift: 0.04, gap: 0.005 });
  }));
  // 3. a collar
  job(3, () => { const c = tube(1.215, 1.03, [[0.35, 0.31, 0.33], [0.29, 0.26, 0.28], [0.262, 0.245, 0.255]], 2.2), n = 10; for (let i = 0; i < n; i++) { const a = 0.17 + (i / n) * 0.66, b = 0.17 + ((i + 1) / n) * 0.66; plate("chest", c, a, b, 0.15, 1, { color: W, cut: i % 3 ? CUT.line : CUT.inlay, t: 0.04 }); plate("chest", c, a, b, 0, 0.14, { color: G, t: 0.05, lift: 0.012, gap: 0.004 }); } });
  // 4. forearm guards, wide at the elbow
  job(4, () => both((k, s) => {
    const f = tube(-0.235, -0.79, [[0.208, 0.216, 0.212], [0.196, 0.206, 0.2], [0.17, 0.178, 0.172], [0.142, 0.148, 0.144], [0.128, 0.132, 0.128]]), a = [-0.02, 0.16, 0.34, 0.52].map((v) => v * s);
    row("fore" + k, f, a, 0.08, 0.5, (i) => ({ color: W, cut: i === 1 ? CUT.circuit : CUT.screws, lift: i === 1 ? 0.018 : 0 })); row("fore" + k, f, a, 0.5, 0.92, (i) => ({ color: W, cut: i === 1 ? CUT.inlay : CUT.line, lift: i === 1 ? 0.018 : 0 })); row("fore" + k, f, a, 0, 0.075, { color: G, lift: 0.016, gap: 0.004 }); row("fore" + k, f, a, 0.93, 1, { color: G, lift: 0.012, gap: 0.004 });
  }));
  // 5. shoulders in three layers
  job(5, () => both((k, s) => {
    const layer = (r, v0, v1, n, rim, o) => { const S = ball([s * 0.09, -0.02, 0], [r, r * 1.02, r * 1.05], [s * 0.9, 0.44, 0]); for (let i = 0; i < n; i++) { const p = S((i + 0.5) / n, (v0 + v1) / 2); if (p.x * s < 0.035) continue; plate("arm" + k, S, i / n, (i + 1) / n, v0, v1 - rim, { t: 0.045, color: W, ...o(i) }); plate("arm" + k, S, i / n, (i + 1) / n, v1 - rim, v1, { t: 0.05, lift: 0.014, color: G, gap: 0.004 }); } };
    layer(0.42, 0.38, 0.6, 11, 0.035, () => ({ cut: CUT.line })); layer(0.385, 0.2, 0.4, 9, 0.032, (i) => ({ cut: i % 2 ? CUT.screws : CUT.circuit })); layer(0.355, 0.03, 0.22, 6, 0.032, () => ({ cut: CUT.none }));
  }));
}

/** The cape: black tiles with a gold hem, hung under the collar. It isn't on a bone. Every tile is placed anew each frame on a moving sheet. */
export class Cape {
  constructor(light) {
    const cols = light ? 11 : 17, rows = light ? 6 : 8, U = (i) => -1 + (2 * i) / cols; this.tiles = [];
    for (let i = 0; i < cols; i++) { const rim = i === 0 || i === cols - 1, cuts = [0]; for (let r = 1; r <= rows; r++) { const v = ((r - (i % 2 ? 0.5 : 0)) / rows) * 0.95; if (v > 0.03 && v < 0.93) cuts.push(v); } cuts.push(0.95);
      for (let j = 0; j < cuts.length - 1; j++) this.tiles.push({ u0: U(i), u1: U(i + 1), v0: cuts[j], v1: cuts[j + 1], t: 0.04, gap: 0.009, color: rim ? COLOR.brass : COLOR.dark, cut: rim ? 0 : (i * 7 + j * 5) % 3 === 0 ? CUT.inlay : CUT.line });
      this.tiles.push({ u0: U(i), u1: U(i + 1), v0: 0.953, v1: 1, t: 0.05, gap: 0.005, color: COLOR.brass, cut: 0 }); }
    this.n = this.tiles.length; this.rows = Array.from({ length: 9 }, () => ({ x: 0, y: 0, z: 0, a: 0, vx: 0, vy: 0, vz: 0, va: 0 })); this.out = 0; this.fall = 0; this.goal = 0; this.live = false; this.wind = 0; this.K = new Float64Array(15);
    this.P = new Float32Array(this.n * 4); this.Q = new Float32Array(this.n * 4); this.S = new Float32Array(this.n * 4); this.C = new Float32Array(this.n * 4); this.D = new Float32Array(this.n * 4);
  }
  /** Put away at once. */
  reset() { this.out = this.fall = this.goal = 0; this.live = false; this.S.fill(0); }
  get busy() { return this.goal ? this.out < 1 : this.out > 0; }

  /** Where the sheet is: u across, v down from the collar. Writes to K at o. */
  at(u, v, o) {
    const { K, rows, time: t, fall } = this, wide = 0.31 + 0.52 * smooth(-0.05, 0.3, v) + 0.5 * smooth(0.2, 1, v), w = u * wide, F = 12.566, k = smooth(0.1, 0.85, v), wave = Math.sin(t * 1.7 - v * 4.2 + u * 1.9), wave2 = Math.sin(t * 2.9 - v * 7 - u * 3.1);
    const fold = (0.008 + 0.105 * k) * Math.cos(u * F + 0.3 * Math.sin(v * 3 + t * 0.5) + 0.35 * k * Math.sin(t * 0.9 + u * 2)), air = k * (0.075 * wave + 0.03 * wave2) - fall * 0.42 * k;
    let x = w + 0.05 * v * v * Math.sin(t * 0.8), y = -3.66 * v + 0.05 * smooth(0.7, 1, v) * Math.cos(u * F) + fall * 0.35 * v * v, z = -0.17 * smooth(0.2, 0.55, Math.abs(w)) * (1 - smooth(0.1, 0.5, v)) - 0.4 * smooth(0, 0.75, v) - 0.08 * v + fold + Math.min(air, 0.1);
    const r = v * 8, i = Math.min(Math.floor(r), 7), f = r - i, A = rows[i], B = rows[i + 1], a = A.a + (B.a - A.a) * f, c = Math.cos(a), s = Math.sin(a);
    // the first rows are pinned to the chest, the rest hangs straight down
    const pin = 1 - smooth(0, 0.22, v), M = this.pin; let px = 0, py = 0, pz = 0; if (pin > 0) { px = M[0] * x + M[1] * y + M[2] * z; py = M[3] * x + M[4] * y + M[5] * z; pz = M[6] * x + M[7] * y + M[8] * z; }
    K[o] = A.x + (B.x - A.x) * f + (c * x + s * z) * (1 - pin) + px * pin; K[o + 1] = A.y + (B.y - A.y) * f + y * (1 - pin) + py * pin; K[o + 2] = A.z + (B.z - A.z) * f + (-s * x + c * z) * (1 - pin) + pz * pin;
  }

  /** hook: the middle of the collar's back. q: how the chest is turned. */
  step(dt, time, hook, q) {
    this.time = time; const down = this.goal ? 0.95 : this.quick ? 0.32 : 0.6; this.out = clamp(this.out + (this.goal ? dt : -dt) / down); if (this.out === 0) { if (this.live) { this.live = false; this.S.fill(0); return true; } return false; }
    const { x, y, z, w } = q, yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)); this.pin = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
    const fresh = !this.live; this.live = true; this.rows.forEach((r, i) => { // each row follows the shoulders a little later than the one above it
      if (fresh || i === 0) { r.x = hook.x; r.y = hook.y; r.z = hook.z; r.a = yaw; r.vx = r.vy = r.vz = r.va = 0; return; } const k = 260 / (1 + i * 1.6), d = 2 * Math.sqrt(k) * 0.62, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, turn = Math.atan2(Math.sin(yaw - r.a), Math.cos(yaw - r.a)) + r.a;
      for (let m = 0; m < n; m++) { r.vx += ((hook.x - r.x) * k - r.vx * d) * h; r.vy += ((hook.y - r.y) * k * 4 - r.vy * d * 2) * h; r.vz += ((hook.z - r.z) * k - r.vz * d) * h; r.va += ((turn - r.a) * k - r.va * d) * h; r.x += r.vx * h; r.y += r.vy * h; r.z += r.vz * h; r.a += r.va * h; }
      r.x = clamp(r.x, hook.x - 0.3, hook.x + 0.3); r.z = clamp(r.z, hook.z - 0.35, hook.z + 0.06); });
    // it drops out of the collar like a banner: the hem first, the rest behind it
    const o = this.out, e = this.goal ? 1 - Math.pow(1 - o, 2.6) * Math.cos(o * 4.2) : smooth(0, 1, o), L = clamp(e, 0, 1.0), roll = 1 - L; this.fall = this.goal ? Math.sin(Math.PI * clamp(o * 1.02)) * (1 - o * 0.35) : 0.25 * Math.sin(Math.PI * o);
    const { K, P, Q, S, C, D } = this;
    this.tiles.forEach((b, i) => {
      const a = i * 4, v0 = Math.max(b.v0 - roll, 0), v1 = b.v1 - roll; if (v1 - v0 < 0.004) { S[a] = S[a + 1] = S[a + 2] = 0; P[a + 3] = 0.001; return; }
      this.at(b.u0, v0, 0); this.at(b.u1, v0, 3); this.at(b.u0, v1, 6); this.at(b.u1, v1, 9); this.at((b.u0 + b.u1) / 2, (v0 + v1) / 2, 12);
      const [ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, mx, my, mz] = K; let rx = (bx + dx - ax - cx) / 2, ry = (by + dy - ay - cy) / 2, rz = (bz + dz - az - cz) / 2, ux = (ax + bx - cx - dx) / 2, uy = (ay + by - cy - dy) / 2, uz = (az + bz - cz - dz) / 2;
      let l = Math.hypot(rx, ry, rz); const wide = l; rx /= l; ry /= l; rz /= l; let nx = ry * uz - rz * uy, ny = rz * ux - rx * uz, nz = rx * uy - ry * ux; l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const vx = ny * rz - nz * ry, vy = nz * rx - nx * rz, vz = nx * ry - ny * rx;
      const tall = ux * vx + uy * vy + uz * vz, lean = (ux * rx + uy * ry + uz * rz) / 2, top = Math.hypot(bx - ax, by - ay, bz - az), low = Math.hypot(dx - cx, dy - cy, dz - cz), g = (ax + bx + cx + dx) / 4, h = (ay + by + cy + dy) / 4, j = (az + bz + cz + dz) / 4, bulge = (g - mx) * nx + (h - my) * ny + (j - mz) * nz, ty = ((bx - dx - ax + cx) * vx + (by - dy - ay + cy) * vy + (bz - dz - az + cz) * vz) / (2 * tall), saddle = ((bx + cx - ax - dx) * nx + (by + cy - ay - dy) * ny + (bz + cz - az - dz) * nz) / 4;
      P[a] = g - bulge * nx; P[a + 1] = h - bulge * ny; P[a + 2] = j - bulge * nz; P[a + 3] = 0.001; S[a] = Math.max(0.004, wide - b.gap); S[a + 1] = Math.max(0.004, tall - b.gap); S[a + 2] = b.t; S[a + 3] = 0;
      C[a] = bulge; C[a + 1] = 0; C[a + 2] = saddle; C[a + 3] = clamp((top - low) / (top + low), -0.9, 0.9); D[a] = lean; D[a + 1] = 0; D[a + 2] = clamp(ty, -0.9, 0.9); D[a + 3] = 0;
      // the turn, from its three directions
      const T = rx + vy + nz; let qx, qy, qz, qw; if (T > 0) { const s = Math.sqrt(T + 1) * 2; qw = s / 4; qx = (vz - ny) / s; qy = (nx - rz) / s; qz = (ry - vx) / s; } else if (rx > vy && rx > nz) { const s = Math.sqrt(1 + rx - vy - nz) * 2; qw = (vz - ny) / s; qx = s / 4; qy = (vx + ry) / s; qz = (nx + rz) / s; } else if (vy > nz) { const s = Math.sqrt(1 + vy - rx - nz) * 2; qw = (nx - rz) / s; qx = (vx + ry) / s; qy = s / 4; qz = (ny + vz) / s; } else { const s = Math.sqrt(1 + nz - rx - vy) * 2; qw = (ry - vx) / s; qx = (nx + rz) / s; qy = (ny + vz) / s; qz = s / 4; }
      Q[a] = qx; Q[a + 1] = qy; Q[a + 2] = qz; Q[a + 3] = qw;
    }); return true;
  }
}

/** The armor's own flights. It exists only on the climb: elsewhere it is put away. */
export class Suit extends Shift {
  placeOf(i, shape) { return shape !== "jobs" ? HIDE : this.places.jobs.group[i] <= this.level ? ROBOT : STAIRS; }
  settle(i, place) { if (place !== HIDE) return super.settle(i, place); this.at[i] = this.to[i] = HIDE; this.wait[i] = 0; this.P[i * 4 + 3] = 0.001; this.S.fill(0, i * 4, i * 4 + 4); }
  send(spread) {
    for (let i = 0; i < this.n; i++) {
      const place = this.placeOf(i, this.goal); if (this.to[i] === place) continue; const from = this.at[i]; this.to[i] = place;
      if (from === place) { this.settle(i, place); continue; } if (from === HIDE) { this.settle(i, STAIRS); if (place !== STAIRS) this.to[i] = place; continue; }
      if (place === HIDE) { this.age[i] = -0.12 * this.places.jobs.order[i]; if (from === ROBOT) { const a = i * 4, b = i * 3; for (let k = 0; k < 3; k++) this.S[a + k] = this.size[b + k]; } for (let k = 0; k < 3; k++) this.s0[i * 3 + k] = this.S[i * 4 + k]; continue; }
      if (from === AIR) { this.launch(i); continue; }
      this.wait[i] = (place === STAIRS ? 0.35 : 0.02) + (place === STAIRS ? 0.4 : 0.55) * spread * this.places.jobs.order[i];
    }
    this.moving = 1; this.dirty = true;
  }
  /** Put away: it shrinks where it is. On the steps it goes down with them. */
  vanish(i, dt) {
    if (this.at[i] === STAIRS) { if (this.sunk) this.settle(i, HIDE); return; } const a = i * 4, b = i * 3, t = (this.age[i] += dt) / 0.3, k = 1 - smooth(0, 1, t); if (t >= 1) return this.settle(i, HIDE);
    if (this.at[i] === ROBOT) { const R = this.onBody(i, this.bones); for (let n = 0; n < 3; n++) this.P[a + n] = R[n]; this.P[a + 3] = 0.001; for (let n = 0; n < 4; n++) this.Q[a + n] = R[3 + n]; } for (let n = 0; n < 3; n++) this.S[a + n] = this.s0[b + n] * k;
  }
  get worn() { return this.n > 0 && this.at.some((v) => v !== HIDE); }
}
