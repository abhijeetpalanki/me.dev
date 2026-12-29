// Contact: the robot in its black jacket holds a sheet of paper, and visitors write on it. This file is the 3D side; note-guide.ts is the page.
// It opens the same way from every page: a paper plane flies in, the robot catches it and it unfolds into a blank sheet. After a note is thrown, gold points gather into the next one.
import { TYPE } from "./type.js";
import * as THREE from "three";
import { GESTURES } from "./pose.js";
import { FACES, LOOK } from "./scene.js";
import { Sheet } from "./sheet.js";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Quat = THREE.Quaternion, clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), TAN = Math.tan((26 * Math.PI) / 360);
const frame = (nose, top) => { const y = nose.clone().normalize(), z = top.clone().addScaledVector(y, -top.dot(y)).normalize(), x = y.clone().cross(z); return new Quat().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
if (!FACES.soft) Object.defineProperty(FACES, "soft", { value: { mouth: [0.55, 0.15, 0, 0], brow: [0.03, 0.03, 0.03, 0.03] }, configurable: true });

// How a hand holds the paper, worked out in the hand's own space: the plane pinched from below, and the sheet by its edge. v: fingers and thumb, R and at: where the paper is in the hand.
const PLANE = { v: [1.0232428463820826, 1.0678121848115683, 1.0691032054045873, 1.0310742030024223, 1.1679528304535776, 1.0594590331115175, 0.09981585714505913], R: [-0.0031885149458800166, -0.003128578454429376, 0.704057550060035, -0.7101288696939138], at: [-0.023314339705280164, -0.1966015732411672, 0.08359759024859297], low: -0.051, K: 1.02 };
const PAGE = { v: [0.7801916652592107, 0.8286562019962921, 0.8148244103882661, 0.7461029964624615, 0.6, -0.294516782055907, 0.0951951422307896], R: [-0.028164739531107486, -0.02792001316284487, 0.7101914101411766, -0.7028907321012409], at: [0.04318213412400647, -0.28347093109994503, 0.09800141388785462], K: 1.1 };
const fist = (v, open) => [v[0] * (1 - open), v[1] * (1 - open), v[2] * (1 - open), v[3] * (1 - open), v[4] * (1 - open), v[5] + 0.3 * open, v[6] + 0.08 * open];
const turned = (g, Q) => { const q = Q.clone().multiply(new Quat(...g.R).invert()); return { q, dn: V(0, -1, 0).applyQuaternion(q), pm: V(0, 0, 1).applyQuaternion(q) }; };
/** The left hand with the plane in it. E is the wrist, Q the way the plane points. */
const pinch = (E, Q, open = 0, below = 0, side = 0, pole = [-1, -0.5, -0.2]) => { const { dn, pm } = turned(PLANE, Q), o = V(side, 0, -below).applyQuaternion(Q); return [E.x + o.x, E.y + o.y, E.z + o.z, dn.x, dn.y, dn.z, pm.x, pm.y, pm.z, ...pole, ...fist(PLANE.v, open)]; };
const planeIn = (E, Q) => V(...PLANE.at).applyQuaternion(turned(PLANE, Q).q).add(E).sub(V(0, PLANE.low, 0).applyQuaternion(Q));
/** The sheet as it is held up to read: a little back, so the light falls on it. */
export const SHEET = { p: V(0, 3.35, 1.62), q: frame(V(0, 1, -0.16), V(0, 0.16, 1)), k: PAGE.K, w: 2 * 0.68 * PAGE.K, h: 1.76 * PAGE.K };
const EDGE = SHEET.q.clone().invert().multiply(frame(V(0, -1, 0.16), V(1, 0, 0)));
/** A hand on the edge of the sheet. d is -1 for the left. out: how far beside the edge it waits. */
const onEdge = (d, S, open = 0, out = 0, fore = 0) => {
  const C = d < 0 ? S.p : V(-S.p.x, S.p.y, S.p.z), Q = d < 0 ? S.q : new Quat(S.q.x, -S.q.y, -S.q.z, S.q.w), { q, dn, pm } = turned(PAGE, Q.clone().multiply(EDGE)), E = V(-0.68 * S.k - out, -0.05, fore).applyQuaternion(Q).add(C).sub(V(...PAGE.at).applyQuaternion(q));
  return [-d * E.x, E.y, E.z, -d * dn.x, dn.y, dn.z, -d * pm.x, pm.y, pm.z, d * 0.9, -0.7, -0.2, ...fist(PAGE.v, open)];
};
const hand = (d, p, down, palm, pole, curl, thumb, spread) => [d * p[0], p[1], p[2], d * down[0], down[1], down[2], d * palm[0], palm[1], palm[2], d * pole[0], pole[1], pole[2], ...curl, ...thumb, spread];
const aside = (d, t) => hand(d, [1.24, 2.4 + 0.01 * Math.sin(t * 1.5), 0.2], [0.1, -1, 0.14], [-0.9, 0.05, 0.45], [0.55, 0, -1], [0.28, 0.34, 0.4, 0.46], [0.35, 0.45], 0.05);
const upHigh = (d) => hand(d, [1.3, 4.1, 0.75], [0.2, 0.95, 0.2], [-0.45, 0, 0.9], [0.9, -0.6, -0.3], [0.12, 0.14, 0.18, 0.22], [0.1, 0.85], 0.16);
// the bow tie: the hand comes round the side of the sheet, takes one wing between finger and thumb, and gives it two small tugs
const TIE = { by: [0.92, 4.02, 1.16], at: [0.6, 4.436, 0.862] };
const toTie = (d, tug = 0) => hand(d, [TIE.at[0] + 0.05 * tug, TIE.at[1], TIE.at[2]], [-0.636, 0.382, -0.615], [-0.182, -0.092, -0.291], [0.9, -0.684, -0.235], [0.42, 0.62, 0.8, 0.95], [0.35, 0.25], 0.03);
const nearTie = (d) => hand(d, [1.155, 4.137, 0.952], [-0.747, 0.923, 0.54], [-0.887, 0.042, -0.368], [0.9, -0.44, 0.175], [0.2, 0.26, 0.32, 0.4], [0.2, 0.6], 0.06);

/** The width in pixels that the whole form needs. */
const FULL = 300;
/** How much faster the plane comes, is caught and unfolds when someone jumps here from the menu. */
const QUICK = 2.7;
const AT = V(-1.44, 3.98, 1.42), QH = frame(V(0.85, 0.28, 0.45), V(-0.15, 0.95, 0.28));
const BACK = { E: V(-1.4, 4.1, 1.0), Q: frame(V(0.7, 0.42, 0.22), V(-0.3, 0.9, 0.2)) }, GO = { E: V(-1.44, 4.06, 1.87), Q: frame(V(0.56, 0.24, 0.6), V(-0.12, 0.97, 0)) };
const FLOAT = { p: V(0, 3.5, 2.02), q: SHEET.q, k: PAGE.K };

/** Gold points that gather into the sheet, or that it leaves behind. They keep to the free air around the robot. */
class Motes {
  constructor(stage, n = 900) {
    this.n = n; this.mode = "off"; this.t = 0; this.show = 0; let r = 77; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, g = new THREE.BufferGeometry(); this.P = new Float32Array(n * 3); this.L = new Float32Array(n * 2); this.R = Float32Array.from({ length: n * 6 }, rnd);
    g.setAttribute("position", (this.aP = new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage))); g.setAttribute("aLook", (this.aL = new THREE.BufferAttribute(this.L, 2).setUsage(THREE.DynamicDrawUsage)));
    this.mesh = new THREE.Points(g, stage.material("attribute vec2 aLook; uniform vec2 uDot; varying float vG; void main(){ vG=aLook.y; vec4 q=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=max(aLook.x*uDot.x/-q.z,1.6); }",
      "precision highp float; varying float vG; void main(){ float d=length(gl_PointCoord-.5)*2.; float core=(1.-smoothstep(.25,.55,d)), halo=max(0.,1.-d); vec3 c=mix(vec3(1.,.60,.20),vec3(1.,.93,.74),clamp(vG*.55,0.,1.)); gl_FragColor=vec4(c*(core*(.62+.6*vG)+halo*halo*.30*(.5+vG))*min(vG*3.,1.),1.); }", { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, { uDot: { value: stage.dot } })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.visible = false; stage.world.add(this.mesh); this.v = V();
  }
  /** Where a point belongs on the sheet: most on its edge, the others spread over it. */
  spot(i, S, out) { const R = this.R, j = i * 6, W = 0.68, H = 0.88, e = R[j + 1]; if (i % 10 < 6) { let d = R[j] * 4 * (W + H); const w = 2 * W, h = 2 * H; out.set(...(d < w ? [d - W, H] : (d -= w) < h ? [W, H - d] : (d -= h) < w ? [W - d, -H] : [-W, d - w - H]), 0.012 * e); } else out.set((R[j] * 2 - 1) * W, (e * 2 - 1) * H, 0.01); return out.multiplyScalar(S.k).applyQuaternion(S.q).add(S.p); }
  gather() { if (this.mode === "gather") return; this.mode = "gather"; this.t = 0; this.fade = 1; }
  scatter() { this.mode = "scatter"; this.t = 0; this.fade = 1; }
  off() { this.mode = "off"; this.mesh.visible = false; }
  step(dt, S) {
    if (this.mode === "off") return; this.t += dt; this.mesh.visible = true; const { n, P, L, R, v, t } = this, gather = this.mode === "gather"; if (!gather && t > 1.1) return this.off();
    for (let i = 0; i < n; i++) {
      const j = i * 6; this.spot(i, S, v); let glow = 0.55 + 0.5 * R[j + 5], size = 0.032 + 0.022 * R[j + 4];
      if (gather) { const e = sm(0, 1, (t - 0.5 * R[j + 2]) / 0.95), a1 = Math.atan2(v.x, v.z), r1 = Math.hypot(v.x, v.z), a0 = a1 + (R[j + 3] < 0.5 ? -1 : 1) * (1.2 + 2.2 * R[j + 4]), r0 = 2.55 + 0.6 * R[j + 5], y0 = 0.1 + 5.6 * R[j + 2], a = a0 + (a1 - a0) * sm(0, 0.68, e), r = r0 + (r1 - r0) * sm(0.55, 1, e), y = y0 + (v.y - y0) * e + 0.25 * Math.sin(Math.PI * e); if (e < 1) v.set(Math.sin(a) * r, y, Math.cos(a) * r); glow *= sm(0, 0.18, t - 0.5 * R[j + 2] + 0.1) * (1 + 0.8 * Math.sin(Math.PI * e)); }
      else { const e = t / 1.1; v.x += (R[j + 2] - 0.5) * 1.5 * e; v.y += (R[j + 3] - 0.35) * 1.2 * e; v.z += 0.15 * e + R[j + 4] * 0.9 * e; glow *= (1 - e) ** 1.4 * 1.5; }
      v.toArray(P, i * 3); L[i * 2] = size; L[i * 2 + 1] = glow * this.fade;
    }
    this.aP.needsUpdate = this.aL.needsUpdate = true; if (this.fade < 0.01) this.off();
  }
}

export class Contact {
  constructor(stage, { calm = false } = {}) {
    this.s = stage; this.calm = calm; this.on = false; this.mode = "off"; this.h = { L: [], R: [] }; this.tr = { L: null, R: null }; this.cues = []; this.clock = 0; this.cam = 0; this.camGoal = 0; this.foot = 100; this.bottom = null; this.lift = 0; this.short = false; this.bowed = -9; this.noddedAt = -9; this.lean = 0; this.look = { x: 0, y: 0 }; this.writing = false; this.ppu = null;
    this.words = []; this.steady = false; this.sheet = new Sheet(stage, "Contact me"); this.blank(); this.motes = new Motes(stage); this.alpha = 0; this.alphaGoal = 0; this.S = { p: SHEET.p.clone(), q: SHEET.q.clone(), k: SHEET.k, f: 0 }; this.way = null; this.folding = null;
    GESTURES.cNow = (d) => this.h[d < 0 ? "L" : "R"];
  }
  /** The light of this part of the site, the same as About's. */
  mood(w) { const U = this.s.uniforms, to = { uBackA: [0.05, 0.04, 0.031], uBackB: [0.008, 0.0075, 0.0075], uAir: [0.05, 0.048, 0.046] }; for (const k in to) U[k].value.set(...to[k].map((v, i) => LOOK[k][i] + (v - LOOK[k][i]) * w)); this.warm = w; }

  // ---------- the parts of a move
  /** A hand goes somewhere. to may move by itself. by: how far round it goes on the way. */
  move(k, to, sec, { wait = 0, by = [0, 0, 0] } = {}) { this.tr[k] = { from: null, to, sec, t: -wait, by }; }
  stepHands(dt) { for (const k of ["L", "R"]) { const m = this.tr[k], h = this.h[k]; if (!m) continue; m.t += dt; if (m.t <= 0) continue; m.from ??= [...h]; const u = clamp(m.t / m.sec), e = u * u * (3 - 2 * u), to = m.to(), b = Math.sin(Math.PI * e); for (let i = 0; i < 19; i++) h[i] = m.from[i] + (to[i] - m.from[i]) * e + (i < 3 ? m.by[i] * b : 0); } }
  /** The sheet goes somewhere: to() gives place, turn and size. */
  send_(to, sec, path = null, late = 0) { const S = this.S; this.way = { from: { p: S.p.clone(), q: S.q.clone(), k: S.k }, to, sec, t: 0, path, late }; }
  fold(to, sec) { this.folding = { from: this.S.f, to, sec, t: 0 }; }
  stepSheet(dt) {
    const S = this.S, w = this.way, f = this.folding;
    if (w) { w.t += dt; const u = clamp(w.t / w.sec), e = w.path ? u : u * u * (3 - 2 * u); if (w.path) { w.path(u, S); } else { const T = w.to(); S.p.lerpVectors(w.from.p, T.p, e); S.q.copy(w.from.q).slerp(T.q, w.late ? sm(w.late, 1, u) : e); S.k = w.from.k + (T.k - w.from.k) * e; } }
    if (f) { f.t += dt; S.f = f.from + (f.to - f.from) * clamp(f.t / f.sec); if (f.t >= f.sec) this.folding = null; }
    this.alpha = clamp(this.alpha + Math.sign(this.alphaGoal - this.alpha) * dt / 0.4, Math.min(this.alpha, this.alphaGoal), Math.max(this.alpha, this.alphaGoal)); const sh = this.sheet; if (this.alpha <= 0) { sh.mode = "away"; sh.mesh.visible = false; return; }
    sh.mode = "held"; sh.mesh.visible = true; sh.p.copy(S.p); sh.q.copy(S.q); sh.k = S.k; sh.fold = S.f; sh.step(); sh.mesh.material.uniforms.uK.value = this.alpha;
  }
  play(list) { this.cues = list; this.clock = 0; }
  held() { const t = this.clock - this.caught, b = this.caught > 0 ? Math.exp(-5 * t) * Math.sin(13 * t) : 0; return { E: AT.clone().add(V(0.09 * b, -0.05 * b, 0.02 * b)), Q: QH }; }
  inHand(H) { return { p: planeIn(H.E, H.Q), q: H.Q, k: PLANE.K }; }
  /** Along a path the nose leads and the wings stay level, with a lean into each turn. */
  fly(points, end, ease, late = 0.75) { const curve = new THREE.CatmullRomCurve3(points, false, "centripetal"), q = new Quat(), q0 = this.S.q.clone(), first = !!end.first; return (u, S) => { const f = ease(u), d = curve.getTangentAt(f), n = curve.getTangentAt(Math.min(1, f + 0.05)), side = d.clone().cross(V(0, 1, 0)).normalize(), lean = clamp(n.sub(d).dot(side) * 1.5, -0.5, 0.5); curve.getPointAt(f, S.p); q.copy(frame(d, V(0, 1, 0).addScaledVector(side, lean))); if (first) S.q.copy(q0).slerp(q, sm(0.2, 0.5, u)); else S.q.copy(q).slerp(end.q, sm(late, 1, u)); S.k = PLANE.K; }; }

  // ---------- in and out
  /** quick: the robot stands there already, so everything goes faster, and the hand is up before the plane comes. */
  open(quick = false) {
    const now = this.calm; // without motion the sheet is simply there, open
    const s = this.s; this.writing = false; this.ppu = null; this.on = true; this.mode = "in"; this.pace = now ? 1 : quick ? QUICK : 1.3; this.then = null; for (const [k, i] of [["L", 0], ["R", 1]]) this.h[k] = [...(s.hands?.[k] ?? aside(i ? 1 : -1, 0))]; this.tr = { L: null, R: null }; this.caught = -1; this.bowed = -9; this.lean = 0; this.busy = null; this.waiting = 0; this.dress = 1; this.cam = 0; this.camGoal = 0; this.bottom = null; this.lift = 0; this.way = this.folding = null; Object.assign(this.S, { f: now ? 0 : 1, k: SHEET.k }); this.S.p.copy(SHEET.p); this.S.q.copy(SHEET.q); this.sheet.made.set(0, 0, 0, 0); this.blank();
    s.script = true; s.zoom = null; s.openGoal = 0; s.act.until = 0; s.yawGoal = 0; s.yawSpeed = 0; s.restHands = { L: "cNow", R: "cNow" }; this.base = Object.getPrototypeOf(s).frameCamera; s.frameCamera = (dt) => { this.base.call(s, dt); this.camera(); };
    if (now) { this.motes.off(); this.alpha = this.alphaGoal = 1; this.warm = 1; s.uniforms.uDress.value = 1; this.cam = this.camGoal = 1; for (const [k, d] of [["L", -1], ["R", 1]]) { this.h[k] = onEdge(d, this.S); this.hold(k, d); } return this.play([[0.45, () => this.ready_()]]); }
    this.motes.off(); if (quick) { this.h.L = pinch(AT, QH, 0.62, 0, -0.045); this.h.R = aside(1, s.time); this.warm = 1; s.uniforms.uDress.value = 1; this.wide_ = 1; } this.play(this.catchIt(quick));
  }
  /** A hand opens in place, or closes on the edge of the sheet once it is round it. */
  grab(k, S, sec = 0.5) { const d = k === "L" ? -1 : 1; this.move(k, () => onEdge(d, S(), 0, 0.3), sec * 0.5); this.cue(sec * 0.5, () => this.move(k, () => onEdge(d, S()), sec * 0.5)); }
  cue(after, f) { this.cues.push([this.clock + after, f]); this.cues.sort((a, b) => a[0] - b[0]); }
  /** An empty sheet, or a few words on it where no form lies on it, so that it says what it is for. */
  blank() { this.sheet.print((c) => { c.textAlign = "center"; c.font = `700 74px ${TYPE.family}, system-ui, sans-serif`; this.words.forEach((line, i) => c.fillText(line, 256, 230 + 86 * i)); }); }
  hold(k, d) { this.move(k, () => onEdge(d, this.S), 1e-3); }
  /** Gold points become a blank sheet, and the hands close on it. */
  gatherIt(t0) {
    const s = this.s, E = { L: -1, R: 1 }; return [
      [t0 + 0.1, () => { for (const k in E) this.move(k, () => onEdge(E[k], this.S, 0.62, 0.42), 0.9, { by: [E[k] * 0.12, 0.05, 0.1] }); }], [t0 + 0.55, () => (this.camGoal = 1)],
      [t0 + 1.15, () => { this.alphaGoal = 1; s.feel("joyful", 1.4); }], [t0 + 1.15, () => { for (const k in E) this.grab(k, () => this.S, 0.55); }], [t0 + 1.8, () => this.ready_()]];
  }
  /** The plane comes in from the left, and one hand catches it from below. */
  catchIt(quick) {
    const s = this.s, E = { L: -1, R: 1 }; s.feel("surprised", 1.5); this.gx = [-0.75, 0.35]; this.alpha = 0; const list = [
      [0.1, () => { this.move("L", () => pinch(AT, QH, 0.62, 0, -0.045), 0.85, { by: [-0.1, 0, 0.1] }); this.move("R", () => upHigh(1), 0.8, { by: [0.12, 0, 0.1] }); }],
      [0.3, () => { this.alpha = this.alphaGoal = 1; const to = this.inHand({ E: AT, Q: QH }); this.way = null; this.S.p.set(-8.5, 6.1, 3.4); this.send_(null, 1.35, this.fly([V(-8.5, 6.1, 3.4), V(-5.6, 5.5, 2.9), V(-3.4, 4.75, 1.9), V(-2.35, 4.45, 1.5), to.p], to, (u) => 1 - (1 - u) ** 1.7, 0.7)); }],
      [1.52, () => this.move("L", () => { const H = this.held(); return pinch(H.E, H.Q); }, 0.15)], [1.65, () => { this.caught = this.clock; this.way = { from: { ...this.S, p: this.S.p.clone(), q: this.S.q.clone() }, to: () => this.inHand(this.held()), sec: 0.02, t: 0 }; s.feel("joyful", 1.5); this.gx = [-0.35, 0.05]; this.move("R", () => aside(1, s.time), 0.8, { by: [0.2, 0, 0.1] }); this.onCatch?.(); }],
      [2.4, () => { this.move("L", () => pinch(AT, QH, 0, 0.3), 0.3); s.feel("curious", 2); this.gx = [0, -0.2]; }], [2.7, () => this.move("L", () => pinch(AT, QH, 0.62, 0.42), 0.18)], [3.02, () => this.send_(() => FLOAT, 1.05, null, 0.35)], [2.82, () => this.move("L", () => aside(-1, s.time), 0.75, { by: [-0.2, 0, -0.1] })], [3.85, () => this.move("L", () => onEdge(-1, { ...FLOAT }, 0.62, 0.62), 0.7, { by: [-0.25, 0, 0.05] })],
      [3.14, () => this.fold(0, 1.5)], [3.3, () => this.move("R", () => onEdge(1, { ...FLOAT }, 0.62, 0.62), 1.0, { by: [0.25, 0, 0.05] })], [3.5, () => (this.camGoal = 1)],
      [4.6, () => this.send_(() => SHEET, 0.36)], [4.8, () => { for (const k in E) this.grab(k, () => this.S, 0.6); s.feel("joyful", 1.2); }], [5.42, () => this.ready_()]];
    // in a hurry the hand is up already, and the robot does not stop to look at what it caught
    return quick ? list.slice(1).map(([t, f]) => [t < 2.3 ? t - 0.28 : t - 0.78, f]) : list;
  }
  ready_() { this.mode = this.thanks ? "thanks" : "write"; this.waiting = 0; this.gx = [0, 0.02]; this.onReady?.(this.mode); }
  get ready() { return this.on && (this.mode === "write" || this.mode === "thanks"); }
  /** The note is written: it folds along its creases, and the robot throws it to the visitor. */
  throwIt() {
    if (!this.ready) return; const s = this.s, E = { L: -1, R: 1 }; this.mode = "throw"; this.arm = null; this.caught = -1; this.busy = null; this.lean = 0; this.lift = 0; this.thanks = true; if (this.calm) return this.play([[0.05, () => { this.blank(); this.onThrown?.(); this.ready_(); }]]);
    s.feel("joyful", 1.2); this.gx = [0, -0.4]; this.play([
      [0, () => { for (const k in E) this.move(k, () => onEdge(E[k], this.S, 0, 0.3), 0.17); }], [0.17, () => { for (const k in E) this.move(k, () => onEdge(E[k], SHEET, 0.62, 0.62), 0.45); }], [0.4, () => this.send_(() => FLOAT, 0.5)], [0.2, () => (this.camGoal = 0)], [0.55, () => { this.fold(1, 2.15); s.feel("curious", 2.4); }],
      [0.9, () => this.move("R", () => aside(1, s.time), 0.9, { by: [0.3, 0, 0.05] })], [2.3, () => this.move("L", () => pinch(AT, QH, 0.4, 0.66), 0.6, { by: [-0.2, 0, -0.1] })], [1.8, () => this.send_(() => this.inHand({ E: AT, Q: QH }), 0.95)], [2.9, () => this.move("L", () => pinch(AT, QH, 0, 0.3), 0.2)],
      [3.1, () => { this.move("L", () => pinch(AT, QH), 0.24); this.gx = [-0.3, 0]; }], [3.36, () => { s.feel("proud", 0.8); this.swing(BACK, 0.36); this.turnGoal = -0.2; }], [3.76, () => { this.swing(GO, 0.17, true); this.turnGoal = 0.22; }],
      [3.95, () => { const S = this.S, end = { first: true }; const nose = V(0, 1, 0).applyQuaternion(S.q); this.cue(0.16, () => this.move("L", () => pinch(GO.E, GO.Q, 0.62), 0.14)); const d = s.camera.position.z; this.send_(null, 1.15, this.fly([S.p.clone(), S.p.clone().addScaledVector(nose, 0.5), S.p.clone().addScaledVector(nose, 1.2), V(0.15, 4.35, 4.6), V(0.5, 3.9, d * 0.62), V(1.5, 2.6, d + 2)], end, (u) => u * (0.55 + 0.45 * u))); s.feel("joyful", 2.4); this.gx = [0, 0.05]; this.onThrown?.(); }],
      [4.21, () => { this.turnGoal = 0; this.move("L", () => aside(-1, s.time), 0.8, { by: [-0.35, 0.1, 0.3] }); }], [4.9, () => { this.alpha = this.alphaGoal = 0; }], [5.0, () => (this.bowed = this.clock)],
      [6.1, () => { this.S.f = 0; this.S.p.copy(SHEET.p); this.S.q.copy(SHEET.q); this.S.k = SHEET.k; this.way = null; this.sheet.made.set(0, 0, 0, 0); this.blank(); this.motes.gather(); }], ...this.gatherIt(6.3)]);
  }
  /** The arm swings with the plane in it. */
  swing(to, sec, snap = false) { const a = this.arm ?? { E: AT.clone(), Q: QH.clone() }, from = { E: a.E.clone(), Q: a.Q.clone() }, t0 = this.clock, now = () => { const u = clamp((this.clock - t0) / sec), e = snap ? u * (0.5 + 0.5 * u) : u * u * (3 - 2 * u); this.arm = { E: from.E.clone().lerp(to.E, e), Q: from.Q.clone().slerp(to.Q, e) }; return this.arm; }; this.move("L", () => { const H = now(); return pinch(H.E, H.Q); }, 1e-3); this.way = { from: { p: this.S.p.clone(), q: this.S.q.clone(), k: this.S.k }, to: () => this.inHand(now()), sec: 1e-3, t: 0 }; }
  /** A fresh sheet to write on. */
  again() { if (this.mode !== "thanks") return; this.thanks = false; this.ready_(); }
  /** Gives the robot back, in its white armor. */
  close(then) {
    this.then = then; if (!this.on) { this.then = null; return then?.(); } if (this.mode === "out") return; const s = this.s, busy = this.busy, flying = this.mode === "throw" && this.clock > 3.95, pages = { L: this.h.L[2] > 1.2 && this.h.L[0] > -1.3, R: this.h.R[2] > 1.2 && this.h.R[0] < 1.3 }; this.mode = "out"; this.thanks = false; this.busy = null; this.lean = 0; this.lift = 0; this.camGoal = 0; this.turnGoal = 0; this.way = this.folding = null; this.gx = [0, 0]; this.arm = null;
    if (this.alpha > 0.05 && !flying && this.S.f < 0.02) this.motes.scatter(); else if (this.motes.mode === "gather") this.motes.scatter(); this.alphaGoal = 0; s.feel("calm", 1); const E = { L: -1, R: 1 }, now = { L: [...this.h.L], R: [...this.h.R] };
    const out = (k) => { const a = [...now[k]]; a[0] += E[k] * 0.35; return a; }, rest = (k) => () => GESTURES[k === "L" ? "offer" : "hang"](E[k], s.time, { lookX: s.look.x, lookY: s.look.y });
    const tie = !!busy && busy.step > 1 && busy.step < 5; this.play([[0, () => { for (const k in E) if (k === "R" && tie) this.move(k, () => nearTie(1), 0.28); else if (pages[k]) this.move(k, () => out(k), 0.3); else this.move(k, rest(k), k === "L" && this.S.f > 0.5 ? 0.78 : 0.95, { wait: k === "L" && this.S.f > 0.5 ? 0.28 : 0, by: [E[k] * 0.2, 0, 0.1] }); }], [0.15, () => (this.dress = 0)], [0.28, () => { for (const k in E) if (pages[k] || (k === "R" && tie)) this.move(k, rest(k), 0.75, { by: [E[k] * 0.3, 0, 0.05] }); }], [1.1, () => this.leaveStage()]]);
  }
  leaveStage() { const s = this.s; this.on = false; this.mode = "off"; this.thanks = false; this.alpha = this.alphaGoal = 0; this.sheet.mode = "away"; this.sheet.mesh.visible = false; if (this.motes.mode === "gather") this.motes.off(); delete s.frameCamera; s.restHands = null; s.script = false; s.bow = s.twist = 0; s.mood.until = 0; s.look.idle = 9; s.act.until = 0; s.idle = 0; s.uniforms.uDress.value = 0; this.mood(0); this.cues = []; const f = this.then; this.then = null; f?.(); }

  // ---------- while someone reads or writes
  /** The visitor's cursor is on the paper. The robot leans in, and the paper comes up so a keyboard has room. */
  focus(on, room = 0) { this.lean = on ? 1 : 0; this.lift = on ? room : 0; if (on) { this.waiting = 0; if (this.busy) this.untie(); this.s.feel("curious", 1.2); } }
  /** A small nod, like when an address was copied. */
  nod() { if (!this.on || this.calm || this.busy) return; this.noddedAt = this.clock; this.waiting = Math.min(this.waiting, 3); this.s.feel("joyful", 1.4); }
  /** One more letter. at: where the writing is, from -1 to 1 across the paper. */
  typed(at = 0) { this.waiting = 0; this.wrote = this.s.time; this.gx = [clamp(at, -1) * 0.5, -0.6]; if (this.s.mood.name !== "soft" || this.s.time > this.s.mood.until) this.s.feel("soft", 3); }
  /** One hand leaves the sheet and straightens the bow tie. */
  straighten() { if (!this.ready || this.busy) return; if (!this.roomy) return this.nod(); this.busy = { t: 0 }; this.gx = [0.05, 0.1]; }
  /** Is there room beside the sheet for the whole hand? On a phone it would leave the screen, so there both hands stay on the paper. */
  get roomy() { if (this.steady) return false; const [x, y, z] = onEdge(1, this.S, 0, 0.42); return V(x + 0.3, y, z).project(this.s.camera).x < 1; }
  untie() { if (!this.busy || this.busy.t > 2.45) return; this.busy.t = this.busy.t < 0.5 ? 2.9 : 2.45; this.busy.step = this.busy.t > 2.5 ? 4 : 3; }
  stepTie(dt) {
    const B = this.busy; if (!B) return; B.t += dt; B.step ??= 0; const go = (n, at, f) => { if (B.step === n && B.t > at) { B.step = n + 1; f(); } }; go(0, 0, () => this.move("R", () => onEdge(1, this.S, 0, 0.42), 0.35)); go(1, 0.35, () => this.move("R", () => nearTie(1), 0.5, { by: [0.12, 0, 0] })); go(2, 0.85, () => { this.move("R", () => toTie(1, B.t > 1.35 && B.t < 2.25 ? Math.sin((B.t - 1.35) * 14) * Math.sin(((B.t - 1.35) / 0.9) * Math.PI) : 0), 0.45); this.s.feel("proud", 2.2); }); go(3, 2.45, () => this.move("R", () => nearTie(1), 0.4)); go(4, 2.9, () => this.move("R", () => onEdge(1, this.S, 0, 0.42), 0.5, { by: [0.12, 0, 0] })); go(5, 3.4, () => this.move("R", () => onEdge(1, this.S), 0.4)); if (B.t > 3.85) this.busy = null;
  }
  tap(x, y) { const s = this.s, what = s.pick(s.ray(x, y))?.name; if (!what) return "none"; s.blink.at = s.time; s.wonder = 1; if (what === "face") { this.smile = ((this.smile ?? -1) + 1) % 3; s.feel(["winking", "joyful", "star-struck"][this.smile], 1.6); } else if (what === "chest" || what === "shoulder") this.straighten(); else s.feel("curious", 1.2); return what; }

  /** A touch while it moves makes the rest go faster. */
  hurry() { if (this.on && !this.ready && this.mode !== "out") this.fast = true; }
  step(dt) {
    const s = this.s; dt = Math.min(dt, 0.05); if (this.fast) { if (this.ready || !this.on) this.fast = false; else dt = Math.min(dt * 1.9, 0.05); } const t = s.time, real = dt; if (this.mode === "in") dt *= this.pace; this.clock += dt; while (this.cues.length && this.clock >= this.cues[0][0]) { const f = this.cues.shift()[1]; f(); if (!this.on) return s.step(dt); }
    const D = s.uniforms.uDress; D.value = clamp(D.value + Math.sign(this.dress - D.value) * Math.min(dt / 0.95, Math.abs(this.dress - D.value))); this.mood(clamp((this.warm ?? 0) + Math.sign(this.dress - (this.warm ?? 0)) * Math.min(dt / 0.95, Math.abs(this.dress - (this.warm ?? 0))))); if (this.motes.mode === "gather" && this.alphaGoal) this.motes.fade = 1 - this.alpha;
    if (this.ready && !this.calm) { this.waiting += dt; if (this.waiting > 6.5 && !this.lean) { this.waiting = -4; if (this.roomy) this.straighten(); else this.nod(); } if (this.lean && t - (this.wrote ?? -9) > 2.2) this.gx = [0, -0.45]; else if (!this.lean && !this.busy) this.gx = this.point && t - this.point.t < 2.5 ? [this.point.x, this.point.y] : [0, 0.02]; } this.stepTie(dt); this.stepHands(dt); for (const k of ["L", "R"]) s.hands[k] = [...this.h[k]];
    const b = this.clock - this.bowed, bow = this.mode === "throw" && b > 0 && b < 1.25 ? sm(0, 0.42, b) * (1 - sm(0.7, 1.25, b)) : 0; const nodAt = this.clock - this.noddedAt, nod = nodAt > 0 && nodAt < 0.95 ? Math.sin((nodAt / 0.95) * Math.PI * 2) ** 2 * (nodAt < 0.475 ? 1 : 0.6) : 0; s.bow = damp(s.bow ?? 0, bow * 0.5 + this.lean * 0.11 + nod * 0.07, bow || b < 1.4 || nod ? 16 : 5, dt); s.twist = damp(s.twist ?? 0, this.turnGoal ?? 0, 11, dt);
    const g = this.gx ?? [0, 0]; s.look.gx = g[0]; s.look.gy = bow || nod > 0.25 ? -0.7 : g[1]; s.look.idle = 0.5; s.idle = 0; s.yaw = damp(s.yaw, 0, 8, dt); s.yawGoal = s.yawSpeed = 0; s.act.until = 0;
    this.cam = clamp(this.cam + Math.sign(this.camGoal - this.cam) * Math.min(dt / 1.15, Math.abs(this.camGoal - this.cam))); s.step(real); this.stepSheet(dt); this.motes.step(dt, SHEET);
  }

  // ---------- the view
  /** How the sheet sits on the screen when it's held up close: pixels a unit, and where its lower edge is. */
  view() {
    const { w, h } = this.s, wide = SHEET.w, high = SHEET.h, free = h - this.foot - 6, fits = Math.min(free / (high + 1.42), (w - 26) / wide, 420 / high), full = Math.min(FULL, w - 18) / wide; // where the whole form and the whole head don't fit together, the sheet starts small and comes closer to write on
    this.small = fits < full; const ppu = this.small && this.writing ? full : fits, low = this.lift ? Math.min(free, Math.max(this.lift, high * ppu + 6)) : free; return { ppu, low };
  }
  /** Is the sheet too small on the screen for the whole form, until someone wants to write? */
  get compact() { this.view(); return this.small && !this.writing; }
  camera() {
    const s = this.s, c = s.camera, k = sm(0, 1, this.cam), arm = (this.wide_ = damp(this.wide_ ?? 0, this.mode === "throw" && this.clock < 4.75 && this.clock > 1 ? 1 : this.mode === "in" && this.clock < (this.pace === QUICK ? 2.4 : 3.4) ? 1 : 0, 3.2, 1 / 60)) * clamp(1.15 - s.w / s.h, 0, 0.5) * 2; if (arm > 0.002) { c.position.x -= 0.68 * arm; c.position.z += 2.1 * arm; c.updateMatrixWorld(); } if (this.short || k <= 0) return; const V0 = this.view(), low = V0.low, h = s.h, ppu = (this.ppu = this.ppu === null || this.calm ? V0.ppu : damp(this.ppu, V0.ppu, 9, 1 / 60)); this.bottom = this.bottom === null ? low : damp(this.bottom, low, 11, 1 / 60); const d = h / (2 * TAN * ppu), y = (this.bottom - (SHEET.h * ppu) / 2 - h / 2) / ppu, p = V(0, y, d).applyQuaternion(SHEET.q).add(SHEET.p); c.position.lerp(p, k); c.quaternion.slerp(SHEET.q, k); c.near = Math.min(c.near, d * 0.2); c.updateProjectionMatrix(); c.updateMatrixWorld(); s.uniforms.uHorizon.value = V(0, 0, -6).project(c).y * 0.5 + 0.5; s.uniforms.uEye.value.copy(c.position); s.mirrorEye?.copy(c.position);
  }
  /** The sheet on the screen, in pixels. */
  rect() { const s = this.s, S = this.S, at = (x, y) => { const v = V(x, y, 0).applyQuaternion(S.q).add(S.p).project(s.camera); return [(v.x * 0.5 + 0.5) * s.w, (0.5 - v.y * 0.5) * s.h]; }, a = at(-0.68 * S.k, 0.88 * S.k), b = at(0.68 * S.k, -0.88 * S.k); return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }; }
}

export const TEST = { onEdge, pinch, planeIn, toTie, nearTie, TIE, AT, QH, BACK, GO, frame, PLANE };
