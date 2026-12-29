// About: the robot tells the story with gold points. On a wide screen it sits next to them, on a phone it holds a screen they draw on. This file is the 3D side; story-guide.ts ties it to the words.
import * as THREE from "three"; import { STORY } from "../content/story.ts";
import { BOARD, setBoard, Dust, onBoard, STOPS } from "./dust.js";
import { GESTURES } from "./pose.js";
import { BONES, COLOR, robotPieces } from "./robot.js";
import { FACES, LOOK } from "./scene.js";
import { Model } from "./model.js";
import { PLACES } from "./shapes.js";
import { Bridge } from "./bridge.js";
import { Cape } from "./suit.js";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const YAW = 0.42, SEAT = 1.33, HIP = 1.66;
const hand = (d, p, down, palm, pole, curl, thumb = [0.2, 0.7], spread = 0.08) => [d * p[0], p[1], p[2], d * down[0], down[1], down[2], d * palm[0], palm[1], palm[2], d * pole[0], pole[1], pole[2], ...(Array.isArray(curl) ? curl : [curl, curl, curl, curl]), ...thumb, spread];
const breathe = (t, k = 0.7) => Math.sin(t * 1.5 + k) * 0.01;
/** Where the hands go when it sits. d is -1 for the hand on the reader's left. */
Object.assign(GESTURES, {
  sKnee: (d) => hand(d, [0.5, 1.92, d < 0 ? 0.78 : 0.72], [-0.12, -0.1, 1], [0, -1, -0.1], [0.9, -0.1, -0.5], [0.2, 0.24, 0.24, 0.22]),
  sHeart: (d, t) => hand(d, [0.42, 2.66 + breathe(t), 0.86], [-0.94, 0.3, 0.05], [0, 0.05, -1], [0.75, -0.75, -0.1], [0.08, 0.1, 0.12, 0.16], [0.1, 0.6], 0.06),
  sPalm: (d, t) => hand(d, [1.24, 2.5 + breathe(t), 0.84], [0.4, 0.14, 0.88], [-0.2, 1, 0.1], [0.85, -0.65, -0.4], [0.18, 0.22, 0.28, 0.34], [0.12, 0.85], 0.1),
  sGive: (d, t) => hand(d, [1.2, 2.86 + breathe(t), 0.98], [0.12, 0.55, 0.8], [-0.2, 0.72, 0.6], [0.85, -0.65, -0.4], [0.06, 0.08, 0.1, 0.12], [0.05, 0.9], 0.16),
  sWave: (d, t) => { const a = Math.sin(t * 8.5) * 0.3; return hand(d, [1.36 + a * 0.1, 3.12, 0.58], [0.16 + a, 1, 0.05], [0, 0.05, 1], [0.9, -0.5, -0.4], 0.07, [0.1, 0.85], 0.15); },
  sPoint: (d, t, s) => { const c = Math.cos(-YAW), n = Math.sin(-YAW), g = s.target, x = g[0] * c + g[2] * n, z = -g[0] * n + g[2] * c, o = V(d * 0.78, 2.98, 0.1), v = V(x, g[1], z).sub(o), L = Math.min(v.length() - 0.5, 1.15); v.normalize(); const p = o.addScaledVector(v, L); p.y = Math.max(p.y, 2.36); p.x = d * Math.max(d * p.x, 0.36); const f = V(x, g[1], z).sub(p).normalize(); return [p.x, p.y, p.z, f.x, Math.max(f.y, -0.72), f.z, 0, -0.9, -0.3, d * 0.8, -0.35, -0.4, 0.04, 1.25, 1.4, 1.42, 0.75, 0.15, 0.03]; },
  sTap: (d, t, s) => { const h = GESTURES.sPoint(d, t, s), b = Math.max(0, Math.sin((t - (s.since ?? 0)) * 7)) * 0.13; h[1] += 0.10 - b; return h; },
  sOpen: (d, t) => hand(d, [0.98, 2.42 + breathe(t), 0.92], [0.12, 0.05, 1], [-0.35, 0.92, 0.1], [0.9, -0.5, -0.4], [0.14, 0.18, 0.22, 0.28], [0.12, 0.85], 0.12),
  sFive: (d, t) => hand(d, [1.18, 3.0 + 0.02 * Math.sin(t * 12), 0.95], [0.08, 1, 0.1], [-0.05, 0.02, 1], [0.9, -0.6, -0.4], 0.05, [0.05, 0.9], 0.18),
  sChin: (d, t) => hand(d, [0.62, 2.86 + 0.01 * Math.sin(t * 2), 0.98], [-0.5, 0.8, 0.0], [-0.25, -0.1, -1], [0.9, -0.8, 0.0], [0.5, 1.2, 1.35, 1.4], [0.3, 0.6], 0.04),
});
/** The screen it holds on a phone: half the glass, the gold frame round it, and where the middle of the frame's thickness is. */
export const SCREEN = { w: 2.5, h: 1.55, rim: 0.12, thick: 0.085, z: -0.0635, at: V(0, 2.1, 1.47), k: 1.04, lean: -0.045 };
/** How a hand closes over the top of the frame, worked out from the shape of the hand: fingers in front, thumb behind. */
const GRIP = { v: [0.5487, 0.6302, 0.6467, 0.4686, 0.5163, -0.5372, 0.0999], R: [-0.103895, -0.120579, 0.644374, -0.747963], at: [0.1, -0.26487, 0.09219] };
const LIFT = { e: 0 };
const HOLD = (() => { const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(-1, 0, 0), V(0, -1, 0))), q = Q.multiply(new THREE.Quaternion(...GRIP.R).invert()); return { p: V(-1.46, SCREEN.h + SCREEN.rim, SCREEN.z).sub(V(...GRIP.at).applyQuaternion(q)), down: V(0, -1, 0).applyQuaternion(q), palm: V(0, 0, 1).applyQuaternion(q) }; })();
const onFrame = (d, up, open) => { const f = (v, o) => V(-d * v.x, v.y, v.z).add(o).applyQuaternion(BOARD.q), p = f(HOLD.p, V(0, up, 0)).add(BOARD.o), a = f(HOLD.down, V()), b = f(HOLD.palm, V()), v = GRIP.v, k = 1 - open; return [p.x, p.y, p.z, a.x, a.y, a.z, b.x, b.y, b.z, d * 1.0, -0.55, -0.35, v[0] * k, v[1] * k, v[2] * k, v[3] * k, v[4] * k, v[5] - open * 0.6, v[6]]; };
const overTop = (d, t, s, dip = 0) => { const g = V(...s.target), top = V(0, SCREEN.h + SCREEN.rim, 0).applyQuaternion(BOARD.q).add(BOARD.o), x = clamp(g.x * d + 0.22, 0.3, 1.6), p = V(d * x, top.y + 0.44 - dip, top.z + 0.32 - 0.12 * Math.abs(x - 0.85)), f = g.clone().sub(p); f.z = Math.max(f.z, 0.02); f.normalize(); f.y = Math.min(f.y, -0.5); return [p.x, p.y, p.z, f.x, f.y, f.z, 0, 0.1, -1, d * 1, 0.35, -0.1, 0.05, 1.2, 1.35, 1.4, 0.7, 0.2, 0.03]; };
Object.assign(GESTURES, {
  tHold: (d) => onFrame(d, 0, 0), tUp: (d) => [...onFrame(d, 0.62, 0.8).slice(0, 12), 0.18, 0.22, 0.27, 0.32, 0.12, 0.6, 0.09], tLift: (d) => onFrame(d, 0.27 * LIFT.e, 0.55 * LIFT.e), tPoint: (d, t, s) => overTop(d, t, s), tTap: (d, t, s) => overTop(d, t, s, Math.max(0, Math.sin((t - (s.since ?? 0)) * 7)) * 0.10),
  tPalm: (d, t) => hand(d, [1.32, 4.32 + breathe(t), 1.0], [0.3, 0.2, 0.9], [-0.2, 1, 0.05], [1, -0.4, -0.3], [0.18, 0.22, 0.28, 0.34], [0.12, 0.85], 0.1),
});
const STAND = { sKnee: "tHold", sPoint: "tPoint", sTap: "tTap", sWave: "wave", sFive: "wave", sPalm: "tPalm", sGive: "tPalm" };
for (const [name, value] of Object.entries({ soft: { mouth: [0.55, 0.15, 0, 0], brow: [0.03, 0.03, 0.03, 0.03] } })) Object.defineProperty(FACES, name, { value, configurable: true }); // not among the faces a tap goes through

