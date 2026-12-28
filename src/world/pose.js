// Where every bone is, moment by moment. The body moves first, and the limbs reach to follow it.
import { Matrix4, Quaternion, Vector3 } from "three";
import { BODY, BONES, BONE_COUNT, CHEST, FINGERS, HAND, HEAD, PISTONS } from "./robot.js";

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
export const turn = (x = 0, y = 0, z = 0) => new Quaternion().setFromAxisAngle(Y, y).multiply(new Quaternion().setFromAxisAngle(X, x)).multiply(new Quaternion().setFromAxisAngle(Z, z));
const basis = new Matrix4();
/** A bone that points along `down`, with its front turned toward `front`. */
export const aim = (down, front) => {
  const y = down.clone().normalize().negate(), z = front.clone().addScaledVector(y, -front.dot(y)).normalize(), x = y.clone().cross(z);
  return new Quaternion().setFromRotationMatrix(basis.makeBasis(x, y, z));
};
/** Two bones that reach from `a` to `b`, with the middle joint pushed toward `pole`. */
export const reach = (a, b, l1, l2, pole) => {
  const d = b.clone().sub(a), L = Math.min(d.length(), (l1 + l2) * 0.995); d.normalize();
  const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  const mid = a.clone().addScaledVector(d, l1 * c).addScaledVector(side, l1 * Math.sqrt(Math.max(0, 1 - c * c)));
  return { mid, end: a.clone().addScaledVector(d, L) };
};
/** Keeps a direction within an angle of another one: how far a wrist can bend. */
const within = (v, axis, most) => { const c = v.dot(axis); if (c >= Math.cos(most)) return v; const side = v.clone().addScaledVector(axis, -c); if (side.lengthSq() < 1e-6) side.set(0, 0, 1).addScaledVector(axis, -axis.z); return axis.clone().multiplyScalar(Math.cos(most)).addScaledVector(side.normalize(), Math.sin(most)); };
const FOLD = 1.07, WRIST = 1.0;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t), smooth = (a, b, v) => ease(Math.min(Math.max((v - a) / (b - a), 0), 1));

/** How far the planet in the chest comes out when it beats. */
export const BEAT = 1.45;
export const PHONE = { w: 2.2, h: 3.9, d: 0.26, x: 0, y: 2.46, z: 0.66 };

/**
 * What a hand is doing, as 19 numbers: place, direction of the fingers, where the palm faces, where the elbow goes,
 * how far each finger is curled, the thumb's curl and swing, and the spread. d is -1 for the left hand, 1 for the right.
 */
