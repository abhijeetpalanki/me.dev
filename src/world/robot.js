// The shapeshifter's body. Bones first, then parts, each fixed to one bone. Plates are cut from the body's own
// curved surface and keep that curve, so neighbours fit edge to edge.
import { Quaternion, Vector3 } from "three";

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
/** green and teal are the main and second paint; the last two keep the robot's paint inside the phone scene. */
export const COLOR = { green: 0, teal: 1, dark: 2, brass: 3, glow: 4, lime: 5, screen: 6, homeMain: 7, homeSecond: 8 };
/** What is cut into a plate: nothing, a panel line, screws, a gold circuit, vents, a gold line. */
export const CUT = { none: 0, line: 1, screws: 2, circuit: 3, vents: 4, inlay: 5 };

const NAMES = ["pelvis", "chest", "neck", "head", "browL", "browR", "armL", "armR", "foreL", "foreR", "handL", "handR", "thighL", "thighR", "shinL", "shinR", "footL", "footR"];
export const FINGERS = ["f1", "f2", "f3", "f4"];
for (const s of ["L", "R"]) { for (const f of FINGERS) for (const j of ["a", "b", "c"]) NAMES.push(f + j + s); for (const j of ["a", "b", "c"]) NAMES.push("th" + j + s); }
NAMES.push("hipL", "hipR", "doorL", "doorR", "badge", "core", "ringA", "ringB", "gearL", "gearR");
/** Pistons: each has a sleeve that looks at the rod's foot, and a rod that looks back. */
export const PISTONS = [["calf", "shin", [0, -0.42, -0.246], "foot", [0, -0.02, -0.218]]];
for (const s of ["L", "R"]) for (const [n] of PISTONS) NAMES.push(n + "S" + s, n + "R" + s);
export const BONES = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const BONE_COUNT = NAMES.length;

/** The head is a little large for the body, so the face still reads on a phone. */
export const HEAD = 1.16;
/** Lengths the pose code needs. One unit is about 33 cm. */
export const BODY = { hip: 2.86, hipX: 0.2, thigh: 1.3, shin: 1.26, ankle: 0.23, waist: 0.5, neck: 1.05, headUp: 0.2, shoulderX: 0.85, shoulderY: 0.84, arm: 0.98, fore: 0.9 };
/** Where the chest's moving parts turn, in the chest's own space. */
export const CHEST = { hinge: [0.46, 0, 0.27], badge: [0, 0.6, 0.4], core: [0, 0.5545, 0.05], gear: [0.36, 0.83, 0.12] };
/** Finger roots across the hand, how far down they start, and their length. */
export const HAND = { x: [-0.096, -0.032, 0.032, 0.096], y: [-0.272, -0.29, -0.286, -0.266], scale: [0.94, 1.05, 1, 0.84], bones: [0.125, 0.095, 0.075], thumb: [0.12, 0.1, 0.075] };

export const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v, a, b) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** A smooth curve through rows of numbers, t from 0 to 1. */
const curve = (rows, t) => {
  const n = rows.length - 1, k = clamp(t, 0, 1) * n, i = Math.min(Math.floor(k), n - 1), f = k - i, g = (j) => rows[clamp(j, 0, n)];
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return b.map((q, j) => 0.5 * (2 * q + (c[j] - a[j]) * f + (2 * a[j] - 5 * q + 4 * c[j] - d[j]) * f * f + (3 * q - a[j] - 3 * c[j] + d[j]) * f ** 3));
};
/** A form around the y axis. Rows are [half width, front depth, back depth]. u = 0 is the front, v runs down. */
const tube = (y0, y1, rows, e = 2.3) => (u, v) => {
  const [w, f, b] = curve(rows, v), a = 2 * Math.PI * u, s = Math.sin(a), c = Math.cos(a), k = (Math.abs(s) ** e + Math.abs(c) ** e) ** (-1 / e);
  return V(s * k * w, y0 + (y1 - y0) * v, c * k * (c > 0 ? f : b));
};
/** A ball with its pole along `axis`; v = 0 is the pole. */
const ball = (c, r, axis = [0, 1, 0]) => {
  const q = new Quaternion().setFromUnitVectors(V(0, 1, 0), V(...axis).normalize());
  return (u, v) => { const a = 2 * Math.PI * u, b = Math.PI * v; return V(Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)).applyQuaternion(q).multiply(V(...r)).add(V(...c)); };
};
/** Least squares for a few unknowns. */
const solve = (rows, values) => {
  const n = rows[0].length, A = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => rows.reduce((s, r) => s + r[i] * r[j], i === j ? 1e-9 : 0)), rows.reduce((s, r, k) => s + r[i] * values[k], 0)]);
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; for (let k = 0; k < n; k++) if (k !== i) { const m = A[k][i] / A[i][i]; for (let j = i; j <= n; j++) A[k][j] -= m * A[i][j]; } }
  return A.map((r, i) => r[n] / r[i]);
};
const flip = (b, bone) => { const [xx, yy, xy, tx, sh, cy, ty, cx] = b.bend; return { ...b, bone, p: [-b.p[0], b.p[1], b.p[2]], q: [b.q[0], -b.q[1], -b.q[2], b.q[3]], bend: [xx, yy, -xy, tx, -sh, cy, -ty, -cx] }; };
const FLAT = [0, 0, 0, 0, 0, 0, 0, 0];