/** The story. Each line says what the robot does while it is read. */
export const PARTS = [
  { ...STORY[0], hint: "Tap the robot, or stir the gold", lines: [
    [STORY[0].lines[0], { go: ["hi", { order: "x", sec: 1.5, stagger: 1.1 }], hands: ["sWave", "sKnee"], face: "joyful", look: "you" }],
    [STORY[0].lines[1], { hands: ["sKnee", "sHeart"], face: "calm", look: "words" }],
    [STORY[0].lines[2], { hands: ["sKnee", "sPalm"], face: "proud", look: "words" }]] },
  { ...STORY[1], hint: "Tap a stop, or stir the map", lines: [
    [STORY[1].lines[0], { go: ["us", { order: "x", sec: 1.7, stagger: 1.0 }], travel: 0.001, wait: 2.3, hands: ["sKnee", "sGive"], then: [1.6, ["sKnee", "sPoint"]], target: "bridgeport", face: "curious", look: "board" }],
    [STORY[1].lines[1], { travel: 3, hands: ["sKnee", "sPoint"], target: "bentonville", face: "calm", look: "board" }],
    [STORY[1].lines[2], { travel: 5, hands: ["sKnee", "sPoint"], target: "atlanta", face: "proud", look: "board" }]] },
  { ...STORY[2], hint: "Tap a light, or stir them", lines: [
    [STORY[2].lines[0], { go: ["atlanta", { order: "r", sec: 1.2, stagger: 0.5 }], after: [1.9, ["map", { order: "far", sec: 1.0, stagger: 2.2, lift: 0.45 }]], hands: ["sKnee", "sPoint"], target: "atlanta", then: [1.9, ["sKnee", "sGive"]], face: "curious", look: "board" }],
    [STORY[2].lines[1], { tap: "atlanta", hands: ["sKnee", "sTap"], target: "atlanta", face: "joyful", look: "board" }],
    [STORY[2].lines[2], { hands: ["sKnee", "sTap"], target: [-0.9, 0.1], tap: [-0.9, 0.1], face: "calm", look: "words" }]] },
  { ...STORY[3], hint: "Stir the pages", lines: [
    [STORY[3].lines[0], { go: ["book", { order: "x", sec: 1.8, stagger: 0.8, lift: 0.9 }], hands: ["sOpen", "sOpen"], face: "calm", look: "board" }],
    [STORY[3].lines[1], { go: ["model", { order: "r", sec: 1.1, stagger: 0.35, lift: 0.5 }], model: true, long: 13.5, hint: "Drag to turn it. Tap for wire or solid", target: "corner", hands: ["sKnee", "sPoint"], then: [4.0, ["sKnee", "sGive"]], face: "curious", look: "board" }]] },
  { ...STORY[4], hint: "Tap the bridge, or the people to reach me", lines: [
    [STORY[4].lines[0], { go: ["bridge", { order: "x", sec: 1.5, stagger: 0.9 }], bridge: true, hands: ["sKnee", "sGive"], face: "curious", look: "board" }],
    [STORY[4].lines[1], { bridge: true, long: 4.9, target: [-0.4, 0.2], hands: ["sKnee", "sPoint"], then: [1.8, ["sKnee", "sGive"]], face: "calm", look: "board" }],
    [STORY[4].lines[2], { bridge: true, target: [1.7, 0.1], hands: ["sKnee", "sGive"], face: "joyful", look: "board" }]] },
];
const EXTRA = ["One change, every light.", "The web, phones and kiosks share one foundation.", "Every change is tested before it reaches a guest."];

