// Walking. A foot that is down stays exactly where it is; the body moves over the feet, and the next foot looks for a place that fits.
import { STEPS, stepAt } from "./jobs.js";
const HEEL = 0.27, TOE = 0.48, LANE = 0.215, EDGE = 0.04, STRIDE = 0.82;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** How it stands on a step: feet apart, turned out a little. */
const stance = (i, flip = false) => { const S = STEPS[i], half = i ? Math.min(0.4, (S.to - S.from) / 2 - (i === STEPS.length - 1 ? 0.2 : 0.5)) : 0.4, k = half / 0.4; const near = { z: 0.37 * k, yaw: 0.22 * k }, back = { z: -0.14 * k, yaw: 0.42 * k }, [l, r] = flip ? [back, near] : [near, back]; return { L: { x: S.stand - half, z: l.z, yaw: -l.yaw, y: S.y }, R: { x: S.stand + half, z: r.z, yaw: r.yaw, y: S.y } }; };

export class Walker {
  constructor() { this.land = 0; this.landed = null; this.reset(); }
  reset() { const s = stance(0); this.mode = "off"; this.goal = 0; this.at = 0; this.x = STEPS[0].stand; this.y = 0; this.z = 0; this.yaw = 0; this.crouch = 0; this.rest = 1; this.stride = 0; this.sway = 0; this.pace = 1; this.leap = 0; this.fromY = 0; this.feet = { L: { ...s.L, pitch: 0 }, R: { ...s.R, pitch: 0 } }; this.swing = null; this.steps = 0; this.flip = false; this.back = null; }
  begin() { this.reset(); this.mode = "on"; }
  /** Puts it on step i at once. */
  arrive(i) { this.begin(); const s = stance(i); this.goal = this.at = i; this.x = STEPS[i].stand; this.y = STEPS[i].y; this.feet = { L: { ...s.L, pitch: 0 }, R: { ...s.R, pitch: 0 } }; }
  /** Someone who changes their mind halfway: it stops on the next step first, facing front, and only then turns back. Turning on the spot would cross its legs. */
  to(i) {
    i = clamp(i, 0, STEPS.length - 1); if (this.back !== null) { this.back = i === this.goal ? null : i; return; } if (this.at < 0 && this.mode === "on" && i !== this.goal) {
      const mid = (this.feet.L.x + this.feet.R.x) / 2, dir = STEPS[this.goal].stand > mid ? 1 : -1; if ((STEPS[i].stand - mid) * dir < 0.75) { let k = this.goal; while (k !== i && k - dir >= 0 && k - dir < STEPS.length && (STEPS[k - dir].stand - mid) * dir > 0.3) k -= dir; if (k !== i) { this.goal = k; this.back = i; this.pace = Math.max(this.pace, 1.5); return; } }
    }
    this.goal = i;
  }
  /** Off the stairs: jumps, and lands on the floor in its standing pose. */
  jump() { if (this.mode !== "on") return; this.mode = this.y > 0.02 || this.at !== 0 || this.flip ? "leap" : "off"; this.leap = 0; this.fromY = this.y; this.fromZ = this.z; this.fromYaw = this.yaw; this.swing = null; this.air = { L: this.local("L"), R: this.local("R") }; if (this.mode === "off") this.reset(); }
  local(k) { const f = this.feet[k], c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), x = f.x - this.x, z = f.z - this.z; return { x: c * x + s * z, y: f.y - this.y, z: -s * x + c * z, yaw: angle(f.yaw - this.yaw), pitch: f.pitch }; }
  get still() { return !this.swing && this.at === this.goal; }

  /** The next footfall, or null when it stands where it should. */
  next() {
    const F = this.feet, S = STEPS[this.goal], end = stance(this.goal, this.flip), mid = (F.L.x + F.R.x) / 2, here = { L: stepAt(F.L.x), R: stepAt(F.R.x) }, dir = S.stand > mid ? 1 : -1;
    if (here.L === this.goal && here.R === this.goal && Math.abs(mid - S.stand) < 0.75) { // close enough: turn to the front, one foot after the other
      const off = (k) => Math.hypot(F[k].x - end[k].x, F[k].z - end[k].z) + Math.abs(angle(F[k].yaw - end[k].yaw)) * 0.4, turn = angle(F.L.yaw + angle(F.R.yaw - F.L.yaw) / 2), near = turn > 0.6 ? "L" : turn < -0.6 ? "R" : null, k = near && off(near) > 1e-3 ? near : off("L") > off("R") ? "L" : "R"; if (off(k) < 1e-3) return null; return { k, ...end[k], time: 0.4 };
    }
    this.flip = dir < 0; // coming down it stops with the other foot in front, so its legs never cross
    const yaw = (dir * Math.PI) / 2, lane = (k) => (k === "L" ? 1 : -1) * dir * LANE, lead = F.L.x * dir > F.R.x * dir ? "L" : "R", trail = lead === "L" ? "R" : "L", ready = (k) => Math.abs(angle(F[k].yaw - yaw)) < 0.3 && Math.abs(F[k].z - lane(k)) < 0.06;
    const inside = (x) => { const a = x - (dir > 0 ? HEEL : TOE), b = x + (dir > 0 ? TOE : HEEL), i = stepAt(x); return stepAt(a) === i && stepAt(b) === i ? i : -1; };
    const place = (k, x, time) => ({ k, x, z: lane(k), yaw, y: STEPS[stepAt(x)].y, time });
    if (!ready(lead)) { const i = here[lead], lo = STEPS[i].from + EDGE + (dir > 0 ? HEEL : TOE), hi = STEPS[i].to - EDGE - (dir > 0 ? TOE : HEEL), want = F[lead].x + dir * 0.12, first = (dir > 0 ? STEPS[i].to : STEPS[i].from) + dir * (HEEL + EDGE); if ((clamp(want, Math.min(lo, hi), Math.max(lo, hi)) - F[lead].x) * dir < -0.05 && i !== this.goal && (first - F[lead].x) * dir <= STRIDE && (first - F[trail].x) * dir < 1.2) return place(lead, first, 0.74); return place(lead, clamp(want, Math.min(lo, hi), Math.max(lo, hi)), 0.4); }
    const from = F[lead], i = here[lead], edge = dir > 0 ? STEPS[i].to : STEPS[i].from, stop = edge - dir * (TOE + EDGE), over = edge + dir * (HEEL + EDGE);
    if (i !== this.goal) {
      const left = (stop - from.x) * dir; if ((over - from.x) * dir <= STRIDE + 0.02) return place(trail, over, 0.6); // over the edge
      const n = Math.max(1, Math.ceil((left - 0.02) / (STRIDE * 0.92))); return place(trail, from.x + (dir * Math.max(left, 0.0)) / n, 0.46);
    }
    const left = (S.stand - from.x) * dir, x = from.x + dir * clamp(left * 0.7 + 0.12, 0.0, STRIDE * 0.92); return place(trail, inside(x) >= 0 ? x : from.x, 0.46);
  }

  step(dt) {
    if (this.mode === "leap") {
      const u = (this.leap = Math.min(1, this.leap + (dt * (this.quick ?? 1)) / 1.05)), h = this.fromY, e = smooth(0, 0.7, u), end = stance(0); this.y = Math.max(0, h * (1 - Math.pow(u, 2.1)) + 0.75 * Math.sin(Math.PI * u) * (1 - 0.35 * u)); this.yaw = this.fromYaw * (1 - e); this.z = this.fromZ * (1 - e); this.rest = damp(this.rest, 1, 5, dt); this.stride = damp(this.stride, 0, 8, dt);
      const tuck = 0.42 * Math.sin(Math.PI * Math.pow(u, 0.8)); for (const [k, d] of [["L", 0.05], ["R", -0.05]]) { const a = this.air[k], s = end[k], lx = a.x + (s.x - STEPS[0].stand - a.x) * e, lz = a.z + (s.z - a.z) * e, c = Math.cos(this.yaw), n = Math.sin(this.yaw), f = this.feet[k]; f.x = this.x + c * lx + n * lz; f.z = this.z - n * lx + c * lz; f.y = this.y + a.y * (1 - e) + tuck * (1 + d * 4); f.yaw = this.yaw + a.yaw + (s.yaw - a.yaw) * e; f.pitch = 0.5 * Math.sin(Math.PI * u) * (1 - u); }
      if (u === 1) { this.reset(); this.landed = 0; } return;
    }
    if (this.landed !== null) { this.landed += dt; const k = this.landed / 0.13; this.land = 0.42 * k * Math.exp(1 - k); if (this.landed > 1.2) { this.land = 0; this.landed = null; } } if (this.mode === "off") return;
    const F = this.feet; if (!this.swing) { const n = this.next(); if (n) { const f = F[n.k]; this.swing = { ...n, from: { ...f }, t: 0, time: n.time / Math.max(this.pace, Math.abs(STEPS[this.goal].stand - this.x) > 4 ? 1.35 : 1) }; this.at = -1; } else if (this.back !== null) { this.goal = this.back; this.back = null; } else { this.at = this.goal; this.pace = 1; } }
    const w = this.swing; let ground = (F.L.y + F.R.y) / 2;
    if (w) {
      w.t = Math.min(1, w.t + dt / w.time); const t = w.t, f = F[w.k], other = F[w.k === "L" ? "R" : "L"], up = w.y > w.from.y + 0.01, down = w.y < w.from.y - 0.01, s = up ? smooth(0.14, 1, t) : down ? smooth(0, 0.8, t) : smooth(0.04, 0.96, t), long = clamp(Math.abs(w.x - w.from.x) / 0.8 + 0.35);
      f.x = w.from.x + (w.x - w.from.x) * s; f.z = w.from.z + (w.z - w.from.z) * s; { // the foot in the air swings round the leg it passes
        const dx = f.x - other.x, dz = f.z - other.z, far = Math.hypot(dx, dz), need = (0.505 + 0.27 * Math.abs(Math.sin(other.yaw - f.yaw))) * Math.sin(Math.PI * clamp(s)) ** 0.33; if (far < need) { const nx = w.away?.[0] ?? (far > 0.02 ? dx / far : 0), nz = w.away?.[1] ?? (far > 0.02 ? dz / far : 1); f.x += nx * (need - far); f.z += nz * (need - far); } } f.yaw = w.from.yaw + angle(w.yaw - w.from.yaw) * (Math.abs(w.yaw) > 1.5 ? s : smooth(0.35, 0.98, t)); f.y = w.from.y + (w.y - w.from.y) * (up ? smooth(0, 0.46, t) : down ? smooth(0.62, 1, t) : s) + (0.15 * Math.max(long, 0.7) + (up || down ? 0.12 : 0)) * Math.sin(Math.PI * t); f.pitch = (up || down ? 0.25 : 1) * long * (0.75 * Math.sin(Math.PI * t) * (1 - t) * (1 - t) - 0.5 * Math.sin(Math.PI * t) * t * t);
      { const p = f.pitch, dip = (p > 0 ? 0.48 : -0.28) * Math.sin(p) + 0.02 * Math.min(1, Math.abs(p) * 12), base = t < 0.5 ? w.from.y : w.y; f.y = Math.max(f.y, base + dip); /* the sole clears any edge it is over, whichever way it points */ const c = Math.cos(f.yaw), n = Math.sin(f.yaw), a = Math.max(0.47 * n, -0.27 * n) + 0.15 * Math.abs(c); for (let i = 1; i < STEPS.length; i++) f.y = Math.max(f.y, STEPS[i].y * smooth(-0.04, 0, f.x + a - STEPS[i].from) + (f.x + a > STEPS[i].from - 0.01 ? dip : 0)); } ground = (other.y + w.from.y + (w.y - w.from.y) * smooth(0.25, 1, t)) / 2; if (t === 1) { Object.assign(f, { x: w.x, z: w.z, yaw: w.yaw, y: w.y, pitch: 0 }); this.swing = null; this.steps++; }
    }
    const a = angle(F.R.yaw - F.L.yaw), walking = this.at < 0; this.x = damp(this.x, (F.L.x + F.R.x) / 2, 8, dt); this.z = damp(this.z, (F.L.z + F.R.z) / 2 - (walking ? 0 : 0.08), 7, dt); this.y = damp(this.y, ground, 9, dt); this.yaw = damp(this.yaw, angle(F.L.yaw + a / 2 - (walking ? 0 : 0.1)), 7, dt); this.rest = damp(this.rest, walking ? 0 : 1, 5, dt);
    this.sway = damp(this.sway, w ? (w.k === "L" ? 1 : -1) : 0, 9, dt); // the weight goes over the foot that stays down
    const l = this.local("L"), r = this.local("R"); this.stride = damp(this.stride, walking ? clamp(r.z - l.z, -1, 1) : 0, 10, dt);
  }
  /** What the pose needs: the body's place and both feet, in the body's own space. */
  root() { return { y: this.y, z: this.z, yaw: this.yaw, L: this.local("L"), R: this.local("R"), rest: this.rest, stride: this.stride, sway: this.sway, land: this.land ?? 0, on: this.mode !== "off" }; }
}