/** wear adds armor on top, made with the same tools. */
export function* robotPieces(detail = 1, wear = null) {
  const rnd = random(5), out = [];
  const add = (bone, p, q, s, color, extra = {}) => { const b = { bone: BONES[bone], p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w], s, color, bend: FLAT, cut: 0, ...extra }; out.push(b); return b; };
  const spin = (rx, ry, rz) => new Quaternion().setFromAxisAngle(V(0, 1, 0), ry).multiply(new Quaternion().setFromAxisAngle(V(1, 0, 0), rx)).multiply(new Quaternion().setFromAxisAngle(V(0, 0, 1), rz));
  const box = (bone, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0, extra) => add(bone, V(x, y, z), spin(rx, ry, rz), [sx, sy, sz], color, extra);

  /** One plate: a cell of a surface, with the cell's own curve and taper. */
  const plate = (bone, S, u0, u1, v0, v1, { t = 0.05, lift = 0, color = COLOR.green, cut = 0, gap = 0.012, inner = false, heart } = {}) => {
    { const m = S((u0 + u1) / 2, (v0 + v1) / 2), e = 0.1, a = S(u0 + (u1 - u0) * (0.5 + e), (v0 + v1) / 2).sub(m), b = S((u0 + u1) / 2, v0 + (v1 - v0) * (0.5 - e)).sub(m), o = m.clone().sub(heart ? V(...heart) : V(0, m.y, 0)); if (a.cross(b).normalize().dot(o.normalize()) < -0.15) [u0, u1] = [u1, u0]; }
    const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, e = 0.12, du = S(um + (u1 - u0) * e, vm).sub(S(um - (u1 - u0) * e, vm)).normalize(), dv = S(um, vm - (v1 - v0) * e).sub(S(um, vm + (v1 - v0) * e));
    const n = du.clone().cross(dv).normalize(), y = n.clone().cross(du).normalize(), c = S(um, vm), pts = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const X = i / 2, Y = j / 2, d = S(um + (X * (u1 - u0)) / 2, vm - (Y * (v1 - v0)) / 2).sub(c); pts.push([X, Y, d.dot(du), d.dot(y), d.dot(n)]); }
    const [hx, htx, sh, cx, x0] = solve(pts.map(([X, Y]) => [X, X * Y, Y, Y * Y, 1]), pts.map((p) => p[2])), [hy, hty, cy, y0] = solve(pts.map(([X, Y]) => [Y, X * Y, X * X, 1]), pts.map((p) => p[3])), [xx, yy, xy, z0] = solve(pts.map(([X, Y]) => [X * X, Y * Y, X * Y, 1]), pts.map((p) => p[4]));
    const gx = Math.max(hx - gap / 2, 0.008), gy = Math.max(hy - gap / 2, 0.008), q = new Quaternion().setFromRotationMatrix({ elements: [du.x, du.y, du.z, 0, y.x, y.y, y.z, 0, n.x, n.y, n.z, 0, 0, 0, 0, 1] });
    c.addScaledVector(du, x0).addScaledVector(y, y0).addScaledVector(n, z0 + lift - t / 2);
    return add(bone, c, q, [gx * 2, gy * 2, t], color, { bend: [xx, yy, xy, clamp(htx / gx, -0.96, 0.96), sh, cy, clamp(hty / gy, -0.96, 0.96), cx], cut, plate: true, inner, lift });
  };
  /** Cuts a stretch of surface into plates, the way a screen is cut into components. */
  const panels = (bone, S, u, v, { max = [0.24, 0.32], t = 0.05, lift = 0, paint, skip, style = 1, gap, inner, heart } = {}) => {
    const M = max.map((m) => m * detail), size = (a, b, c, d) => [S(b, (c + d) / 2).distanceTo(S(a, (c + d) / 2)), S((a + b) / 2, d).distanceTo(S((a + b) / 2, c))];
    const around = S(0, 0.5).distanceTo(S(0.5, 0.5)) > 0.02 && S(0, 0.5).distanceTo(S(1, 0.5)) < 0.01 ? 1 : 9, cut = (u0, u1, v0, v1, depth) => {
      const [w, h] = size(u0, u1, v0, v1), k = [0.5, 0.4, 0.6, 0.5][Math.floor(rnd() * 4)], wide = w > M[0] || Math.abs(u1 - u0) > 0.2 * around, tall = h > M[1];
      if (wide && (w / M[0] >= h / M[1] || !tall)) { const x = u0 + (u1 - u0) * k; cut(u0, x, v0, v1, depth + 1); cut(x, u1, v0, v1, depth + 1); return; }
      if (tall) { const y = v0 + (v1 - v0) * k; cut(u0, u1, v0, y, depth + 1); cut(u0, u1, y, v1, depth + 1); return; }
      if (skip?.(S((u0 + u1) / 2, (v0 + v1) / 2))) return;
      const r = rnd(), small = Math.min(w, h), color = paint ? paint((u0 + u1) / 2, (v0 + v1) / 2, r) : r < 0.2 ? COLOR.teal : COLOR.green, plain = color === COLOR.green || color === COLOR.teal;
      const how = !plain || small < 0.085 || !style ? CUT.none : small > 0.15 ? (r > 0.78 ? CUT.circuit : r > 0.62 ? CUT.vents : CUT.screws) : r > 0.8 ? CUT.inlay : CUT.line;
      plate(bone, S, u0, u1, v0, v1, { t, lift, color, cut: how, gap, inner, heart });
    };
    cut(u[0], u[1], v[0], v[1], 0);
  };
  const ring = (bone, S, v0, v1, n, color, t = 0.05, lift = 0.012, extra = {}) => { for (let i = 0; i < n; i++) plate(bone, S, (i - 0.5) / n, (i + 0.5) / n, v0, v1, { t, lift, color, gap: 0.006, ...extra }); };
  const hoop = (y, h, w, d, b = d) => tube(y + h / 2, y - h / 2, [[w, d, b], [w, d, b]]);
  const joint = (bone, r, n = 6) => { const S = ball([0, 0, 0], [r, r, r], [1, 0, 0]); [[0.03, 0.3, n - 2], [0.3, 0.7, n + 1], [0.7, 0.97, n - 2]].forEach(([a, b, k], i) => ring(bone, S, a, b, k, COLOR.dark, 0.05, 0, i === 1 ? {} : {})); };
  /** Builds the left side, then the same thing mirrored for the right. */
  const both = (make) => { const from = out.length; make("L", -1); const names = Object.keys(BONES), made = out.slice(from); for (const b of made) { const n = names[b.bone]; out.push(flip(b, n.endsWith("L") ? BONES[n.slice(0, -1) + "R"] : b.bone)); } };

  yield;
  // ---- pelvis and waist
  const hips = tube(0.2, -0.09, [[0.21, 0.17, 0.17], [0.295, 0.21, 0.2], [0.285, 0.183, 0.183], [0.245, 0.15, 0.15]], 2.7); // the skirt ends above the hip balls, so a lifted leg has room
  yield;
  both(() => { panels("pelvis", hips, [-0.07, -0.25], [0.14, 0.98], { max: [0.24, 0.24] }); panels("pelvis", hips, [-0.25, -0.5], [0.14, 0.98], { max: [0.24, 0.24] }); });
  plate("pelvis", hips, -0.07, 0.07, 0.14, 0.62, { color: COLOR.teal, lift: 0.012, cut: CUT.vents }); plate("pelvis", hips, -0.07, 0.07, 0.62, 0.98, { color: COLOR.green, cut: CUT.line });
  ring("pelvis", hips, 0, 0.13, 8, COLOR.brass, 0.05, 0.02);
  box("pelvis", 0, 0.32, 0, 0.09, 0.42, 0.09, COLOR.glow);
  [[0.25, "pelvis", 0.155], [0.335, "pelvis", 0.15], [0.42, "pelvis", 0.152], [0.0, "chest", 0.158]].forEach(([y, b, w], i) => ring(b, hoop(y, 0.062, w, w * 0.88), 0, 1, 6, i % 2 ? COLOR.brass : COLOR.dark, 0.05, 0));

  yield;
  // ---- chest: narrow at the waist, broad at the shoulders, with two doors in front
  const chest = tube(1.02, 0.03, [[0.21, 0.17, 0.2], [0.51, 0.29, 0.33], [0.57, 0.37, 0.37], [0.55, 0.385, 0.35], [0.44, 0.31, 0.28], [0.31, 0.235, 0.22], [0.2, 0.17, 0.16]], 3.1);
  const at = (S, v, x) => { let a = 0, b = 0.25; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; S(m, v).x < x ? (a = m) : (b = m); } return (a + b) / 2; };
  // the door's edge runs straight down at x = 0.48, or at the side of the chest where the chest is narrower
  const known = new Map(), edge = (v) => { let e = known.get(v); if (e === undefined) known.set(v, (e = Math.min(at(chest, v, Math.min(0.44, chest(0.25, v).x * 0.8)), 0.2))); return e; }, V0 = 0.17, V1 = 0.74;
  const front = (inset = 0) => (u, v) => { const p = chest(u * edge(v), v); return p.add(V(0, 0, -inset)); };
  yield;
  both((k, s) => {
    const side = (u, v) => chest(-(edge(v) + (0.5 - edge(v)) * u), v), inDoor = (S) => (u, v) => S(-u, v).sub(V(-CHEST.hinge[0], 0, CHEST.hinge[2]));
    [[0, 0.22], [0.22, 0.52], [0.52, 1]].forEach(([a, b], i) => panels("chest", side, [a, b], [0.05, 0.92], { max: i === 1 ? [0.3, 0.3] : [0.26, 0.36], t: 0.06, lift: 0.02 }));
    const over = (u, v) => chest(-u * edge(v), v); panels("chest", over, [0.0, 1], [0.05, V0 - 0.012], { max: [0.34, 0.2], t: 0.06, lift: 0.02 }); panels("chest", over, [0.0, 1], [V1 + 0.012, 0.92], { max: [0.3, 0.3], t: 0.06, lift: 0.02 });
    // the door: four plates outside, a dark lining and a gold rim inside
    const D = inDoor(front()), L = inDoor(front(0.075)); [[0.02, 0.5, V0, 0.4], [0.02, 0.5, 0.4, V1], [0.5, 0.985, V0, 0.33], [0.5, 0.985, 0.33, 0.56], [0.5, 0.985, 0.56, V1]].forEach(([a, b, c, d], i) => plate("door" + k, D, a, b, c, d, { heart: [0.5, 0.55, -0.27], t: 0.055, lift: 0.024, color: i === 3 ? COLOR.teal : COLOR.green, cut: i === 2 ? CUT.circuit : i === 3 ? CUT.vents : i === 4 ? CUT.screws : CUT.line }));
    [[0.05, 0.5, 0.2, 0.46], [0.05, 0.5, 0.46, 0.71], [0.5, 0.95, 0.2, 0.46], [0.5, 0.95, 0.46, 0.71]].forEach(([a, b, c, d]) => plate("door" + k, L, a, b, c, d, { heart: [0.4, 0.55, 2], t: 0.03, color: COLOR.dark, inner: true }));
    for (const [a, b, c, d] of [[0.02, 0.98, V0, 0.2], [0.02, 0.98, 0.71, V1], [0.02, 0.07, 0.2, 0.71]]) plate("door" + k, L, a, b, c, d, { heart: [0.4, 0.55, 2], t: 0.05, color: COLOR.brass, gap: 0.004, inner: true });
    for (const y of [0.4, 0.58, 0.76]) box("door" + k, -0.008, y, 0.012, 0.05, 0.075, 0.06, COLOR.brass);
    // the slope from neck to shoulder: three curved plates that overlap, and stop short of the shoulder's ball so nothing cuts in when the arm lifts
    const slope = (u, v) => { const a = (u - 0.5) * 2.3; return V(s * (0.175 + 0.325 * v), 1.035 - 0.125 * v - 0.022 * Math.sin(Math.PI * v) + (0.085 - 0.015 * v) * Math.cos(a), -0.03 + (0.15 + 0.03 * v) * Math.sin(a)); };
    [[0, 0.36, 0.022], [0.33, 0.69, 0.011], [0.66, 1, 0]].forEach(([a, b, lift], i) => plate("chest", slope, 0, 1, a, b, { t: 0.05, lift, gap: 0.004, heart: [s * 0.3, 0.7, -0.03], color: i === 1 ? COLOR.teal : COLOR.green, cut: i === 1 ? CUT.inlay : CUT.line }).over = true);
    // inside: ribs, a gear, and a dark lining at the back
    for (let i = 0; i < 4; i++) box("chest", s * (0.43 - 0.035 * i), 0.8 - i * 0.16, 0.05, 0.035, 0.06, 0.3, i % 2 ? COLOR.dark : COLOR.brass, 0, -s * 0.35, 0, { inner: true });
    const back = (u, v) => chest(-(0.2 + 0.3 * u), v).multiply(V(0.86, 1, 0.8)); for (const [a, b] of [[0, 0.5], [0.5, 1]]) for (const [c, d] of [[0.12, 0.42], [0.42, 0.78]]) { const p = plate("chest", back, a, b, c, d, { t: 0.03, color: COLOR.dark, inner: true, heart: [0, 0.5, -1] }); p.p[0] *= 0.98; }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832; box("gear" + k, Math.sin(a) * 0.098, Math.cos(a) * 0.098, 0, 0.05, 0.05, 0.05, COLOR.brass, 0, 0, -a, { inner: true }); } box("gear" + k, 0, 0, 0, 0.13, 0.13, 0.035, COLOR.brass, 0, 0, 0, { inner: true }); box("gear" + k, 0, 0, 0.02, 0.06, 0.06, 0.04, COLOR.dark, 0, 0, 0.785, { inner: true });
    box("chest", s * 0.15, 0.1, 0.27, 0.024, 0.36, 0.024, COLOR.brass, 0.12, 0, 0, { inner: true });
  });
  ring("chest", chest, 0.92, 1, 8, COLOR.brass, 0.05, 0.02); ring("chest", chest, 0, 0.05, 8, COLOR.brass, 0.05, 0.02);
  box("chest", 0, 0.3, -0.2, 0.08, 0.5, 0.06, COLOR.glow); box("chest", 0, 0.86, -0.02, 1.44, 0.06, 0.07, COLOR.glow);
  // the badge rides on two rails, in front of the doors
  box("badge", 0, 0, -0.02, 0.5, 0.5, 0.05, COLOR.dark); box("badge", 0, 0, 0.012, 0.39, 0.39, 0.05, COLOR.dark);
  for (const [x, y, w, h] of [[-0.232, 0, 0.036, 0.5], [0.232, 0, 0.036, 0.5], [0, 0.232, 0.426, 0.036], [0, -0.232, 0.426, 0.036]]) box("badge", x, y, 0.012, w, h, 0.055, COLOR.brass);
  for (const x of [-1, 1]) for (const y of [-1, 1]) box("badge", x * 0.232, y * 0.232, 0.022, 0.05, 0.05, 0.05, COLOR.brass);
  // the core: a cage of plates over a light, and two rings that turn against each other
  const orb = ball([0, 0, 0], [0.195, 0.195, 0.195]);
  [[0.07, 0.24, 5], [0.24, 0.41, 8], [0.41, 0.59, 9], [0.59, 0.76, 8], [0.76, 0.93, 5]].forEach(([a, b, n], r) => { for (let i = 0; i < n; i++) plate("core", orb, (i + (r % 2) * 0.5) / n, (i + 1 + (r % 2) * 0.5) / n, a, b, { t: 0.026, color: (i + r) % 3 === 0 ? COLOR.brass : COLOR.dark, gap: 0.028, inner: true }); });
  box("core", 0, 0, 0, 0.238, 0.238, 0.238, COLOR.glow, 0.5, 0.4, 0.3, { inner: true }); box("core", 0, 0, 0, 0.238, 0.238, 0.238, COLOR.glow, 0.1, 1.2, 0.9, { inner: true });
  const around = (bone, n, r, w, h, d, color, z = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; box(bone, Math.sin(a) * r, Math.cos(a) * r, z, w, h, d, color(i), 0, 0, -a, { inner: true, bend: [0, 0, 0, 0, 0, -(w * w) / (8 * r), 0, 0], plate: true }); } };
  around("ringA", 14, 0.248, 0.104, 0.036, 0.06, () => COLOR.brass, 0); around("ringA", 7, 0.25, 0.04, 0.036, 0.085, () => COLOR.brass, 0);
  around("ringB", 16, 0.3, 0.108, 0.036, 0.07, (i) => (i % 4 ? COLOR.dark : COLOR.glow), 0);

  yield;
  // ---- neck
  box("neck", 0, 0.08, 0, 0.07, 0.34, 0.07, COLOR.glow);
  [0.0, 0.075, 0.15].forEach((y, i) => ring("neck", hoop(y, 0.058, 0.142 - i * 0.008, 0.13), 0, 1, 6, i === 1 ? COLOR.brass : COLOR.dark, 0.05, 0));

  yield;
  // ---- head: long plates run from the brow over the top to the neck, on one smooth helmet
  const centre = [0, 0.475, -0.04], E = 2.5, helm = (rise = () => 0) => (u, v) => {
    const f = 2 * Math.PI * u, th = (v - 0.5) * Math.PI, d = V(Math.sin(th), Math.cos(th) * Math.sin(f), Math.cos(th) * Math.cos(f)), k = (Math.abs(d.x) ** E + Math.abs(d.y) ** E + Math.abs(d.z) ** E) ** (-1 / E), g = 1 + rise(((u % 1) + 1) % 1);
    return V(d.x * k * 0.392, d.y * k * 0.47 * g + centre[1], d.z * k * (d.z > 0 ? 0.415 : 0.47) * g + centre[2]);
  };
  const bare = helm(), vAt = (x) => { let a = 0.5, b = 0; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; bare(0.25, m).x > x ? (a = m) : (b = m); } return (a + b) / 2; }; // x is negative: the left side
  const uAt = (v, y, lo, hi) => { let a = lo, b = hi; const up = bare(hi, v).y > bare(lo, v).y; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; bare(m, v).y < y === up ? (a = m) : (b = m); } return (a + b) / 2; };
  const sweep = (h) => (u) => h * smooth(0.1, 0.36, u) * (1 - smooth(0.40, 0.42, u)); // the fins rise toward the back and end in a step
  const strip = (S, v0, v1, stops, o) => { for (let i = 0; i < stops.length - 1; i++) plate("head", S, stops[i], stops[i + 1], v0, v1, { t: 0.05, lift: 0.012, ...o(i) }); };
  const share = (a, b, parts) => { const sum = parts.reduce((x, y) => x + y, 0); let c = a; return [a, ...parts.map((p) => (c += ((b - a) * p) / sum))]; };
  const mid = vAt(-0.045), top0 = uAt(0.5, 0.735, 0, 0.25);
  { const S = helm(sweep(0.1)); strip(S, mid, 1 - mid, share(top0, 0.41, [1.1, 1, 1, 1, 1]), () => ({ color: COLOR.brass, lift: 0.02, gap: 0.006 })); strip(bare, mid, 1 - mid, share(0.41, 0.7, [1, 1, 1]), () => ({ color: COLOR.brass, gap: 0.006 })); }
  yield;
  both((k, s) => {
    [[mid, vAt(-0.15), 0.13, [1.3, 1, 1.2]], [vAt(-0.15), vAt(-0.255), 0.085, [1, 1.4, 1]], [vAt(-0.255), vAt(-0.345), 0.0, [1.2, 1, 1.3]]].forEach(([b, a, h, parts], j) => {
      const v = (a + b) / 2, S = helm(sweep(h)), t0 = uAt(v, 0.735, 0, 0.25), l0 = uAt(v, 0.155, -0.25, 0) + 1;
      strip(S, a, b, share(t0, 0.41, parts), (i) => ({ color: (i + j) % 3 === 2 ? COLOR.teal : COLOR.green, cut: j === 0 && i === 1 ? CUT.circuit : i === 0 ? CUT.line : CUT.screws }));
      strip(bare, a, b, share(0.41, 0.655, [1, 1]), (i) => ({ color: i ? COLOR.dark : COLOR.green, cut: i ? 0 : CUT.vents }));
      strip(bare, a, b, share(j === 2 ? 0.655 : 0.79, l0, j === 2 ? [1, 1] : [1]), () => ({ color: COLOR.green, cut: CUT.line }));
    });
    // cheeks, from the window's side to the ear
    const a = 0.09, b = vAt(-0.345); strip(bare, a, b, share(-0.09, 0.91, [0.1, 0.09, 0.12, 0.13, 0.14, 0.14, 0.14, 0.14]), (i) => ({ color: i === 0 ? COLOR.dark : i === 4 ? COLOR.teal : COLOR.green, cut: i === 2 || i === 6 ? CUT.screws : CUT.none, lift: i === 0 ? 0 : 0.012 }));
    // ear: a gold ring around a small light
    const c = [s * 0.392, centre[1], centre[2]]; for (let i = 0; i < 10; i++) { const w = (i / 10) * 6.2832; box("head", c[0], c[1] + 0.112 * Math.cos(w), c[2] + 0.112 * Math.sin(w), 0.062, 0.042, 0.082, COLOR.brass, w, 0, 0, { bend: FLAT, over: true }); }
    box("head", c[0] - s * 0.01, c[1], c[2], 0.05, 0.15, 0.15, COLOR.dark, 0.39, 0, 0, { over: true }); box("head", c[0] + s * 0.008, c[1], c[2], 0.05, 0.07, 0.07, COLOR.glow, 0.785, 0, 0, { over: true });
    // gold rim of the face window
    const glass = (u, w) => { const x = -(u * 0.362), y = 0.7 - w * 0.525; return V(x, y, 0.366 - x * x * 1.15 - (y - 0.44) ** 2 * 0.25); };
    for (const [c0, c1, d0, d1] of [[0, 0.93, 0, 0.05], [0, 0.93, 0.95, 1], [0.925, 1, 0, 0.5], [0.925, 1, 0.5, 1]]) plate("head", glass, c0, c1, d0, d1, { heart: [0, 0.44, -1], t: 0.05, lift: 0.014, color: COLOR.brass, gap: 0.004 });
    const seal = (y0, y1) => (u, w) => { const x = -(u * (0.335 - 0.05 * w)), z = 0.338 - x * x * 1.15; return V(x, y0 + (y1 - y0) * w, z - 0.045 * w); }; for (const [a, b] of [[0.68, 0.752], [0.195, 0.145]]) plate("head", seal(a, b), 0, 1, 0, 1, { heart: [0, 0.44, -1], t: 0.03, color: COLOR.dark, gap: 0 });
    const brow = (u, w) => { const x = -(u - 0.5) * 0.25, y = (0.5 - w) * 0.062, X = x + s * 0.175; return V(x, y, 0.066 - (X * X - 0.0306) * 1.15); };
    plate("brow" + k, brow, 0, 1, 0, 1, { heart: [0, 0, -1], t: 0.055, color: COLOR.green, cut: CUT.inlay });
  });
  box("head", 0, 0.45, -0.02, 0.34, 0.42, 0.3, COLOR.glow); // the light behind the plates

  yield;
  both((k, s) => {
    // ---- shoulder: a cap, a gold line and a skirt, on a ball that leans outward
    joint("arm" + k, 0.13);
    const cap = ball([s * 0.025, -0.03, 0], [0.24, 0.255, 0.24], [s * 0.8, 0.6, 0]), hide = (p) => p.x * s < -0.07;
    ring("arm" + k, cap, 0.012, 0.13, 5, COLOR.green, 0.055, 0.03, { cut: CUT.none }); ring("arm" + k, cap, 0.13, 0.155, 9, COLOR.brass, 0.05, 0.024);
    for (let i = 0; i < 9; i++) { const p = cap((i + 0.5) / 9, 0.27); if (!hide(p)) plate("arm" + k, cap, i / 9, (i + 1) / 9, 0.155, 0.36, { t: 0.055, lift: 0.024, color: i % 4 === 1 ? COLOR.teal : COLOR.green, cut: i % 3 ? CUT.screws : CUT.circuit }); }
    for (let i = 0; i < 10; i++) { const p = cap((i + 0.5) / 10, 0.47); if (!hide(p)) plate("arm" + k, cap, i / 10, (i + 1) / 10, 0.365, 0.58, { t: 0.045, lift: 0.008, color: COLOR.green, cut: CUT.line }); }
    // ---- upper arm and forearm
    const limb = (bone, S, v, max, o = {}) => { for (let i = 0; i < 4; i++) panels(bone, S, [(i - 0.5) / 4, (i + 0.5) / 4], v, { max, lift: 0.006, ...o }); };
    const arm = tube(-0.17, -0.79, [[0.112, 0.116, 0.116], [0.136, 0.146, 0.14], [0.12, 0.13, 0.125], [0.09, 0.094, 0.094]]);
    limb("arm" + k, arm, [0.16, 0.9], [0.24, 0.36]); ring("arm" + k, arm, 0.9, 1, 6, COLOR.brass); ring("arm" + k, arm, 0.04, 0.15, 6, COLOR.dark, 0.05, -0.008);
    box("arm" + k, 0, -0.5, 0, 0.06, 0.95, 0.06, COLOR.glow); joint("fore" + k, 0.095, 5);
    const fore = tube(-0.17, -0.81, [[0.092, 0.095, 0.095], [0.148, 0.155, 0.15], [0.14, 0.146, 0.14], [0.107, 0.11, 0.107], [0.078, 0.075, 0.075]]);
    limb("fore" + k, fore, [0.07, 0.92], [0.24, 0.4]); ring("fore" + k, fore, 0.92, 1, 6, COLOR.brass);
    const outer = s * 0.25, onSide = (bone, S, w, a, b, m) => { plate(bone, S, outer - w, outer + w, a, m - 0.02, { t: 0.045, lift: 0.03, color: COLOR.green, cut: CUT.circuit }); plate(bone, S, outer - w, outer + w, m - 0.015, m + 0.015, { t: 0.05, lift: 0.032, color: COLOR.brass, gap: 0.004 }); plate(bone, S, outer - w, outer + w, m + 0.02, b, { t: 0.045, lift: 0.03, color: COLOR.teal, cut: CUT.vents }); };
    onSide("fore" + k, fore, 0.075, 0.12, 0.78, 0.52); box("fore" + k, 0, -0.47, 0, 0.06, 0.86, 0.06, COLOR.glow);
    // ---- hand: palm toward +z when it hangs. Four fingers and a thumb, three joints each
    ring("hand" + k, hoop(-0.015, 0.05, 0.075, 0.055), 0, 1, 6, COLOR.dark, 0.04, 0);
    const back = (u, v) => { const x = (u - 0.5) * (0.2 + 0.06 * v), y = -0.045 - 0.225 * v; return V(-x, y, -0.052 + x * x * 1.3 + 0.012 * Math.abs(v - 0.5)); };
    for (const [a, b, c, d] of [[0, 0.5, 0, 0.52], [0.5, 1, 0, 0.52]]) plate("hand" + k, back, a, b, c, d, { heart: [0, -0.15, 1], t: 0.035, color: COLOR.green, cut: a ? CUT.screws : CUT.screws, gap: 0.008 }); plate("hand" + k, back, 0, 1, 0.52, 0.86, { heart: [0, -0.15, 1], t: 0.035, color: COLOR.teal, cut: CUT.inlay, gap: 0.008 }); for (let i = 0; i < 4; i++) plate("hand" + k, back, i / 4, (i + 1) / 4, 0.87, 1, { heart: [0, -0.15, 1], t: 0.05, lift: 0.01, color: COLOR.brass, gap: 0.006 });
    box("hand" + k, 0, -0.155, 0.0, 0.235, 0.225, 0.055, COLOR.dark); box("hand" + k, 0, -0.16, 0.026, 0.19, 0.17, 0.025, COLOR.dark); box("hand" + k, 0, -0.155, 0.036, 0.075, 0.075, 0.02, COLOR.glow, 0, 0, 0.785);
    const seg = (bone, L, w, last, nail) => { box(bone, 0, 0, 0, w + 0.008, 0.03, w + 0.012, COLOR.brass); box(bone, 0, -L / 2, 0.006, w - 0.012, L * 0.92, w - 0.012, COLOR.dark); box(bone, 0, -L * 0.54, -0.007, w, L * 0.8, w - 0.008, last ? COLOR.brass : COLOR.green, 0, 0, 0, { cut: nail ? CUT.inlay : 0 }); };
    box("hand" + k, s * 0.1, -0.09, 0.008, 0.075, 0.085, 0.07, COLOR.dark);
    FINGERS.forEach((f, i) => HAND.bones.forEach((l, j) => seg(f + "abc"[j] + k, l * HAND.scale[i], 0.056 - j * 0.004, j === 2, j === 0)));
    HAND.thumb.forEach((l, j) => seg("th" + "abc"[j] + k, l, 0.062 - j * 0.004, j === 2, j === 1));
    // ---- leg
    joint("thigh" + k, 0.15); ring("thigh" + k, tube(-0.128, -0.205, [[0.088, 0.088, 0.088], [0.126, 0.132, 0.132]]), 0, 1, 7, COLOR.brass, 0.03, 0);
    const thigh = tube(-0.25, -1.125, [[0.118, 0.128, 0.128], [0.176, 0.198, 0.188], [0.172, 0.195, 0.18], [0.15, 0.17, 0.155], [0.122, 0.132, 0.122]], 2.6);
    limb("thigh" + k, thigh, [0.02, 0.93], [0.3, 0.44]); ring("thigh" + k, thigh, 0.93, 1, 7, COLOR.brass);
    onSide("thigh" + k, thigh, 0.065, 0.12, 0.66, 0.5); box("thigh" + k, 0, -0.65, 0, 0.07, 1.25, 0.07, COLOR.glow); joint("shin" + k, 0.115);
    const knee = tube(0.15, -0.17, [[0.11, 0.12, 0.1], [0.135, 0.165, 0.12], [0.14, 0.175, 0.12], [0.13, 0.15, 0.12]], 2.4);
    plate("shin" + k, knee, -0.085, 0.085, 0.02, 0.98, { t: 0.05, lift: 0.022, color: COLOR.green, cut: CUT.inlay }); for (const a of [-1, 1]) for (const [c, d, m] of [[0.06, 0.42, COLOR.green], [0.42, 0.54, COLOR.brass], [0.54, 0.94, COLOR.green]]) plate("shin" + k, knee, a > 0 ? 0.088 : -0.25, a > 0 ? 0.25 : -0.088, c, d, { t: 0.045, lift: 0.006, color: m });
    const shin = tube(-0.13, -1.1, [[0.12, 0.13, 0.135], [0.163, 0.165, 0.2], [0.165, 0.162, 0.2], [0.14, 0.142, 0.16], [0.127, 0.127, 0.137]], 2.6);
    limb("shin" + k, shin, [0.02, 0.94], [0.3, 0.46]); ring("shin" + k, shin, 0.94, 1, 7, COLOR.brass); box("shin" + k, 0, -0.64, 0, 0.06, 1.18, 0.06, COLOR.glow);
    // ---- boot: heel, instep and toe cap over a dark sole
    joint("foot" + k, 0.085, 5);
    const boot = (u, v) => { const [w, h, y] = curve([[0.1, 0.075, -0.125], [0.14, 0.135, -0.115], [0.152, 0.145, -0.115], [0.168, 0.1, -0.14], [0.166, 0.066, -0.16], [0.13, 0.04, -0.175]], v), a = 2 * Math.PI * u; return V(w * Math.sin(a), Math.max(y + h * Math.cos(a), -0.205), -0.21 + 0.68 * v); };
    [[0.03, 0.24], [0.27, 0.46], [0.47, 0.66], [0.67, 0.98]].forEach(([a, b], i) => [[-0.31, -0.11], [-0.11, 0.11], [0.11, 0.31]].forEach(([c, d], j) => { if (!(i === 1 && j === 1)) plate("foot" + k, boot, c, d, b, a, { heart: [0, -0.17, -0.21 + 0.34 * (a + b)], t: 0.042, lift: i === 3 ? 0.012 : 0, color: i === 3 ? COLOR.brass : i === 2 ? COLOR.teal : COLOR.green, cut: i === 3 ? 0 : j === 1 ? CUT.screws : CUT.line }); }));
    box("foot" + k, 0, -0.208, 0.12, 0.27, 0.035, 0.62, COLOR.dark); box("foot" + k, 0, -0.2, -0.19, 0.2, 0.05, 0.1, COLOR.dark);
    // ---- the piston behind the calf
    PISTONS.forEach(([n]) => { const L = 0.46; box(n + "S" + k, 0, -L * 0.24, 0, 0.036, L * 0.5, 0.03, COLOR.dark); box(n + "S" + k, 0, -L * 0.48, 0, 0.046, 0.03, 0.038, COLOR.brass); box(n + "S" + k, 0, 0, 0, 0.054, 0.06, 0.05, COLOR.brass); box(n + "R" + k, 0, -L * 0.36, 0, 0.022, L * 0.74, 0.02, COLOR.brass); box(n + "R" + k, 0, 0, 0, 0.054, 0.05, 0.05, COLOR.dark); });
  });
  if (wear) { const from = out.length; wear({ plate, tube, ball, both, out, box, ring, chest, COLOR, CUT, V, BONES }); if (!wear.whole) for (let i = from; i < out.length; i++) out[i].suit = true; }
  for (const b of out) if ([BONES.head, BONES.browL, BONES.browR].includes(b.bone)) { b.p = b.p.map((v) => v * HEAD); b.s = b.s.map((v) => v * HEAD); b.bend = b.bend.map((v, i) => (i === 3 || i === 6 ? v : v * HEAD)); }
  return out;
}
/** The same, all at once. */
export function buildRobot(detail, wear) {
  const work = robotPieces(detail, wear);
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}