export class About {
  constructor(stage, { calm = false, live = false, lazy = false } = {}) {
    const s = (this.s = stage); this.calm = calm; this.live = live; this.on = !live; this.dir = 1; this.T = live ? 0 : 99; this.grow = 1; this.pose = { y: HIP, z: 0, back: -0.05, bow: 0.04, turn: 0, twist: 0, side: 0, yaw: YAW, head: [0.02, -YAW, 0.05], rest: { L: "sKnee", R: "sKnee" }, L: { x: -0.4, y: 0, z: 1.2, yaw: -0.2, pitch: 0 }, R: { x: 0.42, y: 0, z: 0.98, yaw: 0.24, pitch: 0 } };
    if (!live) { s.script = true; s.sit = this.pose; s.uniforms.uMood.value = 1; s.goal = "robot"; s.melt.jump(false); s.shift.jump("robot"); s.suit.jump("robot"); s.hands = null; s.awakeAt = -1; s.touched = true; s.wake = 1; this.mood(1);
    s.poseState(0, true); s.hands = { L: GESTURES.sKnee(-1, 0, {}), R: GESTURES.sPalm(1, 0, {}) }; s.frameCamera = () => this.camera(); }
    this.whole = false; this.work = this.building(calm, live); if (!lazy) this.finish();
  }
  /** Made a piece at a time, so the page keeps moving. */
  *building(calm, live) {
    const s = this.s; this.build(); yield; this.dust = new Dust(s); if (live) this.dust.hide(); yield; this.dust.calm = calm; this.bridge = this.dust.bridge = new Bridge(s); this.bridge.calm = calm; yield; const plain = yield* robotPieces(1); yield; this.model = this.dust.model = new Model(s, plain); yield; this.model.calm = calm; this.dust.frame = { rim: (i, out) => this.rimAt(i, out), ring: (i, out) => this.ringAt(i, out), mist: (i, out) => { const a = i * 2.399963, r = Math.sqrt((i + 0.5) / this.dust.n); const R = this.dust.rnd, j = i * 4; return onBoard(Math.cos(a) * r * 2.1 + (R[j] - 0.5) * 0.2, Math.sin(a) * r * 1.2 - 0.05 + (R[j + 1] - 0.5) * 0.2, 0.05 + R[j + 2] * 0.2, out); } };
    this.part = -1; this.line = -1; this.clock = 0; this.idle = 99; this.want = { x: 0, y: 0 }; this.free = [0.42, 0.06]; this.reach = this.left = 0; this.upright = false; this.flash = 1; this.reactUntil = 0; this.extra = 0; this.handsNow = ["sKnee", "sPalm"]; this.stand = null; this.zone = null; this.free3 = { k: null, phase: "", t: 0 }; this.quick = null; this.tipAt = -9; this.tipWay = 1; this.age = 0; this.lookAt = "you"; this.target = "atlanta"; this.auto = true; this.fingerAt = null; this.stepLook(1); this.whole = true; if (live) { s.more.push(this.set.meshes, this.model.set.meshes, this.bridge.set.meshes); s.moreMats.push(this.set.mat, this.model.set.mat, this.bridge.set.mat); this.hide(); }
  }
  /** Works on it for a few milliseconds. True when it is ready to open. */
  prepare(ms) { const end = performance.now() + ms; while (!this.whole && performance.now() < end) this.work.next(); return this.whole; }
  finish() { while (!this.work.next().done); }
  hide() { this.set.all.visible = false; for (const m of [...this.set.shadow, ...this.model.set.shadow]) m.visible = false; this.dust.hide(); this.bridge.hide(); this.model.stop(); this.model.lines = this.model.solid = 0; this.model.mesh.visible = this.model.set.all.visible = this.model.face.visible = false; }
  /** The light of this part of the site: 0 is the stage's own, 1 is the warmer one. */
  mood(w) { const U = this.s.uniforms, to = { uBackA: [0.05, 0.04, 0.031], uBackB: [0.008, 0.0075, 0.0075], uAir: [0.035, 0.034, 0.034] }; U.uMood.value = w; for (const k in to) U[k].value.set(...to[k].map((v, i) => LOOK[k][i] + (v - LOOK[k][i]) * w)); }