const hand = (p, down, palm, pole, curl, thumb = [0.3, 0.7], spread = 0.08) => [...p, ...down, ...palm, ...pole, ...(Array.isArray(curl) ? curl : [curl, curl, curl, curl]), ...thumb, spread];
const drift = (t, i) => 0.05 * Math.sin(t * 1.1 + i * 0.9);
export const GESTURES = {
  ready: (d) => hand([d * (PHONE.w / 2 + 0.6), PHONE.y + 0.86, PHONE.z + 0.049], [-d * 0.222, 0.12, 1], [-d, -0.035, 0.352], [d, -0.35, -0.35], 0.14, [0.1, 0.7], 0.05),
  offer: (d, t, s) => hand([d * 1.12 + s.lookX * 0.06, 3.02 + Math.sin(t * 1.5 + 0.7) * 0.012 + s.lookY * 0.06, 0.72], [d * 0.42, 0.26, 0.86], [-d * 0.18, 1, -0.12], [d * 0.5, -0.7, -0.6], [0, 1, 2, 3].map((i) => 0.16 + 0.05 * i + drift(t, i)), [0.15, 0.8], 0.11),
  hang: (d, t) => hand([d * 1.2, 2.28 + Math.sin(t * 1.5 + 0.7) * 0.012, 0.16], [d * 0.05, -1, 0.14], [-d * 0.9, 0.05, 0.45], [d * 0.55, 0, -1], [0, 1, 2, 3].map((i) => 0.28 + 0.06 * i + drift(t, i)), [0.35, 0.45], 0.04),
  wave: (d, t) => { const a = Math.sin(t * 9) * 0.32; return hand([d * 1.28 + a * 0.12, 4.26, 0.5], [d * 0.2 + a, 1, 0.05], [0, 0.05, 1], [d * 0.9, -0.5, -0.4], 0.07, [0.1, 0.85], 0.15); },
  count: (d, t, s) => { const n = s.number; return hand([d * 1.22, 3.98, 0.82], [d * 0.12, 1, 0.06], [-d * 0.05, 0.02, 1], [d * 0.9, -0.7, -0.4], [0, 1, 2, 3].map((i) => (n > 4 || i < n ? 0.05 : 1.5)), n > 4 ? [0.05, 0.9] : [1.0, -0.2], n > 1 ? 0.14 : 0.03); },
  point: (d, t, s) => { const o = V(d * 0.75, 4.1, 0.1), v = V(...s.target).sub(o), L = Math.min(v.length(), 1.55); v.normalize(); const p = o.clone().addScaledVector(v, L); return hand([p.x, p.y, p.z], [v.x, v.y, v.z], [0, -0.9, -0.2], [d * 0.7, -0.7, -0.2], [0.02, 1.45, 1.5, 1.5], [0.8, 0.1], 0.02); },
  pinch: (d, t) => hand([d * 0.72, 3.72, 1.0], [-d * 0.1, 0.86, 0.5], [-d * 0.62, -0.1, 0.78], [d * 0.8, -0.8, -0.3], [0.86 + 0.05 * Math.sin(t * 6), 0.42, 0.3, 0.2], [0.72, 0.02], 0.12),
  show: (d, t) => hand([d * 1.3, 2.98 + Math.sin(t * 1.4) * 0.014, 0.62], [d * 0.5, 0.05, 0.85], [-d * 0.25, 0.9, 0.35], [d * 0.7, -0.6, -0.5], [0, 1, 2, 3].map((i) => 0.12 + 0.05 * i + drift(t, i)), [0.1, 0.85], 0.13),
  cheer: (d, t) => hand([d * 1.22, 4.95 + 0.08 * Math.sin(t * 11), 0.3], [d * 0.25, 1, 0], [0, 0, 1], [d, -0.2, -0.3], 1.45, [0.9, 0.1], 0.02),
  think: (d, t) => hand([d * 0.26, 4.18 + 0.01 * Math.sin(t * 2), 0.8], [-d * 0.35, 0.9, 0.1], [0, -0.1, -1], [d * 0.7, -1, 0.1], [0.35, 1.2, 1.35, 1.4], [0.2, 0.7], 0.04),
  hail: (d, t) => hand([d * 1.7, 3.95 + 0.06 * Math.sin(t * 9), 0.42], [d * 0.45, 1, 0.1], [0, 0.1, 1], [d, -1, -0.1], 0.1, [0.1, 0.85], 0.15),
  fist: (d, t) => hand([d * 1.22, 2.5 + 0.01 * Math.sin(t * 1.5), 0.42], [d * 0.05, -0.8, 0.6], [-d, 0, 0.1], [d * 0.9, -0.5, -0.6], 1.45, [0.9, 0.1], 0.02),
  look: (d, t) => { const r = Math.sin(t * 1.3) * 0.5; return hand([d * 0.5, 3.66, 1.05], [d * 0.12, 0.94, 0.3], [-d * 0.5 * r, 0.25, -1], [d * 0.8, -0.8, -0.3], [0, 1, 2, 3].map((i) => 0.45 + 0.4 * Math.sin(t * 3.2 - i * 0.6)), [0.4 + 0.2 * Math.sin(t * 3.2), 0.5], 0.1); },
  suit: (d, t) => hand([d * 1.52, 2.62 + Math.sin(t * 1.5 + 0.7) * 0.012, 0.12], [d * 0.5, -0.85, 0.1], [-d * 0.85, -0.5, 0.1], [d * 0.6, 0, -1], 0.22, [0.2, 0.7], 0.12),
  stride: (d, t, s) => { const w = -d * s.root.stride, f = Math.max(w, 0); return hand([d * 1.02, 2.36 + 0.34 * f + 0.06 * Math.abs(w), 0.1 + 0.62 * w], [d * 0.03, -1 + 0.75 * f, 0.12 + 0.75 * f], [-d * 0.95, 0, 0.25], [d * 0.5, 0, -1], [0, 1, 2, 3].map((i) => 0.42 + 0.06 * i), [0.4, 0.4], 0.03); },
  pat: (d, t, s) => { const [x, y, z, nx, ny, nz, up] = s.target, k = 0.05 + 0.05 * Math.sin(t * 13); return hand([d * x + d * nx * k, y + ny * k + 0.1 * (1 - Math.abs(ny)), z + nz * k], up ? [-d * 0.22, 1, -0.05] : ny > 0.5 ? [-d * 0.55, 0.12, 0.35] : [-d * 0.12, -1, 0.1], [-d * nx, -ny, -nz], [d * 0.95, -0.35, -0.3], [0.12, 0.14, 0.14, 0.12], [0.15, 0.7], 0.05); },
  // the palm stays beside the phone, the fingers come round its edge, and nothing touches it
  grip: (d) => hand([d * (PHONE.w / 2 + 0.243), PHONE.y + 0.86, PHONE.z + 0.049], [-d * 0.222, 0.12, 1], [-d, -0.035, 0.352], [d, -0.35, -0.35], 1.3, [0.353, -0.207], 0.02),
};