/** Cables: from one bone to another, leaving and arriving along a direction. Inner ones show when the chest is open. */
export const CABLES = [];
for (const s of [-1, 1]) {
  const k = s < 0 ? "L" : "R", c = (a, pa, da, b, pb, db, r, color, inner = false) => CABLES.push({ a: BONES[a], pa, da, b: BONES[b], pb, db, r, color, inner });
  c("chest", [s * 0.17, 0.05, 0.1], [s * 0.03, -0.2, 0.05], "pelvis", [s * 0.19, 0.14, 0.09], [s * 0.05, 0.2, 0.05], 0.024, COLOR.dark);
  c("chest", [s * 0.14, 0.05, -0.12], [s * 0.05, -0.2, -0.06], "pelvis", [s * 0.17, 0.14, -0.12], [s * 0.05, 0.2, -0.06], 0.024, COLOR.brass);
  c("chest", [s * 0.13, 0.98, -0.13], [0, 0.16, -0.05], "head", [s * 0.12, 0.1, -0.2], [0, -0.14, -0.05], 0.022, COLOR.dark);
  c("chest", [s * 0.26, 0.42, 0.12], [s * 0.05, -0.2, 0.14], "chest", [s * 0.09, 0.03, 0.05], [s * 0.06, 0.14, 0.13], 0.02, COLOR.brass, true);
  c("chest", [s * 0.33, 0.46, 0.07], [s * 0.05, -0.2, 0.1], "chest", [s * 0.14, 0.03, 0.02], [s * 0.1, 0.12, 0.1], 0.02, COLOR.dark, true);
  c("chest", [s * 0.2, 0.86, 0.02], [s * 0.1, 0.1, 0.12], "chest", [s * 0.42, 0.7, 0.0], [s * 0.02, 0.14, 0.14], 0.018, COLOR.brass, true);
  c("thigh" + k, [s * 0.05, -0.98, -0.14], [0, -0.14, -0.06], "shin" + k, [s * 0.05, -0.26, -0.17], [0, 0.14, -0.05], 0.02, COLOR.dark);
}