  // ---------- in and out of the site's own robot
  /** Where the gold gathers: the edge of the screen, or the edges of the seat. */
  rimAt(i, out) {
    const u = (i * 0.6180339) % 1, e = ((i * 0.7548776) % 1) * 0.03; if (this.stand) { const W = SCREEN.w + SCREEN.rim, H = SCREEN.h + SCREEN.rim; let d = u * 4 * (W + H); const p = d < 2 * W ? [d - W, H] : (d -= 2 * W) < 2 * H ? [W, H - d] : (d -= 2 * H) < 2 * W ? [W - d, -H] : [-W, d - 2 * W - H]; return out.set(p[0], p[1], 0.06 + e).applyQuaternion(BOARD.q).add(BOARD.o); }
    const X = 0.9, Z = 0.6, Y = [0.04, SEAT + 0.03][i % 2], n = i % 5; let d = u * 4 * (X + Z), p; if (n === 4) { const a = (i >> 3) & 1 ? 1 : -1, b = (i >> 4) & 1 ? 1 : -1; p = [a * X, u * SEAT, b * Z]; } else p = d < 2 * X ? [Math.sign(d - X) * X, Y, (((i * 0.4142) % 1) * 2 - 1) * Z] : (d -= 2 * X) < 2 * Z ? [X, Y, Z - d] : (d -= 2 * Z) < 2 * X ? [X - d, Y, -Z] : [-X, Y, d - 2 * X - Z]; return out.set(p[0] + e, p[1], p[2] + 0.02).applyQuaternion(this.turn);
  }
  /** Where it comes from: the ring on the floor, on the side that is free. */
  ringAt(i, out) { this.rimAt(i, out); const u = (i * 0.6180339) % 1, r = 1.62 + 0.12 * ((i * 0.7548776) % 1), a = this.stand ? Math.atan2(out.x * 0.62, 1.2) * 1.25 : Math.PI + (Math.atan2(out.x, -out.z) * -1) * 0.62; return out.set(Math.sin(a) * r, 0.05 + 0.03 * u, Math.cos(a) * r + 0.2); }
  get ready() { return this.on && this.dir > 0 && this.T >= this.end; }
  get end() { return this.stand ? 1.95 : 2.75; }
  /** Takes over from the site's robot, which stands there in its armor. */
  open(part = 0, now = false) {
    this.startAt = part; if (this.on && this.dir > 0) return; const s = this.s; this.dir = 1; if (this.on) { const D = this.dust; if (this.stand) { D.gone = false; this.gathered = this.T > 1.2; if (this.gathered) D.go("mist", { sec: 0.6, stagger: 0.2 }); } else { this.gathered = this.T > 0.5; D.gone = this.gathered; if (!this.gathered) D.jump("ring"); } return; }
    this.on = true; this.T = now ? 1e-3 : 0; this.part = -1; this.line = -1; this.stand = null; this.laid = null; this.grow = 0; this.idle = 99; this.gathered = false; this.rested = false; this.loose = {}; this.quick = null; this.poke = null; this.reactUntil = 0; this.handsNow = ["sKnee", "sKnee"]; this.lateHands = null; this.beat = null; this.lookAt = "you"; this.fingerAt = null; this.tipped = 0; this.tipAt = -9; this.want = { x: 0, y: 0 }; LIFT.e = 0; this.lifted = null;
    s.script = true; s.zoom = null; s.openGoal = 0; s.act.until = 0; s.yawGoal = 0; s.yawSpeed = 0; this.base = Object.getPrototypeOf(s).frameCamera; s.frameCamera = (dt) => { this.base.call(s, dt); this.camera(); }; if (now) this.dust.fresh(); this.layout(); this.stepCape(0); if (!now) this.dust.fresh(); this.set.all.visible = true; for (const m of this.set.shadow) m.visible = true; for (const m of [this.set.meshes[2], this.set.meshes[3]]) m.visible = !!s.mirrorOn; s.feel("joyful", 1.4);
  }
  /** Gives the robot back. then runs once it stands there again. */
  close(then) {
    this.then = then; if (!this.on) { this.then = null; return then?.(); } if (this.dir < 0) return; this.dir = -1; const H = this.free3; this.loose = H.k && H.phase === "on" ? { [H.k]: true } : {}; this.lifted = null; this.part = this.line = -1; this.beat = null; this.quick = null; this.poke = null; this.reactUntil = 0; this.bridge.stop(); this.model.stop(); this.say(null); this.lookAt = "you"; this.fingerAt = null; this.handsNow = ["sKnee", "sKnee"]; this.lateHands = null; const D = this.dust; D.edgeGoal = 0; D.travelGoal = 0; D.trailOn = 0; D.slide = 0; D.finger = null; D.go("mist", { sec: 0.5, stagger: 0.15 }); this.s.feel("calm", 1); (this.stand ? this.stood : this.cape).goal = 0;
  }
  /** One moment of the way in or out. T says how far it is. */
  stepIn(dt) {
    const s = this.s, D = this.dust, cape = this.stand ? this.stood : this.cape, was = this.T; this.T = clamp(was + dt * (this.dir > 0 ? 1 : -1.3), !this.stand && this.dir < 0 && this.cape.out > 0.02 && was > 2.0 ? 2.0 : 0, this.end); const T = this.T; this.mood(sm(0, 0.8 * this.end, T)); if (T > 0.4) s.yaw = 0; s.yawGoal = 0; s.act.until = 0;
    if (this.dir > 0) { if (T > (this.stand ? 0.15 : 0.5) && !this.gathered) { this.gathered = true; D.go("rim", { order: "x", sec: this.stand ? 0.65 : 0.45, stagger: 0.2, lift: 0.1 }); } if (T > 1.2 && D.shape === "rim") { if (this.stand) D.go("mist", { order: "r", sec: 0.6, stagger: 0.15, lift: 0.5 }); else if (T < 1.85) D.gone = true; } if (!this.stand && T >= 1.85 && D.gone && D.show < 0.02) { D.jump("mist"); D.gone = false; } if (T > (this.stand ? 0.45 : 2.0)) cape.goal = 1; } else if (T < (this.stand ? 0.75 : 0.9) && D.shape !== "ring" && this.stand) { D.go("ring", { order: "x", sec: 0.5, stagger: 0.15, lift: 0.1 }); this.gathered = false; } if (this.dir < 0 && T < (this.stand ? 0.35 : 1.9)) D.gone = true;
    this.grow = this.stand ? sm(0.72, 1.25, T) : sm(0.98, 1.27, T); this.sizes();
    if (this.stand) {
      const up = T > 0.12 && (this.dir > 0 || T > 0.45), hold = T >= 1.3; if (!hold) this.lifted = null; LIFT.e = 1 - sm(1.45, 1.8, T);
      for (const [k, d] of [["L", -1], ["R", 1]]) { const free = this.dir < 0 && this.loose[k]; s.restHands[k] = !up ? (d < 0 ? "offer" : "hang") : hold && !free ? "tLift" : "tUp"; }
      if (hold) { this.lifted ??= Object.fromEntries(["L", "R"].map((k) => { const g = GESTURES.tLift(k === "L" ? -1 : 1), h = s.hands[k]; return [k, this.dir < 0 ? g.map(() => 0) : g.map((v, i) => h[i] - v)]; })); const f = 1 - sm(1.3, 1.46, T); for (const k of ["L", "R"]) if (!(this.dir < 0 && this.loose[k])) s.hands[k] = GESTURES.tLift(k === "L" ? -1 : 1).map((v, i) => v + this.lifted[k][i] * f); }
      if (T >= this.end) this.free3 = { k: null, phase: "", t: 0 };
    } else this.seatPose(T);
    if (this.dir > 0 && T >= this.end && this.part < 0) { D.gone = false; this.enter(this.startAt ?? 0); this.onReady?.(); } else if (this.dir < 0 && T <= 0) this.leaveStage();
  }
  /** Two small steps forward, then down onto the seat. */
  seatPose(T) {
    const P = this.pose, HOME = { L: [-0.4, 0.37, -0.22], R: [0.42, -0.14, 0.42] }, SEATED = { L: [-0.4, 1.2, -0.2], R: [0.42, 0.98, 0.24] }, at = { R: [0.12, 0.52], L: [0.48, 0.88] }; for (const k of ["L", "R"]) { const e = sm(...at[k], T), a = HOME[k], b = SEATED[k]; Object.assign(P[k], { x: a[0] + (b[0] - a[0]) * e, z: a[1] + (b[1] - a[1]) * e, y: 0.17 * Math.sin(Math.PI * e), yaw: a[2] + (b[2] - a[2]) * e, pitch: 0 }); }
    P.dz = 0.97 * sm(0.1, 0.92, T); P.yaw = YAW * sm(0.1, 0.95, T); P.k = sm(1.3, 2.0, T); P.tip = 0.34 * Math.sin(Math.PI * P.k); if (this.dir > 0 && T > 2.3) this.rested = true; const down = this.dir < 0 ? !!this.rested && T > 1.4 : T > 1.75; P.rest.L = down ? "sKnee" : "offer"; P.rest.R = down ? "sKnee" : "hang";
  }
  leaveStage() { const s = this.s; this.on = false; this.hide(); delete s.frameCamera; s.sit = null; s.restHands = null; s.script = false; s.mood.until = 0; s.look.idle = 9; s.act.until = 0; s.idle = 0; this.mood(0); const f = this.then; this.then = null; f?.(); }
  /** How much of the seat or the screen is there. */
  sizes() {
    const C = this.seat, g = this.grow; for (let i = this.nCape; i < C.n; i++) { const b = C.list[i], a = i * 4, screen = i >= this.firstScreen, on = screen === this.stand && g > 0.002; if (!on) { C.S.set([0, 0, 0], a); continue; } if (screen) C.S.set([b.s[0] > 0.2 ? b.s[0] * g : b.s[0], b.s[1] > 0.2 ? b.s[1] * g : b.s[1], b.s[2]], a); else { C.S.set([b.s[0], b.s[1] * g, b.s[2]], a); C.P[a + 1] = b.p[1] * g; } } for (const k of ["aFly", "aFlySize"]) this.set.blocks[k].needsUpdate = true;
  }