/** state: time, lookX, lookY (-1 to 1), hold (0 standing, 1 holding the phone), lean, joy, brow, open (the chest), spin (the core), yaw, hands. beat, swell and kick: the planet in the open chest beats like a heart */
export function solvePose(s, out) {
  const set = (name, p, q) => out.set([p.x, p.y, p.z, 0, q.x, q.y, q.z, q.w], BONES[name] * 8), B = {}, keep = (name, p, q) => { B[name] = [p, q]; set(name, p, q); };
  const { time: t, lookX, lookY, hold, open } = s, h = ease(hold), root = s.root, stand = (1 - h) * (root ? root.rest : 1);
  const breath = Math.sin(t * 1.5), sway = Math.sin(t * 0.43) * 0.6 + Math.sin(t * 0.27 + 1) * 0.4;

  // sitting down: k runs from 0, standing, to 1, seated. dz: how far in front of its own spot it stands
  const SIT = s.sit ?? null, SK = SIT ? SIT.k ?? 1 : 0, both = (a, b) => (SK >= 1 ? b : a.lerp(b, SK)), upright = V((0.12 + 0.05 * sway) * stand, BODY.hip - 0.035 + 0.008 * breath, -0.02 + (SIT?.dz ?? 0) - 0.22 * (s.bow ?? 0) - 0.05 * (s.kick ?? 0));
  const pelvis = SIT ? both(upright, V(SIT.x ?? 0, SIT.y + 0.006 * breath, SIT.z ?? 0)) : upright;
  const spin = (a, b) => (SK >= 1 ? b() : SK <= 0 ? a() : a().slerp(b(), SK));
  const qp = spin(() => turn(0.02, (-0.26 + lookX * 0.1) * stand * (1 - 0.7 * open), (-0.075 - 0.03 * sway) * stand), () => turn(SIT.back ?? -0.06, SIT.turn ?? 0, 0));
  if (root) { pelvis.x += root.sway * 0.075; qp.multiply(turn(0, 0, root.sway * 0.045)); }
  // on the stairs the hips sink until both feet can be reached
  const foot = (k, d) => (SIT ? SIT[k] : root ? root[k] : { x: d < 0 ? -0.4 : 0.42, y: 0, z: d < 0 ? 0.37 : -0.14, yaw: d < 0 ? -0.22 : 0.42, pitch: 0 });
  if (root) { pelvis.y -= 0.05 * (1 - root.rest) + root.land * 0.75; let low = 0; for (const [k, d] of [["L", -1], ["R", 1]]) { const f = foot(k, d), p = V(d * BODY.hipX, -0.02, 0).applyQuaternion(qp).add(pelvis), flat = (p.x - f.x) ** 2 + (p.z - f.z) ** 2, r = 2.52; low = Math.max(low, p.y - (f.y + BODY.ankle + Math.sqrt(Math.max(0.2, r * r - flat)))); } pelvis.y -= low; }
  const chest = pelvis.clone().add(V(0, BODY.waist, 0).applyQuaternion(qp));
  const qc = spin(() => turn((root ? 0.1 * (1 - root.rest) + root.land * 0.5 : 0) - 0.03 - 0.012 * breath - lookY * 0.05 + 0.1 * h - 0.05 * open - 0.045 * (s.kick ?? 0) + (s.bow ?? 0), (0.06 + (s.twist ?? 0) + lookX * 0.24 * (1 - 0.5 * open)) * mix(1, 0.4, h), (0.075 + 0.03 * sway) * stand + s.lean * 0.05 - (s.tip ?? 0) * 0.17), () => turn((SIT.bow ?? 0) - 0.012 * breath, (SIT.turn ?? 0) + (SIT.twist ?? 0), SIT.side ?? 0)); if (SIT?.tip) qc.multiply(turn(SIT.tip, 0, 0));
  const neck = chest.clone().add(V(0, BODY.neck, 0).applyQuaternion(qc));
  const tilt = 0.09 * Math.sin(t * 0.31) * stand + s.lean * 0.16, down = mix(0, 0.22, h);
  const HD = SIT?.head ?? null; const qn = spin(() => turn(-0.05 - lookY * 0.12 + down * 0.4 + (s.bow ?? 0) * 0.95, lookX * 0.35 + (s.twist ?? 0) * 0.6, tilt * 0.4), () => turn(HD[0] * 0.4, (SIT.turn ?? 0) + (SIT.twist ?? 0) * 0.7 + HD[1] * 0.4, HD[2] * 0.4));
  const head = neck.clone().add(V(0, BODY.headUp, 0).applyQuaternion(qn));
  const qh = spin(() => turn(0.02 - lookY * 0.3 + down - 0.05 * s.joy + (s.bow ?? 0) * 0.9, lookX * 0.62 + (s.twist ?? 0) * 0.2, tilt), () => turn(HD[0], (SIT.turn ?? 0) + (SIT.twist ?? 0) * 0.7 + HD[1], HD[2]));
  keep("pelvis", pelvis, qp); keep("chest", chest, qc); keep("neck", neck, qn); keep("head", head, qh);
  for (const [k, d, i] of [["L", -1, 0], ["R", 1, 2]]) set("brow" + k, head.clone().add(V(d * 0.175, 0.735 + s.brow[i] - s.blink * 0.03, 0.335).multiplyScalar(HEAD).applyQuaternion(qh)), qh.clone().multiply(turn(0, 0, d * s.brow[i + 1])));

  // the chest's own machinery
  const inChest = (x, y, z) => V(x, y, z).applyQuaternion(qc).add(chest), slide = smooth(0, 0.42, open), beat = s.beat ?? 0, swing = smooth(0.26, 1, open) * 1.92 + 0.13 * (s.kick ?? 0);
  for (const [k, d] of [["L", -1], ["R", 1]]) { const c = CHEST.hinge; set("door" + k, inChest(d * c[0], c[1], c[2]), qc.clone().multiply(turn(0, d * swing, 0))); const g = CHEST.gear; set("gear" + k, inChest(d * g[0], g[1], g[2]), qc.clone().multiply(turn(0, 0, d * s.spin * 2.1))); }
  { const c = CHEST.badge, o = CHEST.core, z = o[2] + 0.1 * open + 0.16 * smooth(0.5, 1, open) + BEAT * beat, tilt = smooth(0.55, 1, open); set("badge", inChest(c[0], c[1] - 0.69 * slide, c[2] + 0.11 * Math.sin(slide * 3.14159) + 0.02 * slide + 0.3 * (s.badge ?? 0)), qc.clone().multiply(turn(-0.16 * slide, 0, 0)));
    set("core", inChest(o[0], o[1], z), qc.clone().multiply(turn(0.25, s.spin, 0.12))); set("ringA", inChest(o[0], o[1], z), qc.clone().multiply(turn(0, 0, 0.34 * tilt)).multiply(turn(-1.12 * tilt + 0.1 * Math.sin(t * 0.8) * open, 0, s.spin * 0.7))); /* open, the ring lies around the ball like that of a planet */ out[BONES.core * 8 + 3] = out[BONES.ringA * 8 + 3] = s.swell ?? 0; set("ringB", inChest(o[0], o[1], o[2] + 0.05 * open + 0.005), qc.clone().multiply(turn(0, 0, -s.spin * 0.45))); }

  for (const [k, d] of [["L", -1], ["R", 1]]) {
    const shoulder = chest.clone().add(V(d * BODY.shoulderX, BODY.shoulderY, 0).applyQuaternion(qc)), a = s.hands[k];
    const to = V(a[0], a[1], a[2] + (SIT?.dz ?? 0) * (1 - SK)).sub(shoulder); if (to.length() < FOLD) to.setLength(FOLD); // the elbow never folds so far that the arm meets the forearm
    const { mid, end } = reach(shoulder, to.add(shoulder), BODY.arm, BODY.fore, V(a[9], a[10], a[11])), along = end.clone().sub(mid).normalize(), palm = V(a[6], a[7], a[8]), qHand = aim(within(V(a[3], a[4], a[5]).normalize(), along, WRIST), palm);
    keep("arm" + k, shoulder, aim(mid.clone().sub(shoulder), V(0, 0.2, 1))); const lower = end.clone().sub(mid); keep("fore" + k, mid, aim(lower, V(-d * 0.25, 0.3, 0.9).lerp(palm, 0.25))); set("hand" + k, end, qHand);
    FINGERS.forEach((f, i) => {
      let p = end.clone().add(V(-d * HAND.x[i], HAND.y[i], -0.008).applyQuaternion(qHand)), q = qHand.clone().multiply(turn(-a[12 + i], 0, -d * (i - 1.5) * a[18] * 1.1));
      HAND.bones.forEach((l, j) => { if (j) q = q.clone().multiply(turn(-a[12 + i] * (j === 1 ? 1.05 : 0.7), 0, 0)); set(f + "abc"[j] + k, p, q); p = p.clone().add(V(0, -l * HAND.scale[i], 0).applyQuaternion(q)); });
    });
    let p = end.clone().add(V(d * 0.106, -0.09, 0.012).applyQuaternion(qHand)), q = qHand.clone().multiply(turn(-0.3 - a[16] * 0.55, d * (0.5 - a[17]) * 0.9, d * (0.12 + a[17] * 0.8)));
    HAND.thumb.forEach((l, j) => { if (j) q = q.clone().multiply(turn(-a[16] * 0.8, 0, -d * 0.12)); set("th" + "abc"[j] + k, p, q); p = p.clone().add(V(0, -l, 0).applyQuaternion(q)); });

    const hip = pelvis.clone().add(V(d * BODY.hipX, -0.02 - 0.03 * SK, 0.012 * SK).applyQuaternion(qp)), at = foot(k, d), ankle = V(at.x, at.y + BODY.ankle, at.z), toe = at.yaw;
    const leg = reach(hip, ankle, BODY.thigh, BODY.shin, V(d * 0.25, 0, 1)), f = V(Math.sin(toe), 0, Math.cos(toe));
    keep("thigh" + k, hip, aim(leg.mid.clone().sub(hip), f)); { // the hip plates hang from a hinge, and swing half as far as the thigh does
      const q = qp.clone().slerp(B["thigh" + k][1], 0.62); set("hip" + k, V(d * 0.22, 0.15, 0).applyQuaternion(qp).add(pelvis), q); }
    keep("shin" + k, leg.mid, aim(ankle.clone().sub(leg.mid), f)); keep("foot" + k, ankle, turn(at.pitch, toe, 0));
    for (const [n, from, pa, to, pb] of PISTONS) { const [A, qa] = B[from + k], [C, qb] = B[to + k], a0 = V(...pa).applyQuaternion(qa).add(A), b0 = V(...pb).applyQuaternion(qb).add(C), v = b0.clone().sub(a0), fr = V(0, 0, -1).applyQuaternion(qa); set(n + "S" + k, a0, aim(v, fr)); set(n + "R" + k, b0, aim(v.negate(), fr)); }
  }
  // turning on the spot: the whole robot at once
  const yaw = s.yaw + (root?.yaw ?? 0) + (SIT?.yaw ?? 0), ry = root?.y ?? 0, rz = root?.z ?? 0;
  if (Math.abs(yaw) > 1e-4 || ry || rz) {
    const q = turn(0, yaw, 0), p = V(), r = new Quaternion(), lift = V(0, ry, rz);
    for (let i = 0; i < BONE_COUNT; i++) { const o = i * 8; p.fromArray(out, o).applyQuaternion(q).add(lift).toArray(out, o); r.fromArray(out, o + 4).premultiply(q).toArray(out, o + 4); }
    head.applyQuaternion(q).add(lift); qh.premultiply(q); chest.applyQuaternion(q).add(lift); qc.premultiply(q);
  }
  return { head, qh, chest, qc };
}
export const POSE_SIZE = BONE_COUNT * 8;