  /** The seat and the cape: one more set of blocks. Only the cape moves, a little, like cloth in still air. */
  build() {
    const ink = { ivory: [0.5, 0.45, 0.375, 0, 0, 0, 0, 0.42], gold: [0.83, 0.48, 0.15, 1, 0, 0, 0, 0.24], black: [0.012, 0.0118, 0.012, 0.3, 0, 0, 0, 0.5], glass: [0.0045, 0.0042, 0.0045, 0.1, 0, 0, 0, 0.62] }, s = this.s, c = (this.cape = new Cape(s.level > 0)), hook = (this.hook = V(0, 0.99, -0.42).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.04)).add(V(0, HIP + 0.5, 0))), F = 12.566;
    c.at = function (u, v, k) {
      const r = u > 0 ? 1.18 : 1, W = 0.33 + 0.6 * sm(-0.05, 0.28, v) + 1.0 * r * sm(0.22, 0.95, v), L = 3.95 * v, drop = hook.y - 0.05, yy = Math.max(0, drop - L), run = Math.max(0, L - drop), a = Math.abs(u), air = sm(0.15, 0.6, v) * (1 - sm(0.62, 0.8, v)) * 0.022 * Math.sin(this.time * 1.1 - v * 5 + u * 2.4);
      const fold = (0.008 + 0.095 * sm(0.1, 0.7, v)) * Math.cos(u * F + 0.5 * Math.sin(v * 3)) * (1 - 0.55 * sm(0, 0.4, run)); let x = u * W, z = -0.17 * sm(0.2, 0.55, Math.abs(x)) * (1 - sm(0.1, 0.5, v)) - 0.5 * sm(0.05, 0.45, v) - run * 0.75 * (1 - a * a) + fold; z += sm(0.42, 0.95, v) * sm(0.98, 2.0, Math.abs(x)) * (u > 0 ? 1.9 : 1.3);
      const tw = this.twist ?? 0, hold = 1 - sm(0.1, 0.6, v), X = x + tw * z * hold; z -= tw * x * hold + 0.055 * sm(-0.05, 0.08, v) * (1 - sm(0.45, 0.8, v)); x = X; this.K[k] = hook.x + x; this.K[k + 1] = yy + 0.05 + 0.055 * sm(0, 0.3, run) * (1 + Math.cos(u * F)) * 0.6; this.K[k + 2] = hook.z + z - Math.abs(air); };
    c.goal = 1; const still = new THREE.Quaternion(); for (let i = 0; i < 80; i++) c.step(1 / 30, 0, hook, still);
    const list = c.tiles.map((t, i) => ({ p: [0, 0, 0], s: [0.1, 0.1, t.t], color: 0, cut: t.cut, bend: [...c.C.subarray(i * 4, i * 4 + 4), ...c.D.subarray(i * 4, i * 4 + 4)], plate: true, ink: t.color === COLOR.brass ? ink.gold : ink.ivory })), nCape = list.length, box = (x, y, z, a, b, d, k, cut = 0) => list.push({ p: [x, y, z], s: [a, b, d], color: 0, cut, bend: [0, 0, 0, 0, 0, 0, 0, 0], ink: ink[k] });
    const y = SEAT; box(0, y - 0.09, 0.02, 1.72, 0.18, 1.1, "black", 1); box(0, y - 0.205, 0.02, 1.62, 0.04, 1.0, "gold"); box(0, y / 2 - 0.1, 0.02, 1.4, y - 0.27, 0.86, "black", 1); box(0, 0.025, 0.02, 1.56, 0.05, 1.0, "gold");
    this.firstScreen = list.length; { const G = SCREEN, W = G.w + G.rim, H = G.h + G.rim, rim = (x, y, a, b) => box(x, y, G.z, a, b, G.thick, "gold"); box(0, 0, G.z - 0.012, 2 * G.w + 0.04, 2 * G.h + 0.04, 0.045, "glass"); for (const e of [-1, 1]) { rim(0, e * (H - 0.036), 2 * W, 0.072); rim(e * (W - 0.036), 0, 0.072, 2 * H - 0.146); rim(0, e * (G.h + 0.018), 2 * G.w + 0.072, 0.034); rim(e * (G.w + 0.018), 0, 0.034, 2 * G.h - 0.002); } }
    this.stood = new Cape(s.level > 0); this.stood.goal = 1; const n = list.length, f = (k) => new Float32Array(n * k), C = (this.seat = { n, nPlates: nCape, list, robot: new Uint8Array(n), P: f(4), Q: f(4), S: f(4), LA: f(4), LE: f(4), dim: new Float32Array([1]) }); this.nCape = nCape; const q = (this.turn = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), YAW));
    list.forEach((b, i) => { const p = V(...b.p).applyQuaternion(q); C.P.set([p.x, p.y, p.z, 2.001], i * 4); C.Q.set([q.x, q.y, q.z, q.w], i * 4); C.S.set([...b.s, 0], i * 4); C.LA.set(b.ink.slice(0, 4), i * 4); C.LE.set(b.ink.slice(4), i * 4); });
    const M = (this.set = s.crowd(C, 1)); M.all.visible = !this.live; for (const m of M.shadow) m.visible = !this.live; for (const m of [M.meshes[2], M.meshes[3]]) m.visible = !!s.mirrorOn; this.stepCape(0); for (const a of M.fly) a.needsUpdate = true;
  }
  /** Sitting next to the gold, or standing behind a screen. */
  setMode(stand) {
    if (this.stand === stand) return; const s = this.s; const fresh = this.live && this.T === 0 && this.dir > 0; this.stand = stand; s.sit = stand ? null : this.pose; if (!fresh) this.grow = 1; this.sizes(); for (const a of this.set.fly) a.needsUpdate = true; this.dust.fat = stand ? 1 : 1.25; this.model.depth = stand ? 1.12 : 0.55; this.bridge.depth = stand ? 0.5 : 0.2; this.bridge.size = stand ? 0.95 : 0.9; this.model.size = stand ? 1.5 : 1.86;
    if (fresh) { this.board(0); this.cape.reset(); this.stood.reset(); this.free3 = { k: null, phase: "", t: 0 }; s.restHands = { L: "offer", R: "hang" }; this.seatPose(0); return; } if (this.live) { if (this.dir < 0) { this.T = 0; return this.leaveStage(); } this.T = this.end; this.mood(1); this.seatPose(9); this.cape.goal = this.cape.out = 1; this.gathered = true; this.dust.gone = false; this.board(0); if (this.dust.shape === "ring") this.dust.jump("mist"); if (this.part < 0) this.enter(this.startAt ?? 0); }
    this.board(0); this.free3 = { k: null, phase: "", t: 0 }; const of = stand ? { L: "tHold", R: "tHold" } : { L: "sKnee", R: "sKnee" }; s.restHands = of; s.act.until = 0; s.hands = { L: GESTURES[of.L](-1, s.time, { target: [0, 0, 0] }), R: GESTURES[of.R](1, s.time, { target: [0, 0, 0] }) }; if (stand) { const c = this.stood; c.reset(); c.goal = 1; this.settle = 1.2; }
  }
  /** Puts the board where the layout wants it. The screen tips when a part goes by. */
  board(dt) {
    if (!this.stand) { if (this.spot) setBoard(this.spot.o, this.spot.q, this.spot.k); this.dust?.lay(); return; } const G = SCREEN, t = this.s.time, e = clamp((t - this.tipAt) / 1.1), sway = this.calm ? 0 : 1, wave = (this.tipped = damp(this.tipped ?? 0, e < 1 ? Math.sin(Math.PI * e) * (1 - 0.35 * e) * this.tipWay : 0, 11, dt)), up = Math.abs(wave); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(G.lean + 0.03 * up + 0.004 * sway * Math.sin(t * 0.9), 0.02 * sway * Math.sin(t * 0.5), -0.085 * wave + 0.006 * sway * Math.sin(t * 0.7))); setBoard(G.at.clone().add(V(0, 0.012 * sway * Math.sin(t * 1.5) + 0.015 * up, 0.03 * up)), q, G.k); this.dust?.lay();
    const C = this.seat, p = V(); if (C) for (let i = this.firstScreen; i < C.n; i++) { p.set(...C.list[i].p).applyQuaternion(q).add(BOARD.o); C.P.set([p.x, p.y, p.z], i * 4); C.Q.set([q.x, q.y, q.z, q.w], i * 4); } if (this.set) for (const k of ["aFly", "aFlyTurn"]) this.set.blocks[k].needsUpdate = true;
  }
  stepCape(dt) {
    if (this.stand) { const c = this.stood, C = this.seat, B = this.s.uniforms.uBones.value, o = BONES.chest * 8, q = new THREE.Quaternion(B[o + 4], B[o + 5], B[o + 6], B[o + 7]), hook = V(0, 0.99, -0.42).applyQuaternion(q).add(V(B[o], B[o + 1], B[o + 2])); if (this.settle) { for (let i = 0; i < 60; i++) c.step(1 / 30, this.s.time, hook, q); this.settle = 0; } c.step(dt, this.s.time, hook, q); C.P.set(c.P); C.Q.set(c.Q); C.S.set(c.S); for (let i = 0; i < this.nCape; i++) C.P[i * 4 + 3] = 2.001; const A = this.set.plates; A.aCurve.array.set(c.C); A.aShape.array.set(c.D); for (const k of ["aFly", "aFlyTurn", "aFlySize", "aCurve", "aShape"]) A[k].needsUpdate = true; return; }
    const c = this.cape, C = this.seat, q = this.turn, still = (this.still ??= new THREE.Quaternion()), p = V(), r = new THREE.Quaternion(); c.twist = this.pose.twist; c.step(dt, this.s.time, this.hook, still);
    for (let i = 0; i < this.nCape; i++) { const a = i * 4; p.fromArray(c.P, a).applyQuaternion(q); r.fromArray(c.Q, a).premultiply(q); C.P[a] = p.x; C.P[a + 1] = p.y; C.P[a + 2] = p.z; r.toArray(C.Q, a); for (let k = 0; k < 3; k++) C.S[a + k] = c.S[a + k]; }
    const A = this.set.plates; A.aCurve.array.set(c.C); A.aShape.array.set(c.D); for (const k of ["aFly", "aFlyTurn", "aFlySize", "aCurve", "aShape"]) A[k].needsUpdate = true;
  }

  // ---------- the story
  /** Goes to a part. dir says whether the reader moved on or came back. */
  enter(i) { i = clamp(i, 0, PARTS.length - 1); if (i === this.part) return; const way = i > this.part ? 1 : -1; if (this.stand && this.part >= 0 && !this.calm) { this.tipAt = this.s.time; this.tipWay = way; } this.dust.slide = this.stand ? way : 0; this.part = i; this.line = -1; this.clock = 0; this.pick = null; if (PARTS[i].key !== "next") this.bridge.stop(); else this.bridge.start(); this.dust.rings.material.uniforms.uPick.value = -9; this.onPart?.(i); this.read(0); }
  /** How long a line takes to read, in seconds. */
  static time(text) { return text ? 1.3 + text.split(" ").length * 0.27 : 9; }
  read(j) {
    const P = PARTS[this.part], D = this.dust, [text, b] = P.lines[j]; this.line = j; this.clock = 0; this.beat = b; this.done = 0; if (b.model) { this.model.start(); this.model.step(0); } else this.model.stop(); if (b.bridge) this.bridge.says(j); this.tapped = false; this.say(null); this.onLine?.(this.part, j);
    this.lookAt = b.look; this.target = b.target ?? this.target; this.lateHands = b.go && this.dust.shape !== "palm" && this.dust.shape !== b.go[0] ? b.hands : null; this.handsNow = this.lateHands ? ["sKnee", "sKnee"] : b.hands; this.since = this.s.time; if (!this.reacting) this.s.feel(b.face, 999); D.pace = this.calm ? 99 : j === 0 ? 0.75 : P.key === "path" ? (b.travel - D.travel) / Math.max(1, About.time(text) - 1.6) : 0.75;
    const map = P.key === "path" || P.key === "now"; D.edgeGoal = P.key === "now" ? 0.42 : P.key === "path" ? 0.16 : 0; D.paneGoal = P.key === "who" ? 0.62 : 0.86; D.travelGoal = map ? (P.key === "now" ? 5 : D.travelGoal) : 0; D.trailOn = P.key === "now" ? 0.0 : 1; if (!map) D.travel = 0; if (P.key === "path" && j === 0) { D.travel = 0; D.travelGoal = 0; } if (P.key === "now") D.travel = 5;
    if (b.go) D.go(...b.go); if (this.part === 1 && D.shape !== "us") D.go("us", { sec: 1.4, stagger: 0.8 }); if (this.part === 2 && j > 0 && D.shape !== "map") D.go("map", { order: "far", sec: 1, stagger: 1.4 });
  }
  say(text, stop = -9) { this.said = text; this.dust.rings.material.uniforms.uPick.value = stop; this.onSay?.(text, stop); }
  /** Moves on by itself. A touch holds it back for three seconds. */
  tell(dt) {
    const P = PARTS[this.part], [text, b] = P.lines[this.line], D = this.dust, t = (this.clock += dt);
    if (this.lateHands && t > 0.75) { this.handsNow = this.lateHands; this.lateHands = null; } if (b.travel && t > (b.wait ?? 0.2) && D.travelGoal < b.travel) D.travelGoal = b.travel; if (b.after && t > b.after[0] && !(this.done & 1)) { this.done |= 1; if (D.shape === b.go[0]) D.go(...b.after[1]); } if (b.then && t > b.then[0] && !(this.done & 2)) { this.done |= 2; this.handsNow = b.then[1]; }
    if (b.tap && t > 0.95 && !this.tapped) { this.tapped = true; D.ripple(...this.place(b.tap)); }
    if (this.part === 1 && this.line === 1) this.target = D.travel < 1.6 ? "bentonville" : D.travel < 2.3 ? "littlerock" : "albany"; if (this.part === 1 && this.line === 1) this.handsNow = ["sKnee", "sPoint"];
    if (!this.auto || this.idle < 3 || t < Math.max(About.time(text), b.long ?? 0)) return; if (this.line < P.lines.length - 1) return this.read(this.line + 1); if (this.part < PARTS.length - 1 && t > Math.max(About.time(text) + 1.6, b.long ?? 0)) this.enter(this.part + 1);
  }
  get hint() { return this.beat?.hint ?? PARTS[this.part]?.hint ?? ""; }
  place(p) { return Array.isArray(p) ? p : PLACES[p]; }

  // ---------- the visitor
  boardAt(ray) { const n = BOARD.out, k = n.dot(BOARD.o.clone().sub(ray.origin)) / n.dot(ray.direction), p = ray.origin.clone().addScaledVector(ray.direction, k).sub(BOARD.o); return { x: p.dot(BOARD.ax) / BOARD.k, y: p.dot(BOARD.up) / BOARD.k }; }
  /** A finger moves over the picture. */
  move(x, y, down = false) { const was_ = this.lastX; this.lastX = x; if (down && this.model.on && (this.turning || this.model.hit(this.s.ray(x, y)))) { if (this.turning && was_ !== undefined) this.model.drag(x - was_); this.turning = true; this.idle = 0; this.dust.finger = null; return true; } const f = this.boardAt(this.s.ray(x, y)), D = this.dust, was = D.finger; this.fingerAt = { x: (x / this.s.w) * 2 - 1, y: 1 - (y / this.s.h) * 2 }; const on = Math.abs(f.x) < 2.7 && Math.abs(f.y) < 1.75; if (!on || !down) { D.finger = null; return on; } this.idle = 0; if (was) { was.vx = was.vx * 0.5 + (f.x - was.x) * 9; was.vy = was.vy * 0.5 + (f.y - was.y) * 9; was.x = f.x; was.y = f.y; } else D.finger = { ...f, vx: 0, vy: 0 }; return on; }
  leave() { this.turning = false; this.lastX = undefined; this.dust.finger = null; this.fingerAt = null; }
  /** A tap: the bridge, a stop, a light, or the robot itself. Says what it was. */
  tap(x, y) {
    const s = this.s, ray = s.ray(x, y), D = this.dust, f = this.boardAt(ray), on = Math.abs(f.x) < 2.3 && Math.abs(f.y) < 1.45; this.idle = 0; if (this.part === 4) { const what = this.bridge.hit(ray); if (what === "people" && this.onSend) { this.onSend(); return what; } if (what) { this.bridge.light(); this.s.feel("joyful", 1.4); this.reactUntil = this.s.time + 1.4; return "bridge"; } } if (this.model.hit(ray)) { const w = this.model.flip(); if (w !== "none") { this.s.feel("joyful", 1.4); this.reactUntil = this.s.time + 1.4; return w; } return "wait"; }
    const body = s.pick(ray); if (on && this.part === 1) { const i = this.near(f); if (i >= 0) return this.stop(i); } if (body && (!on || f.y > 1.05 || this.part === 4 || /^(hand|arm|face|chest|shoulder)/.test(body.name))) return this.react(body.name);
    if (on && this.part !== 4) { D.ripple(f.x, f.y); this.gestureAt(f.x, f.y); if (this.part === 2) this.say(EXTRA[this.extra++ % EXTRA.length]); return "ripple"; } if (body) return this.react(body.name); return "none";
  }
  near(f) { let best = -1, m = 0.34; STOPS.forEach((q, i) => { if (q.again || D_(this) + 0.05 < i) return; const p = PLACES[q.at], d = Math.hypot(p[0] - f.x, p[1] - f.y); if (d < m) { m = d; best = i; } }); return best; }
  /** Opens a stop of the journey. Bentonville has two, one tap after the other. */
  stop(i) { this.idle = 0; const twin = STOPS.findIndex((q, k) => k !== i && q.at === STOPS[i].at); if (twin >= 0) { const reached = D_(this) >= Math.max(i, twin) - 0.05; if (this.pick === i && reached) i = twin; } this.pick = i; const p = PLACES[STOPS[i].at]; this.dust.ripple(...p); this.gestureAt(...p); this.say(STOPS[i].more, i); return "stop:" + i; }
  gestureAt(x, y) { const p = onBoard(x, y, 0.05); this.gest({ R: "sPoint" }, 1.5); this.poke = [p.x, p.y, p.z]; this.pokeUntil = this.s.time + 1.5; this.s.feel("curious", 1.5); this.reactUntil = this.s.time + 1.5; }
  gest(h, sec, more = {}) { if (this.stand) this.quick = { ...h, until: this.s.time + sec + 0.35 }; else this.s.gesture(h, sec, { target: [0, 0, 0], ...more }); }
  react(name) {
    const s = this.s; s.wonder = 1; s.blink.at = s.time; const two = (h, face, sec, more = {}) => { this.gest(h, sec, more); s.feel(face, sec); this.reactUntil = s.time + sec; }; if (name === "face") { const n = (this.faceTurn = ((this.faceTurn ?? -1) + 1) % 4); two(n === 1 ? { L: "sChin" } : {}, ["winking", "thinking", "joyful", "star-struck"][n], 1.9); s.leanGoal = n % 2 ? 0.7 : -0.7; }
    else if (/handL|armL|foreL|leftHand|left/i.test(name)) two({ L: "sFive" }, "joyful", 1.7); else if (/hand|arm/i.test(name)) two({ L: "sWave" }, "joyful", 1.9); else if (name === "chest") two({ R: "sHeart" }, "proud", 2); else two({}, "surprised", 1.2); return "body:" + name;
  }
  get reacting() { return this.s.time < this.reactUntil; }

  // ---------- every frame
  /** What the robot points at, in the room. */
  aim() { return this.poke ? V(...this.poke) : this.target === "corner" ? this.model.grip() : onBoard(...this.place(this.target ?? "atlanta"), 0.05); }
  /** One hand always stays on the frame. The other lifts off it first, and comes back the same way. */
  stepGrip(dt) {
    const s = this.s, t = s.time, H = this.free3, q = this.quick && t < this.quick.until ? this.quick : null, now = q ?? { L: this.handsNow[0], R: this.handsNow[1] }; let want = null, name = null; for (const k of ["R", "L"]) { const n = now[k] && (STAND[now[k]] ?? "tHold"); if (n && n !== "tHold") { want = k; name = n; break; } }
    if (want && /tPoint|tTap/.test(name)) want = H.k && H.phase === "on" && Math.abs(s.act.target[0]) < 0.4 ? H.k : s.act.target[0] < 0 ? "L" : "R"; H.t += dt;
    if (!H.k) { if (want) Object.assign(H, { k: want, phase: "out", t: 0 }); } else if (H.phase === "in") { if (H.t > 1.0) H.k = null; } else if (H.k !== want) Object.assign(H, H.phase === "out" ? { phase: "in", t: 1 - 0.4 * clamp(H.t / 0.34), rest: Array(19).fill(0) } : { phase: "in", t: 0 }); else if (H.phase === "out" && H.t > 0.34) Object.assign(H, { phase: "on", t: 0 });
    for (const [k, d] of [["L", -1], ["R", 1]]) { const mine = H.k === k; s.restHands[k] = !mine ? "tHold" : H.phase === "on" ? name ?? "tLift" : "tLift"; if (!mine) s.hands[k] = onFrame(d, 0, 0); else if (H.phase === "out") { LIFT.e = sm(0, 0.34, H.t); s.hands[k] = GESTURES.tLift(d); H.rest = null; } else if (H.phase === "in" && H.t < 0.55) { LIFT.e = 1; H.rest = null; } else if (H.phase === "in") { LIFT.e = 1; const h = s.hands[k]; H.rest ??= GESTURES.tLift(d).map((v, i) => h[i] - v); LIFT.e = 1 - sm(0.6, 1.0, H.t); const f = 1 - sm(0.55, 0.72, H.t); s.hands[k] = GESTURES.tLift(d).map((v, i) => v + H.rest[i] * f); } else LIFT.e = 1; }
  }
  stepLook(dt) {
    const s = this.s, t = s.time; let x = 0, y = 0; if (this.fingerAt && this.idle < 2.5) { x = this.fingerAt.x * 0.9; y = clamp(this.fingerAt.y * 1.5 - 0.1, -1, 1); } else if (this.lookAt === "words") { x = this.stand ? 0.05 : 0.8; y = this.stand ? 0.7 : 0.4; } else if (this.lookAt === "board") { const p = this.aim(); if (this.stand) { x = clamp(p.x * 0.3, -0.6, 0.6); y = -0.95; } else { x = clamp(0.72 + (p.x - BOARD.o.x) * 0.1, 0.4, 1); y = clamp((p.y - 3.6) * 0.3, -0.8, 0.3); } }
    if (this.reacting && !this.poke) { x *= 0.2; y *= 0.2; } x += 0.04 * Math.sin(t * 0.7); y += 0.03 * Math.sin(t * 0.9 + 1); this.want.x = damp(this.want.x, x, 4.2, dt); this.want.y = damp(this.want.y, y, 4.2, dt); const w = this.want, S = this.pose; S.head[0] = 0.02 - w.y * 0.3; S.head[1] = -YAW + w.x * 0.62; S.head[2] = 0.05 + 0.05 * Math.sin(t * 0.31) + s.lean * 0.16; S.bow = 0.04 + 0.05 * clamp(-w.y); S.twist = 0.06 * w.x; s.look.gx = x; s.look.gy = clamp(y, -1, 0.9); s.look.idle = 0.5;
  }
  step(dt) {
    const s = this.s; if (!this.on) return s.step(dt); dt = Math.min(dt, 0.05); const moving = this.live && (this.dir < 0 || this.T < this.end); this.idle += dt; if (this.part >= 0) this.tell(dt); this.layout(); this.board(dt); this.stepLook(dt); if (s.time > (this.pokeUntil ?? 0)) this.poke = null; if (!this.reacting && s.mood.name !== this.beat?.face && this.beat) s.feel(this.beat.face, 999);
    s.act.target = this.aim().toArray(); s.act.from = 0; s.idle = 0; if (moving) { this.stepIn(dt); if (!this.on) return s.step(dt); } else s.yaw = s.yawGoal = s.yawSpeed = 0; if (moving) ; else if (this.stand) this.stepGrip(dt); else { this.pose.rest.L = this.handsNow[0]; this.pose.rest.R = this.handsNow[1]; }
    s.step(dt); { const B = s.uniforms.uBones.value, o = this.handBone ??= BONES.handR * 8, q = new THREE.Quaternion(B[o + 4], B[o + 5], B[o + 6], B[o + 7]); this.dust.palmGoal.set(0.0, -0.22, 0.34).applyQuaternion(q).add(V(B[o], B[o + 1], B[o + 2])); } this.model.step(dt); this.bridge.step(dt); this.dust.step(dt); if (!this.calm || this.stand) this.stepCape(this.calm ? 0.001 : dt);
  }
  /** Wide: robot on the left, gold on the right, the words over the gold. Tall: words on top, and the robot holds the screen under them.
   *  free: the parts of the height the words and the footer take. zone: the box the gold may use, in pixels. */
  layout() {
    const s = this.s, w = s.w, h = s.h, key = [w, h, this.reach, this.left, this.upright, ...this.free, ...(this.zone ?? [])].join(); if (key === this.laid) return; this.laid = key; const wide = (this.wide = !this.upright && (!!this.zone || w / h > 1.05)), tan = Math.tan((26 * Math.PI) / 360), E = (this.eye = {});
    if (wide) { const high = h <= 480 ? 7.2 : Math.max(5.75, this.reach ? (4.35 * h) / this.reach : 0), ppu = h / high, d = high / (2 * tan), rx = Math.max((h <= 480 ? 0.13 : 0.2) * w, 2.0 * ppu), z = 0.7, near = (d - z) / d, [x0, y0, x1, y1] = this.zone ?? [w * 0.43, h * 0.42, w * 0.985, h * 0.92]; Object.assign(E, { d, x: (w / 2 - rx) / ppu, y: (h * 0.955 - h / 2) / ppu, up: 0.5 });
      const k = (Math.min((x1 - x0) / 4.75, (y1 - y0) / 3.0) / ppu) * near, lean = 0.1; this.spot = { o: V(E.x + (((x0 + x1) / 2 - w / 2) / ppu) * near, E.y + ((h / 2 - (y0 + y1) / 2) / ppu) * near + (0.5 * z) / d, z), q: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -lean), k }; }
    else { const [top, low] = this.free, room = Math.max(0.3, 1 - top - low), high = Math.max(6.15 / room, (this.upright ? 6.3 : 5.62) * (h / (w - this.left))), ppu = h / high, d = high / (2 * tan) + 0.6, gap = Math.max(0, room * h - 6.15 * ppu); Object.assign(E, { d, x: -this.left / 2 / ppu, y: (h * (1 - low) - gap * 0.4 - 0.10 * ppu - h / 2) / ppu, up: 0.7 }); }
    const was = this.stand; this.setMode(!wide); this.board(0); this.model.lay(); if (was === null) { const p = V(...s.hands.R.slice(0, 3)); this.dust.palmGoal.copy(p); this.dust.palm.copy(p).add(V(0, 0.2, 0.3)); }
  }
  camera() {
    const s = this.s, c = s.camera, E = this.eye, t = s.time, part = this.live ? sm(0, 0.8 * this.end, this.T) : 1; if (!E || !this.on) return; const p0 = part < 1 ? c.position.clone() : null, q0 = part < 1 ? c.quaternion.clone() : null, n0 = c.near; const sway = this.calm ? 0 : 0.10 * Math.sin(t * 0.19), w = this.want ?? { x: 0, y: 0 }; if (!E) return; c.position.set(E.x + sway - w.x * 0.10, E.y + E.up, E.d); c.lookAt(E.x, E.y, 0); c.near = E.d * 0.2; if (p0) { c.position.lerpVectors(p0, c.position.clone(), part); c.quaternion.copy(q0.slerp(c.quaternion.clone(), part)); c.near = Math.min(c.near, n0); } c.updateProjectionMatrix(); c.updateMatrixWorld(); s.uniforms.uHorizon.value = V(0, 0, -6).project(c).y * 0.5 + 0.5; s.uniforms.uEye.value.copy(c.position); s.mirrorEye?.copy(c.position);
  }
  /** Where the screen it holds ends on the right, in pixels, so a name can stay inside the frame. On a wide window there is no frame. */
  edge() { return this.stand ? (onBoard((SCREEN.w - 0.03) / BOARD.k, 0, 0.02).project(this.s.camera).x * 0.5 + 0.5) * this.s.w : this.s.w; }
  /** Where a stop is on the screen, for its name. */
  screen(at) { const p = onBoard(...PLACES[at], 0.02).project(this.s.camera); return [(p.x * 0.5 + 0.5) * this.s.w, (0.5 - p.y * 0.5) * this.s.h]; }
}
const D_ = (me) => me.dust.travel;
