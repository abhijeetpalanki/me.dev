// One stage: the blocks, the face, the floor and the light. About a dozen draw calls a frame.
import { TYPE } from "./type.js";
import * as THREE from "three";
import { BONES, BONE_COUNT, CABLES, CHEST, HEAD, robotPieces, COLOR, random } from "./robot.js";
import { BEAT, GESTURES, POSE_SIZE, solvePose } from "./pose.js";
import { Logo, Melt, stones } from "./logo.js";
import { Split } from "./points.js";
import { AIR, LOGO_, Shift, ROBOT, STAIRS } from "./shift.js";
import { Armor, buildStairs, groupOf, FRONT, PLAQUES, STEPS, riseAt, stepAt } from "./jobs.js";
import { JOBS } from "../content/jobs.ts";
import { Walker } from "./walk.js";
import { Cape, dress, Suit } from "./suit.js"; import { jacket } from "./jacket.js";
import { Crew, kitPieces, REACH, U as SMALL } from "./crew.js";
import { MEDAL, signOf, SKILLS, WORKPLACES } from "../content/skills.ts";
import { SIGNS } from "../content/tour.ts";
import { DIMS, House, SPOT } from "./house.js";
import { Ball } from "./ball.js";
import { Bounce } from "./bounce.js";
import { Cricket } from "./cricket.js";
import { Heart } from "./heart.js";
import { Squat } from "./squat.js";
import { Board, Curtain, POINT, SHARE, Sparks } from "./extras.js";
import * as S from "./shaders.js";
import { DRAWN, HIGH, sketch, WIDE } from "./sketches.js";

const { Vector3, Vector4 } = THREE;
/** The words on the robot's board are easy to read from this width on, in pixels. */
const READS = 250;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const ARMS = new Set(Object.entries(BONES).filter(([k]) => /^(arm|fore|elbow|hand|brow|f\d|th[abc])/.test(k)).map((e) => e[1]));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
/** White, black and gold. uCoat is how metallic and how rough the paint is. */
export const LOOK = { uMain: [0.6, 0.555, 0.48], uSecond: [0.4, 0.365, 0.31], uCoat: [0, 0.24], uRim: [1.5, 1.75, 2.1], uAir: [0.06, 0.06, 0.064], uBackA: [0.075, 0.07, 0.066], uBackB: [0.011, 0.0105, 0.0105] };
export const LEVELS = [
  { name: "full", detail: 1, shadow: 1024, mirror: true, pixels: 2, grid: 3, fine: true, insides: true },
  { name: "medium", detail: 1, shadow: 512, mirror: false, pixels: 1.5, grid: 3, fine: true, insides: true },
  { name: "light", detail: 1.35, shadow: 0, mirror: false, pixels: 1.25, grid: 2, fine: false, insides: true },
];

/** Eyes: width, height, upper lid (1 is open), slant. low: lower lids. mouth: curve, width, open, shift. brow: left height and turn, right height and turn. */
const eye = [0.165, 0.27, 1, 0];
const FACE = { L: eye, R: eye, low: [0, 0], mouth: [0.6, 0.17, 0, 0], brow: [0, 0.06, 0, 0.06], lamp: 1, star: 0, blush: 0, lean: 0, look: null };
export const FACES = {
  calm: {}, joyful: { low: [0.92, 0.92], mouth: [0.62, 0.23, 0, 0], brow: [0.035, -0.04, 0.035, -0.04], blush: 0.6 },
  curious: { L: [0.145, 0.22, 0.95, 0], R: [0.185, 0.31, 1, 0], mouth: [0.1, 0.07, 0, 0.03], brow: [-0.01, 0.12, 0.055, 0.02], lean: 0.8 },
  proud: { L: [0.165, 0.26, 1, 0], R: [0.165, 0.26, 1, 0], low: [0.42, 0.42], mouth: [0.58, 0.19, 0, 0], brow: [0.025, -0.02, 0.025, -0.02], blush: 0.4 },
  thinking: { L: [0.155, 0.23, 0.82, 0.1], R: [0.155, 0.25, 0.95, 0], mouth: [0, 0.1, 0, 0.09], brow: [-0.012, 0.16, 0.04, 0], look: [0.55, 0.75], lean: -0.4 },
  surprised: { L: [0.19, 0.32, 1, 0], R: [0.19, 0.32, 1, 0], mouth: [0, 0.03, 0.55, 0], brow: [0.07, -0.06, 0.07, -0.06] },
  sleepy: { L: [0.17, 0.22, 0.3, 0], R: [0.17, 0.22, 0.24, 0], mouth: [0.3, 0.1, 0, 0], brow: [-0.012, -0.1, -0.012, -0.1], lamp: 0.75, look: [0, -0.5], lean: 0.5 },
  winking: { R: [0.17, 0.035, 1, 0], low: [0.15, 0], mouth: [0.6, 0.18, 0, 0], brow: [0.03, 0, 0, 0.02], lean: -0.4 },
  determined: { L: [0.17, 0.24, 0.8, 0.42], R: [0.17, 0.24, 0.8, 0.42], mouth: [0.12, 0.12, 0, 0], brow: [-0.018, 0.3, -0.018, 0.3] },
  "star-struck": { mouth: [0.6, 0.2, 0, 0], brow: [0.045, -0.08, 0.045, -0.08], star: 1, blush: 0.6 },
};
/** The faces it goes through when someone asks for its face. */
const KIND = ["joyful", "curious", "winking", "surprised", "thinking", "proud", "sleepy", "star-struck", "calm"];
const faceNumbers = (n) => { const f = { ...FACE, ...FACES[n] }; return [...f.L, ...f.R, ...f.low, f.mouth[0], f.mouth[1], f.mouth[2], f.mouth[3], ...f.brow, f.lamp, f.star, f.blush]; };

/** What a finger can land on: bone, middle in the bone's own space, size, and how close the camera comes. */
const PARTS = {
  face: { bone: "head", at: [0, 0.52, 0.16], r: 0.47, near: 0.72 }, chest: { bone: "chest", at: [0, 0.55, 0.05], r: 0.56, near: 0.95 },
  handL: { bone: "handL", at: [0, -0.24, 0], r: 0.3, near: 0.5, hand: "L" }, handR: { bone: "handR", at: [0, -0.24, 0], r: 0.3, near: 0.5, hand: "R" },
  armL: { bone: "foreL", at: [0, -0.3, 0], r: 0.32, near: 0.75 }, armR: { bone: "foreR", at: [0, -0.3, 0], r: 0.32, near: 0.75 }, shoulderL: { bone: "armL", at: [0, -0.1, 0], r: 0.34, near: 0.65 }, shoulderR: { bone: "armR", at: [0, -0.1, 0], r: 0.34, near: 0.65 },
  hips: { bone: "pelvis", at: [0, 0, 0], r: 0.4, near: 0.8 }, thighL: { bone: "thighL", at: [0, -0.6, 0], r: 0.4, near: 0.9 }, thighR: { bone: "thighR", at: [0, -0.6, 0], r: 0.4, near: 0.9 }, kneeL: { bone: "shinL", at: [0, -0.35, 0], r: 0.46, near: 0.85 }, kneeR: { bone: "shinR", at: [0, -0.35, 0], r: 0.46, near: 0.85 },
  bootL: { bone: "footL", at: [0, -0.05, 0.1], r: 0.36, near: 0.6 }, bootR: { bone: "footR", at: [0, -0.05, 0.1], r: 0.36, near: 0.6 },
};
/** Which step of the climb gave each part its armor. */
const ARMOR_OF = { boot: 1, knee: 1, thigh: 2, hips: 2, chest: 3, shoulder: 4, arm: 4, hand: 4, face: 5 };
/** One block: flat faces joined by thin sloped edges. 24 corners, 44 triangles. */
function blockGeometry() {
  const corner = [], face = [], index = [], id = {};
  for (const [a, s] of [0, 1, 2].flatMap((a) => [[a, 1], [a, -1]])) for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const c = [0, 0, 0], f = [0, 0, 0]; c[a] = s; c[(a + 1) % 3] = p; c[(a + 2) % 3] = q; f[a] = s; id[`${a}|${c}`] = corner.length / 3; corner.push(...c); face.push(...f);
  }
  const at = (a, c) => id[`${a}|${c}`];
  const tri = (i, j, k) => {
    const P = (n) => new Vector3(corner[n * 3] + face[n * 3] * 0.2, corner[n * 3 + 1] + face[n * 3 + 1] * 0.2, corner[n * 3 + 2] + face[n * 3 + 2] * 0.2), a = P(i), n = P(j).sub(a).cross(P(k).sub(a));
    n.dot(a) > 0 ? index.push(i, j, k) : index.push(i, k, j);
  };
  for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const c = [0, 0, 0]; c[a] = s; c[(a + 1) % 3] = p; c[(a + 2) % 3] = q; return at(a, c); }); tri(v[0], v[1], v[2]); tri(v[0], v[2], v[3]); }
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3; for (const s of [1, -1]) for (const r of [1, -1]) { const c0 = [0, 0, 0], c1 = [0, 0, 0]; c0[a] = c1[a] = s; c0[b] = c1[b] = r; c0[e] = -1; c1[e] = 1; tri(at(a, c0), at(a, c1), at(b, c1)); tri(at(a, c0), at(b, c1), at(b, c0)); } }
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) { const c = [x, y, z]; tri(at(0, c), at(1, c), at(2, c)); }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("corner", new THREE.Float32BufferAttribute(corner, 3)); g.setAttribute("face", new THREE.Float32BufferAttribute(face, 3)); g.setIndex(index);
  return g;
}

/** A plate: the same block with a finer front, so it can follow the body's curve. */
function plateGeometry(n) {
  const corner = [], face = [], index = [], add = (c, f) => (corner.push(...c), face.push(...f), corner.length / 3 - 1), step = (i) => (i / n) * 2 - 1, front = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) front.push(add([step(i), step(j), 1], [0, 0, 1]));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = front[j * (n + 1) + i], b = a + 1, c = a + n + 1, d = c + 1; index.push(a, b, d, a, d, c); }
  const back = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => add([x, y, -1], [0, 0, -1])); index.push(back[0], back[2], back[1], back[0], back[3], back[2]);
  // round the edge: a slope from the front, then the side
  const walk = [[1, 0, (i) => [step(i), -1], [0, -1, 0]], [0, 1, (i) => [1, step(i)], [1, 0, 0]], [1, 0, (i) => [-step(i), 1], [0, 1, 0]], [0, 1, (i) => [-1, -step(i)], [-1, 0, 0]]], find = ([x, y]) => front[Math.round(((y + 1) / 2) * n) * (n + 1) + Math.round(((x + 1) / 2) * n)];
  const ends = []; walk.forEach(([, , at, f]) => { let was = null; for (let i = 0; i <= n; i++) { const c = at(i), hi = add([...c, 1], f), lo = add([...c, -1], f), top = find(c); if (was) { index.push(was.top, was.hi, hi, was.top, hi, top); index.push(was.hi, was.lo, lo, was.hi, lo, hi); } else ends.push({ first: hi }); was = { hi, lo, top }; if (i === n) ends[ends.length - 1].last = hi; } });
  ends.forEach((e, i) => { const next = ends[(i + 1) % 4], c = [corner[e.last * 3], corner[e.last * 3 + 1]]; index.push(find(c), e.last, next.first); });
  for (let i = 0; i < index.length; i += 3) { const P = (k) => { const o = index[i + k] * 3; return new Vector3(corner[o] + face[o] * 0.1, corner[o + 1] + face[o + 1] * 0.1, corner[o + 2] + face[o + 2] * 0.1); }, N = new Vector3(); for (let k = 0; k < 3; k++) { const o = index[i + k] * 3; N.add(new Vector3(face[o], face[o + 1], face[o + 2])); } const a = P(0); if (P(1).sub(a).cross(P(2).sub(a)).dot(N) < 0) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]; }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("corner", new THREE.Float32BufferAttribute(corner, 3)); g.setAttribute("face", new THREE.Float32BufferAttribute(face, 3)); g.setIndex(index); return g;
}
const NAMED = (test) => new Set(Object.entries(BONES).filter(([n]) => test.test(n)).map((e) => e[1])), CALVES = NAMED(/^calf/), BROWS = NAMED(/^brow/), INNER_L = NAMED(/^(thigh|shin)L$/), INNER_R = NAMED(/^(thigh|shin)R$/), HANDS = NAMED(/^(hand|f[1-4]|th)[abc]?[LR]$/);
const share = (g, attributes, count) => { for (const [k, a] of Object.entries(attributes)) g.setAttribute(k, a); g.instanceCount = count; return g; };

export class Stage {
  /** makeCanvas gives a 2D canvas for the letters; tell receives game messages. */
  constructor({ canvas, context, makeCanvas, level = 0, tell = () => {}, still = false, calm = false, lazy = false }) {
    this.renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; this.renderer.debug.checkShaderErrors = false; /* asking after each shader makes the page wait for it */ this.renderer.autoClear = false; this.renderer.info.autoReset = false;
    this.camera = new THREE.PerspectiveCamera(26, 1, 0.5, 260); this.world = new THREE.Scene(); this.shadowWorld = new THREE.Scene();
    this.makeCanvas = makeCanvas; this.still = still; this.calm = calm; this.time = 0; this.tell = tell; this.detailOn = true; this.reset(); this.zoom = null;
    this.touches = Array.from({ length: 4 }, () => new Vector4(0, -9, 0, 0)); this.touchSlot = 1; this.hover = 0; this.tapAge = 1;
    const V4 = (n) => Array.from({ length: n }, () => new Vector4()); this.uniforms = {
      uBones: { value: new Float32Array(POSE_SIZE) }, uTime: { value: 0 }, uWake: { value: 0 }, uStill: { value: still ? 0 : 1 }, uTouch: { value: this.touches }, uCore: { value: new Vector3(0, 3.8, 0) }, uDetail: { value: 1 }, uCable: { value: new THREE.Vector2(0, 0) },
      uLight: { value: new THREE.Matrix4() }, uShadow: { value: null }, uShadowOn: { value: 0 }, uEye: { value: new Vector3() }, uGlow: { value: 0.4 }, uFlip: { value: 1 }, uMirror: { value: 0 }, uTap: { value: new Vector3() },
      uAspect: { value: 1 }, uHorizon: { value: 0.3 }, uHeadP: { value: new Vector4() }, uHeadQ: { value: new Vector4() }, uFace: { value: V4(5) }, uFade: { value: 1 }, uDress: { value: 0 }, uAtlas: { value: null }, uLabels: { value: V4(6) }, uStairs: { value: new THREE.Vector2(0, 0) }, uStep: { value: new Vector3(0, 0, 0) }, uLogoP: { value: new Vector4() }, uLogoQ: { value: new Vector4() }, uMood: { value: 0 },
    };
    for (const [k, v] of Object.entries(LOOK)) this.uniforms[k] = { value: v.length === 2 ? new THREE.Vector2(...v) : new Vector3(...v) };
    this.more = []; this.moreMats = []; this.dot = new THREE.Vector2(800, 0); this.up = this.whole = false; this.changes = []; this.crewMeshes = this.houseMeshes = null; this.level = level; this.work = this.building(); if (!lazy) this.finish();
  }
  /**
   * How long this device needs for a small, fixed picture, in milliseconds: well under 2 on a graphics chip, 4 and more where the processor has to draw.
   * Two sizes are drawn, and only the difference counts, so waiting for the answer costs nobody a point.
   */
  async effort(pause) {
    const g = this.renderer.getContext(), shader = (type, text) => { const s = g.createShader(type); g.shaderSource(s, text); g.compileShader(s); return s; }, p = g.createProgram(), out = g.createFramebuffer(), pixels = g.createRenderbuffer(), one = new Uint8Array(4);
    const parts = [shader(g.VERTEX_SHADER, "#version 300 es\nvoid main(){ gl_Position=vec4(vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.,0.,1.); }"), shader(g.FRAGMENT_SHADER, "#version 300 es\nprecision highp float; out vec4 c; void main(){ vec2 p=gl_FragCoord.xy*.01; float a=0.; for(int i=0;i<64;i++){ p=vec2(sin(p.y+a),cos(p.x*1.3))+.1; a+=dot(p,p)*.1; } c=vec4(a); }")];
    for (const s of parts) g.attachShader(p, s); g.linkProgram(p); g.bindRenderbuffer(g.RENDERBUFFER, pixels); g.renderbufferStorage(g.RENDERBUFFER, g.RGBA8, 512, 512); g.bindFramebuffer(g.FRAMEBUFFER, out); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, pixels); g.useProgram(p);
    const took = (size) => { const t = performance.now(); g.viewport(0, 0, size, size); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one); return performance.now() - t; };
    took(16); await pause(); took(256); const small = took(256); await pause(); let large = took(512); if (large - small > 6) { await pause(); large = Math.min(large, took(512)); } // a second look, in case the page was busy
    g.deleteFramebuffer(out); g.deleteRenderbuffer(pixels); g.deleteProgram(p); for (const s of parts) g.deleteShader(s); this.renderer.resetState(); return (large - small) / 3;
  }
  /** Gets every shader ready while the page goes on. The picture waits for it, not the visitor. */
  async compile() { await Promise.all([this.renderer.compileAsync(this.world, this.camera), this.shadow ? this.renderer.compileAsync(this.shadowWorld, this.camera) : null]); }
  /** Everything that has to be made, a piece at a time, so that a page never stands still for it. First the logo and the robot, then the rest. */
  *building() {
    this.buildSet(); yield; const level = this.level, L = LEVELS[level]; this.detail = L.detail; yield* this.blocks(L.detail, L); this.setLevel(level); this.resize(this.w ?? 1, this.h ?? 1, this.dpr ?? 1); this.up = true; yield;
    const crewKit = yield* kitPieces(); yield; this.buildCrew(crewKit); yield; yield* this.buildHouse(); yield; this.buildChanges(this.forChanges); const L2 = LEVELS[this.level]; for (const g of [this.crewMeshes, this.houseMeshes]) g[2].visible = g[3].visible = L2.mirror; this.setFine(L2.fine); this.whole = true;
  }
  /** Works on it for a few milliseconds at a time. until: "up" for the logo and the robot, "whole" for all of it. */
  build(ms, until = "whole") { const end = performance.now() + ms; while (!this[until] && performance.now() < end) this.work.next(); return this[until]; }
  finish() { return this.build(Infinity); }
  /** The logo waits for someone. Nothing moves then but the light on it. */
  get waiting() { return this.goal === "logo" && this.melt?.u === 1 && !this.melt.on && !this.change; }
  /** Time goes by for the waiting logo without a new picture. True once it has to move. */
  waits(seconds) { if (this.awakeAt === null && !this.still && !this.script && this.waitAt + seconds > 5) return true; this.waitAt += seconds; this.time += seconds; return false; }

  /** Back to the heap, as if the page had just opened. */
  reset() {
    this.wake = 1; this.goal = "logo"; this.brisk = false; this.change = null; this.waitAt = 0; this.resting = 0; this.squad = 0; this.home = 0; this.crew?.reset(); this.house?.reset(); this.panel = 0; this.badge = 1; this.wires = 0; this.melt?.jump(true); this.shift?.jump("logo"); this.suit?.jump("robot"); this.cape?.reset(); this.capeOn = false; (this.walker ??= new Walker()).reset(); this.walker.land = 0; this.walker.landed = null; this.rise = 0; this.onStairs = 0; this.job = 0; this.jobAge = 0; this.worn = 0; this.actAge = 0; this.over = -1; this.overAge = 0; this.tip = 0; this.linger = 0; this.open = 0; this.openGoal = 0; this.spin = 0; this.yaw = 0; this.yawGoal = 0; this.yawSpeed = 0; this.awakeAt = null; this.zoom = null; this.touched = false; this.idle = 0;
    this.look = { x: 0, y: 0, gx: 0, gy: 0, idle: 9 }; this.blink = { next: 2.6, at: -1 }; this.lids = 0; this.lean = 0; this.leanGoal = 0; this.wonder = 0; this.mood = { name: "calm", until: 0 }; this.face_ = faceNumbers("calm"); this.brow = [0, 0.06, 0, 0.06]; this.joy = 0;
    this.glance = null; this.climbs = false; this.dropMoves(); this.told = null; this.act = { until: 0, L: null, R: null, number: 5, target: [0, 0, 0] }; this.hands = null; this.turnOf = { L: 0, R: 0 }; this.nextIdea = 0;
  }

  material(vertexShader, fragmentShader, extra = {}, uniforms = {}) {
    const { defines, ...rest } = extra, m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, defines: { BONES: BONE_COUNT, SHADOW_SIZE: "1024.", ...defines }, ...rest });
    m.uniforms = { ...this.uniforms, ...uniforms }; return m;
  }

  buildSet() {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material(S.BACK_VERTEX, S.BACK_FRAGMENT, { depthTest: false, depthWrite: false }));
    back.frustumCulled = false; back.renderOrder = -10;
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(16, 48).rotateX(-Math.PI / 2), this.material(S.FLOOR_VERTEX, S.FLOOR_FRAGMENT, { transparent: true })); this.floor.renderOrder = -4;
    // the face glass, bent round the front of the head
    const g = new THREE.PlaneGeometry(0.69, 0.5, 24, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * HEAD, (y + 0.4375) * HEAD, (0.362 - x * x * 1.15 - y * y * 0.25) * HEAD); }
    g.computeVertexNormals(); this.face = new THREE.Mesh(g, this.material(S.FACE_VERTEX, S.FACE_FRAGMENT)); this.face.frustumCulled = false; this.face.renderOrder = 2;
    this.world.add(back, this.floor, this.face); this.faceShape = g; this.buildLetters(); this.buildCables(); this.sparks = new Sparks(this); this.board = new Board(this); this.curtain = new Curtain(this);
    this.motes(46);
  }

  buildCables() {
    const sides = 7, steps = 18, ring = [], index = []; for (let j = 0; j <= steps; j++) for (let i = 0; i < sides; i++) ring.push((i / sides) * Math.PI * 2, j / steps);
    for (let j = 0; j < steps; j++) for (let i = 0; i < sides; i++) { const a = j * sides + i, b = j * sides + ((i + 1) % sides); index.push(a, a + sides, b, b, a + sides, b + sides); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("aRing", new THREE.Float32BufferAttribute(ring, 2)); g.setIndex(index); const four = (f) => new THREE.InstancedBufferAttribute(new Float32Array(CABLES.flatMap(f)), 4);
    g.setAttribute("aA", four((c) => [...c.pa, c.a])); g.setAttribute("aAd", four((c) => [...c.da, c.r])); g.setAttribute("aB", four((c) => [...c.pb, c.b])); g.setAttribute("aBd", four((c) => [...c.db, c.color + (c.inner ? 10 : 0)])); g.instanceCount = CABLES.length;
    this.cables = new THREE.Mesh(g, this.material(S.CABLE_VERTEX, S.CABLE_FRAGMENT, { side: THREE.DoubleSide })); this.cables.frustumCulled = false; this.cables.renderOrder = 1; this.world.add(this.cables);
  }

  motes(n) {
    const rnd = random(3), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([(rnd() - 0.5) * 7, rnd() * 5.5, (rnd() - 0.6) * 5, rnd()], i * 4);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aMote", new THREE.BufferAttribute(a, 4));
    const m = new THREE.Points(g, this.material(`attribute vec4 aMote; uniform float uTime; uniform vec2 uDot; varying float vS; void main(){ vec3 p=aMote.xyz; float t=uTime*(.05+.06*aMote.w); p.y=mod(p.y+t*2.,5.5); p.x+=sin(t*5.+aMote.w*20.)*.25; vS=aMote.w; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=(.012+.02*aMote.w)*uDot.x/-q.z; }`,
      `precision highp float; varying float vS; uniform float uTime; void main(){ vec2 p=gl_PointCoord-.5; float d=(1.-smoothstep(.05,.5,length(p))); gl_FragColor=vec4(vec3(1.,.62,.28)*d*(.12+.30*vS)*(.6+.4*sin(uTime*(1.+vS*2.)+vS*40.)),1.); }`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, { uDot: { value: this.dot } }));
    m.frustumCulled = false; m.renderOrder = 5; this.world.add(m);
  }

  setLevel(level) {
    this.level = level; const L = LEVELS[level];
    if (this.detail !== L.detail) { this.detail = L.detail; for (const step of this.blocks(L.detail, L)) void step; if (this.whole) this.buildChanges(this.forChanges); }
    this.shadow?.dispose(); this.shadow = null;
    if (L.shadow) {
      this.shadow = new THREE.WebGLRenderTarget(L.shadow, L.shadow, { depthTexture: new THREE.DepthTexture(L.shadow, L.shadow, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.uniforms.uShadow.value = this.shadow.depthTexture;
    }
    this.uniforms.uShadowOn.value = L.shadow ? 1 : 0; this.uniforms.uMirror.value = L.mirror ? 1 : 0; this.mirrorOn = L.mirror; for (const g of [this.crewMeshes, this.houseMeshes, ...this.more]) if (g) g[2].visible = g[3].visible = L.mirror;
    this.setFine(L.fine);
  }
  setFine(fine) { for (const m of [this.mats.block, this.mats.inner, this.tieMats[0], this.crewMat, this.houseMat, ...this.moreMats]) if (m && !!m.defines.FINE !== fine) { fine ? (m.defines.FINE = 1) : delete m.defines.FINE; m.needsUpdate = true; } }

  *blocks(detail, L) {
    const rnd = random(8), made = yield* robotPieces(detail, dress); yield; const tied = yield* robotPieces(detail, Object.assign((k) => jacket(k), { whole: true })); yield; const bare = made.filter((b) => !b.suit).length, tie = tied.slice(bare), suit = made.filter((b) => b.suit), all = made.filter((b) => !b.suit), outer = all.filter((b) => !b.inner), robot = [...outer.filter((b) => b.plate), ...outer.filter((b) => !b.plate), ...all.filter((b) => b.inner)], n = robot.length, nPlates = outer.filter((b) => b.plate).length, nOuter = outer.length;
    made.filter((b) => !b.suit).forEach((b, i) => (b.coat = tied[i].color)); yield;
    const pose = new Float32Array(POSE_SIZE); solvePose(this.poseState(0, true), pose);
    const height = (b) => pose[b.bone * 8 + 1] + b.p[1] * 0.6; 
    const outerOnes = Array.from({ length: nOuter }, (_, i) => i), spots = (B, list) => { const out = new Float64Array(list.length * 3); list.forEach((i, m) => { const b = robot[i], o = b.bone * 8, v = new Vector3(...b.p).applyQuaternion(new THREE.Quaternion(B[o + 4], B[o + 5], B[o + 6], B[o + 7])); out.set([v.x + B[o], v.y + B[o + 1], v.z + B[o + 2]], m * 3); }); return out; }, standing = spots(pose, outerOnes); yield;
    const names = ["aHome", "aTurn", "aSize", "aPile", "aCurve", "aShape"], data = Object.fromEntries(names.map((k) => [k, new Float32Array(n * 4)])), unseen = { p: new Float32Array(nOuter * 3), s: new Float32Array(nOuter * 3), paint: new Float32Array(nOuter * 8), order: new Float32Array(nOuter) }, seeds = new Float32Array(nOuter * 8);
    robot.forEach((b, i) => {
      data.aHome.set([...b.p, b.bone], i * 4); data.aTurn.set(b.q, i * 4); data.aSize.set([...b.s, b.color + 16 * b.cut], i * 4); data.aCurve.set(b.bend.slice(0, 4), i * 4); data.aShape.set(b.bend.slice(4), i * 4);
      const glow = b.color === COLOR.glow, a = rnd() * Math.PI * 2, r = (glow ? 0.35 : 1.75) * Math.sqrt(rnd()) * (0.75 + rnd() * 0.45), top = Math.max(0, 1.02 - r * 0.62);
      data.aPile.set([Math.cos(a) * r, Math.min(b.s[0], b.s[2]) * 0.5 + rnd() ** 1.25 * top, Math.sin(a) * r * 0.8 + 0.15, clamp((height(b) / 5.7) * 0.8 + rnd() * 0.2)], i * 4);
      if (i < nOuter) seeds.set([rnd(), rnd(), ...Array.from({ length: 3 }, () => rnd() * 2 - 1), ...new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().toArray()], i * 8);
    });
    yield; const bed = yield* stones(nOuter); yield; this.shift = new Shift({ count: nOuter, home: data.aHome, turn: data.aTurn, size: Float32Array.from(outerOnes.flatMap((i) => robot[i].s)), order: Float32Array.from(outerOnes, (i) => data.aPile[i * 4 + 3]), seeds, out: Float32Array.from(outerOnes.flatMap((i) => { const b = robot[i], v = b.plate ? new Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion(...b.q)) : BROWS.has(b.bone) ? new Vector3(0, 0, 1) : new Vector3(b.p[0], 0, b.p[2]); v.lengthSq() > 1e-4 ? v.normalize() : v.set(0, 0, 1); if (b.bone === BONES.head && v.y < -0.45) v.set(v.x * 0.5, v.y * 0.25, v.z + 0.7).normalize(); /* the chin comes in from the front, clear of the collar */ return v.toArray(); })), over: Uint8Array.from(outerOnes, (i) => (robot[i].over || (robot[i].plate && robot[i].lift >= 0.022) || CALVES.has(robot[i].bone) || BROWS.has(robot[i].bone) ? 1 : 0)), tight: Uint8Array.from(outerOnes, (i) => { const b = robot[i], n = b.plate ? new Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion(...b.q)) : null; return n && ((INNER_L.has(b.bone) && n.x > 0.35) || (INNER_R.has(b.bone) && n.x < -0.35) || (b.bone === BONES.chest && b.p[1] > 1.04) || (b.bone === BONES.head && b.p[1] < 0.3 && Math.abs(b.p[0]) < 0.3)) ? 1 : 0; }), shy: Uint8Array.from(outerOnes, (i) => (robot[i].bone === BONES.head && robot[i].p[1] < 0.35 && robot[i].p[2] < 0 && Math.abs(robot[i].p[0]) > 0.24 ? 1 : 0)), reach: Uint8Array.from(outerOnes, (i) => (HANDS.has(robot[i].bone) || (robot[i].bone === BONES.head && Math.abs(robot[i].p[0]) > 0.24 && robot[i].p[2] < 0.12) ? 1 : 0)), behind: Uint8Array.from(outerOnes, (i) => { const b = robot[i], n = b.bone === BONES.chest ? 0 : b.bone === BONES.doorL ? -CHEST.hinge[0] : b.bone === BONES.doorR ? CHEST.hinge[0] : null; if (n === null || groupOf(b) <= 0) return 0; const x = b.p[0] + n, z = b.p[2] + (n ? CHEST.hinge[2] : 0); return Math.abs(x) < 0.4 && b.p[1] > 0.2 && b.p[1] < 0.96 && z > 0.12 ? 1 : 0; }) }, { logo: (this.logo_ = new Logo(nOuter, bed)), crew: unseen, house: unseen, jobs: (this.armor = new Armor(robot, nOuter, suit)) }); this.shift.level = this.worn ?? 0; this.shift.bones = pose; this.seeds = seeds;
    yield; const least = Math.min(...outerOnes.map((i) => height(robot[i]))), tallest = Math.max(...outerOnes.map((i) => height(robot[i]))), rise = Float32Array.from(outerOnes, (i) => (height(robot[i]) - least) / (tallest - least)), loose = (i) => ARMS.has(robot[i].bone);
    yield; this.melt = new Melt(this.shift, this.logo_, standing, rise, outerOnes.map((i) => (loose(i) ? 1 : 0))); yield* this.melt.prepare(); this.melt.jump(this.goal === "logo"); this.forChanges = { robot, pose, rise, loose }; this.shift.jump(this.goal); yield;
    this.buildSuit(suit, nOuter, detail > 1); yield;
    this.onHead = outerOnes.filter((i) => robot[i].bone === BONES.head && !this.armor.group[i]); this.onFrame = outerOnes.filter((i) => !this.armor.group[i]); this.onBadge = outerOnes.filter((i) => robot[i].bone === BONES.badge);
    const part = (from, to_) => Object.fromEntries(names.map((k) => [k, new THREE.InstancedBufferAttribute(data[k].slice(from * 4, to_ * 4), 4)])), A = { plates: part(0, nPlates), blocks: part(nPlates, nOuter), inner: part(nOuter, n) };
    this.fly = []; for (const [k, a] of [["aFly", "P"], ["aFlyTurn", "Q"], ["aFlySize", "S"], ["aInk", "A"], ["aLit", "E"]]) for (const [set, from, to_] of [[A.plates, 0, nPlates], [A.blocks, nPlates, nOuter]]) { const at = (set[k] = new THREE.InstancedBufferAttribute(this.shift[a].subarray(from * 4, to_ * 4), 4)); at.setUsage(THREE.DynamicDrawUsage); this.fly.push(at); }
    this.counts = { outer: nOuter, inner: n - nOuter }; yield;
    if (this.body) { this.world.remove(this.body, this.mirror); this.shadowWorld.remove(this.caster); for (const g of this.shapes) g.dispose(); }
    const vs = S.BLOCK_POSE + S.BLOCK_VERTEX, fine = L.fine ? { FINE: 1 } : {}; this.mats ??= {
      block: this.material(vs, S.BLOCK_FRAGMENT, { defines: fine }), inner: this.material(vs, S.BLOCK_FRAGMENT, { defines: { INNER: 1, ...fine } }), mirror: this.material(vs, S.BLOCK_FRAGMENT, { side: THREE.BackSide }, { uFlip: { value: -1 }, uEye: { value: (this.mirrorEye ??= new Vector3()) } }),
      shadow: this.material(S.BLOCK_POSE + S.SHADOW_VERTEX, "precision mediump float; void main(){ gl_FragColor=vec4(1.); }"),
    };
    const low = { p: share(blockGeometry(), A.plates, nPlates), b: share(blockGeometry(), A.blocks, nOuter - nPlates) }, fineP = share(plateGeometry(L.grid), A.plates, nPlates), fineI = share(plateGeometry(2), A.inner, n - nOuter); this.shapes = [low.p, low.b, fineP, fineI];
    const mesh = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; return o; };
    const suitLow = share(blockGeometry(), this.suitParts, this.suit.n), suitFine = share(plateGeometry(L.grid), this.suitParts, this.suit.n); this.shapes.push(suitLow, suitFine); this.extra = [mesh(suitFine, this.mats.block, 0), mesh(suitLow, this.mats.mirror, -5), mesh(suitLow, this.mats.shadow, 0)]; for (const m of this.extra) m.visible = false;
    this.buildTie(tie, robot, A, nPlates, nOuter, L, mesh, vs, fine); this.body = new THREE.Group(); this.insides = mesh(fineI, this.mats.inner, 0); this.body.add(mesh(fineP, this.mats.block, 0), mesh(low.b, this.mats.block, 0), this.insides);
    this.mirror = new THREE.Group(); this.mirror.add(mesh(low.p, this.mats.mirror, -5), mesh(low.b, this.mats.mirror, -5)); this.caster = new THREE.Group(); this.caster.add(mesh(low.p, this.mats.shadow, 0), mesh(low.b, this.mats.shadow, 0));
    if (!this.stairs) { // the staircase: its own blocks, drawn only while it's there
      const list = buildStairs(), G = blockGeometry(), four = (f) => new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), 4); G.setAttribute("aHome", four((b) => [...b.p, b.order])); G.setAttribute("aSize", four((b) => [...b.s, b.color])); G.instanceCount = this.stairCount = list.length; const D = { INNER: 1, STEP: 1 };
      this.stairs = [mesh(G, this.material(vs, S.BLOCK_FRAGMENT, { defines: D }), 0), mesh(G, this.material(vs, S.BLOCK_FRAGMENT, { defines: D, side: THREE.BackSide }, { uFlip: { value: -1 }, uEye: { value: this.mirrorEye } }), -5), mesh(G, this.material(S.BLOCK_POSE + S.SHADOW_VERTEX, "precision mediump float; void main(){ gl_FragColor=vec4(1.); }", { defines: D }), 0)];
    }
    this.body.add(this.extra[0], this.tie[0]); this.mirror.add(this.extra[1], this.tie[1]); this.caster.add(this.extra[2], this.tie[2]); this.body.add(this.stairs[0]); this.mirror.add(this.stairs[1]); this.caster.add(this.stairs[2]);
    this.world.add(this.body, this.mirror); this.shadowWorld.add(this.caster);
  }
  /** The jacket for Contact: its lapels, bow tie and cuffs are blocks of their own, and the robot's own blocks change color. uDress says how much of it is on. */
  buildTie(list, robot, A, nPlates, nOuter, L, mesh, vs, fine) {
    for (const [set, from] of [[A.plates, 0], [A.blocks, nPlates]]) { const W = set.aPile.array; for (let i = 0; i < W.length / 4; i++) { const b = robot[from + i]; W[i * 4 + 3] = Math.min(W[i * 4 + 3], 0.999) + (b.coat !== b.color ? b.coat + 1 : 0); } }
    const n = list.length, four = (f) => new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), 4), none = () => [0, 0, 0, 0], T = { aHome: four((b) => [...b.p, b.bone]), aTurn: four((b) => b.q), aSize: four((b) => [...b.s, b.color + 16 * b.cut]), aPile: four(() => [0, 0, 0, 20]), aCurve: four((b) => b.bend.slice(0, 4)), aShape: four((b) => b.bend.slice(4)), aFly: four(none), aFlyTurn: four(none), aFlySize: four(none), aInk: four(none), aLit: four(none) };
    this.tieOn ??= { value: 0 }; this.tieMats ??= [this.material(vs, S.BLOCK_FRAGMENT, { defines: fine }, { uDress: this.tieOn }), this.material(vs, S.BLOCK_FRAGMENT, { side: THREE.BackSide }, { uFlip: { value: -1 }, uEye: { value: (this.mirrorEye ??= new Vector3()) }, uDress: this.tieOn }), this.material(S.BLOCK_POSE + S.SHADOW_VERTEX, "precision mediump float; void main(){ gl_FragColor=vec4(1.); }", {}, { uDress: this.tieOn })];
    const big = share(plateGeometry(L.grid), T, n), low = share(blockGeometry(), T, n); this.shapes.push(big, low); this.tie = [mesh(big, this.tieMats[0], 0), mesh(low, this.tieMats[1], -5), mesh(low, this.tieMats[2], 0)]; this.tieList = list; for (const m of this.tie) m.visible = false;
  }
  /** Dressed for Contact, from 0 to 1. The loose pieces shrink away while the robot is on its way to or from another shape. */
  stepTie() { const D = this.uniforms.uDress.value, C = this.change, M = this.melt.u; let k = 1; if (C) { const at = C.ends[0] === "robot" ? C.u : C.ends[1] === "robot" ? 1 - C.u : 1; k = 1 - smooth(0.02, 0.14, at); } else if (this.shift.goal === "crew" || this.shift.goal === "house") k = 0; if (M > 0 || this.melt.on) k = 1 - smooth(0.02, 0.14, M); this.tieOn.value = D * k; for (const m of this.tie) m.visible = this.tieOn.value > 0.001; }
  /** The changes by gold points: the robot into the crew, the robot into the house, and the crew's cube straight into the house. They take a moment to work out, so it's done bit by bit. A block that isn't seen starts from a free spot of its own. */
  buildChanges({ robot, pose, rise, loose }) {
    const F = this.shift, C = this.crew, H = this.house, one = { name: "robot", n: F.n, set: F, rest: F.resting(pose), first: rise.map((v) => 1 - v), long: Float32Array.from({ length: F.n }, (_, i) => Math.max(...robot[i].s)), loose, live: (i, R, s) => { const b = i * 3, v = F.onBody(i, F.bones); for (let k = 0; k < 7; k++) R[k] = v[k]; for (let k = 0; k < 3; k++) s[k] = F.size[b + k]; } };
    const many = (name, C, first, loose) => ({ name, n: C.m, set: C, rest: C.rest, first, long: C.long, loose, live: (i, R, s) => { const a = i * 4; for (let k = 0; k < 3; k++) { R[k] = C.P[a + k]; s[k] = C.S[a + k]; } for (let k = 0; k < 4; k++) R[3 + k] = C.Q[a + k]; if (s[0] + s[1] + s[2] < 1e-3) for (let k = 0; k < 3; k++) R[k] = C.rest[i * 7 + k]; } }), six = many("crew", C, null, () => false), house = many("house", H, Float32Array.from({ length: H.m }, (_, i) => clamp(1 - H.rest[i * 7 + 1] / 6.2)), () => false);
    this.split = new Split(F, one, six, { time: 2.9 }); this.moveIn = new Split(F, ...(H.m <= F.n ? [house, one] : [one, house]), { time: 3.1, cols: 36 }); this.unfold = new Split(F, house, six, { time: 3.3 }); this.changes = [this.split, this.moveIn, this.unfold]; this.change = null;
  }
  plainMesh(g, m, order) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.visible = false; return o; }
  /** Draws a set that writes its own places: its plates, its plain blocks, their mirror images and their shadows. */
  crowd(C, dims) {
    const n = C.n, k = C.nPlates, D = Object.fromEntries(["aHome", "aTurn", "aSize", "aPile", "aCurve", "aShape"].map((name) => [name, new Float32Array(n * 4)])), fly = [];
    for (let i = 0; i < n; i++) { const b = C.list[i]; D.aHome.set(b ? [...b.p, 0] : [i * 0.37, 0, 0, 0], i * 4); D.aTurn.set([0, 0, 0, 1], i * 4); D.aSize.set(b ? [...b.s, (b.color === 9 ? COLOR.glow : b.color) + 16 * b.cut] : [0.1, 0.1, 0.1, 0], i * 4); D.aPile.set([0, 0, C.robot[i], 0], i * 4); if (b) { D.aCurve.set(b.bend.slice(0, 4), i * 4); D.aShape.set(b.bend.slice(4), i * 4); } }
    const part = (from, to) => { const A = {}; for (const name in D) A[name] = new THREE.InstancedBufferAttribute(D[name].slice(from * 4, to * 4), 4); for (const [name, a] of [["aFly", "P"], ["aFlyTurn", "Q"], ["aFlySize", "S"], ["aInk", "LA"], ["aLit", "LE"]]) { const at = (A[name] = new THREE.InstancedBufferAttribute(C[a].subarray(from * 4, to * 4), 4)); at.setUsage(THREE.DynamicDrawUsage); fly.push(at); } return A; }, plates = part(0, k), blocks = part(k, n), mesh = this.plainMesh;
    const vs = S.BLOCK_POSE + S.BLOCK_VERTEX, dim = { uDim: { value: C.dim } }, own = { CREW: 1, DIMS: dims }, fine = share(plateGeometry(2), plates, k), low = share(blockGeometry(), plates, k), rest = share(blockGeometry(), blocks, n - k), mat = this.material(vs, S.BLOCK_FRAGMENT, { defines: { FINE: 1, ...own } }, dim);
    const mirror = this.material(vs, S.BLOCK_FRAGMENT, { defines: own, side: THREE.BackSide }, { ...dim, uFlip: { value: -1 }, uEye: { value: (this.mirrorEye ??= new Vector3()) } }), dark = this.material(S.BLOCK_POSE + S.SHADOW_VERTEX, "precision mediump float; void main(){ gl_FragColor=vec4(1.); }", { defines: own }, dim);
    const meshes = [mesh(fine, mat, 0), mesh(rest, mat, 0), mesh(low, mirror, -5), mesh(rest, mirror, -5)], shadow = [mesh(low, dark, 0), mesh(rest, dark, 0)], all = new THREE.Group(); all.add(...meshes); all.visible = false; this.world.add(all); this.shadowWorld.add(...shadow); for (const m of meshes) m.visible = true; return { mat, meshes, shadow, all, fly, plates, blocks };
  }
  /** Six robots and their cube: one set of plates, one of plain blocks, six faces and six signs. */
  buildCrew(tools) {
    const C = (this.crew = new Crew(tools)); C.onTrip = (bad) => this.onTrip?.(bad); ({ mat: this.crewMat, meshes: this.crewMeshes, shadow: this.crewShadow, all: this.squadOf, fly: this.crewFly } = this.crowd(C, 7)); const mesh = this.plainMesh;
    const g = this.faceShape.clone(); g.scale(SMALL, SMALL, SMALL); this.crewFaces = C.heads.map(() => { const m = mesh(g, this.material(S.FACE_VERTEX, S.FACE_FRAGMENT, {}, { uHeadP: { value: new Vector4() }, uHeadQ: { value: new Vector4() }, uFace: { value: Array.from({ length: 5 }, () => new Vector4()) }, uFade: { value: 1 } }), 2); this.world.add(m); return m; });
    // the signs on their chests: names, years, and how fast this page runs
    this.words = [...new Set([...C.names, ...SKILLS.flatMap((k) => k.signs), ...WORKPLACES.map((w) => signOf(w.year)), ...MEDAL.signs, ...SIGNS, "fps"])]; this.wordCanvas = this.makeCanvas(1024, 768); this.wordInk = this.wordCanvas.getContext("2d", { willReadFrequently: true }); this.wordMap = new THREE.DataTexture(new Uint8Array(1024 * 768 * 4), 1024, 768); Object.assign(this.wordMap, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 }); this.fps = 60;
    const q = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(0.56 * SMALL, 0.28 * SMALL); q.index = quad.index; q.setAttribute("position", quad.attributes.position); q.setAttribute("uv", quad.attributes.uv); q.setAttribute("aId", new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3, 4, 5]), 1)); q.instanceCount = 6; const V4 = () => Array.from({ length: 6 }, () => new Vector4());
    this.signs = mesh(q, this.material(`attribute float aId; uniform vec4 uSign[6],uSignQ[6],uWord[6]; varying vec2 vUv; varying vec2 vO;
      vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
      void main(){ int i=int(aId+.5); vec4 W=uWord[i]; vUv=vec2((W.x+uv.x)*.25,(W.y+1.-uv.y)/6.); vO=W.zw; gl_Position=projectionMatrix*viewMatrix*vec4(uSign[i].xyz+qr(uSignQ[i],position),1.); }`,
      `precision highp float; uniform sampler2D uWords; varying vec2 vUv; varying vec2 vO; void main(){ float a=texture2D(uWords,vUv).a; gl_FragColor=vec4(vec3(1.,.77,.42)*vO.x,a*vO.y); }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, { uSign: { value: V4() }, uSignQ: { value: V4() }, uWord: { value: V4() }, uWords: { value: this.wordMap } }), 3); this.world.add(this.signs); this.drawWords();
  }
  /** The robot's house: its blocks, the robot's face, and every word on it in one draw call. */
  *buildHouse() {
    const tools = yield* kitPieces(); yield; const H = (this.house = new House(tools)); yield; yield* H.settle(); H.onVisit = (v) => this.onVisit?.(v, -1, true); yield; ({ mat: this.houseMat, meshes: this.houseMeshes, shadow: this.houseShadow, all: this.houseOf, fly: this.houseFly } = this.crowd(H, DIMS)); const V4 = (n) => Array.from({ length: n }, () => new Vector4());
    this.houseFace = this.plainMesh(this.faceShape, this.material(S.FACE_VERTEX, S.FACE_FRAGMENT, {}, { uHeadP: { value: new Vector4() }, uHeadQ: { value: new Vector4() }, uFace: { value: V4(5) }, uFade: { value: 1 } }), 2); this.world.add(this.houseFace); yield;
    // words that never change sit in one picture. Sumday's numbers can be anything, so they have a small one of their own
    const L = H.labels, n = L.length, quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), flat = (w, h) => { const t = new THREE.DataTexture(new Uint8Array(w * h), w, h, THREE.RedFormat); Object.assign(t, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 }); return t; };
    this.sheet = { canvas: this.makeCanvas(1024, 2048), map: flat(1024, 2048), at: new Map() }; this.said = { canvas: this.makeCanvas(1024, 256), map: flat(1024, 256), was: null }; this.few = { canvas: this.makeCanvas(512, 128), map: flat(512, 128), at: L.filter((l) => l.any).map((l, i) => [l, i, null]) }; for (const s of [this.sheet, this.few, this.said]) s.ink = s.canvas.getContext("2d", { willReadFrequently: true });
    g.index = quad.index; g.setAttribute("position", quad.attributes.position); g.setAttribute("uv", quad.attributes.uv); this.tags = {}; for (const k of ["tP", "tQ", "tCell", "tInk"]) { const a = (this.tags[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } const wide = new Float32Array(n * 2); L.forEach((l, i) => { wide.set([l.w, l.h], i * 2); l.tint = new THREE.Color(l.color); }); g.setAttribute("tWide", new THREE.InstancedBufferAttribute(wide, 2)); g.instanceCount = n;
    this.houseWords = this.plainMesh(g, this.material(`attribute vec4 tP,tQ,tCell,tInk; attribute vec2 tWide; varying vec2 vUv; varying vec4 vInk; varying float vFew;
      vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
      void main(){ vec4 C=tCell; vFew=floor(C.x*.25+.01); C.x-=4.*vFew; vUv=C.xy+vec2(uv.x,1.-uv.y)*C.zw; vInk=tInk; gl_Position=projectionMatrix*viewMatrix*vec4(tP.xyz+qr(tQ,vec3(position.xy*tWide*tP.w,0.)),1.); }`,
      `precision highp float; uniform sampler2D uSheet,uFew,uSaid; varying vec2 vUv; varying vec4 vInk; varying float vFew; void main(){ float a=vFew>1.5?texture2D(uSaid,vUv).r:vFew>.5?texture2D(uFew,vUv).r:texture2D(uSheet,vUv).r; gl_FragColor=vec4(vInk.rgb,a*vInk.a); }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, { uSheet: { value: this.sheet.map }, uFew: { value: this.few.map }, uSaid: { value: this.said.map } }), 3); this.world.add(this.houseWords); yield; yield* this.drawingHouse(); yield; this.buildScreen();
  }
  /** The screen that rolls down in front of a room, with a picture of the live project. The pictures load the first time they are needed. */
  buildScreen() {
    const g = new THREE.PlaneGeometry(1, 1), none = new THREE.DataTexture(new Uint8Array([20, 17, 14, 255]), 1, 1); none.needsUpdate = true; this.blankPicture = none; this.pictures = new Map(); this.rolled = 0; this.rolledFor = -1; this.drawings = new Map(); this.drawn = -1; this.penAt = 0;
    this.screenMesh = this.plainMesh(g, this.material(`uniform vec4 uAt; varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(uAt.x+position.x*uAt.w,uAt.y+position.y*uAt.w*.625,uAt.z,1.); }`,
      `precision highp float; uniform sampler2D uPicture; uniform vec2 uDown,uPen; varying vec2 vUv; void main(){ float y=1.-vUv.y; if(y>uDown.x) discard; vec2 e=min(vUv,1.-vUv)*vec2(1.6,1.); float edge=min(min(e.x,e.y),uDown.x-y), rim=1.-smoothstep(.012,.018,edge); vec3 c; if(uPen.x>.5){ vec3 s=texture2D(uPicture,vec2(vUv.x,y)).rgb; float a=s.r, t=s.g/max(a,.02), near=uPen.y-t; a*=smoothstep(-.004,.012,near); vec3 ink=mix(vec3(.98,.66,.28),vec3(.93,.89,.80),clamp(s.b/max(s.r,.02),0.,1.)); c=mix(vec3(.030,.025,.021),ink*(1.+1.4*exp(-near*26.)*step(uPen.y,.999)),a); } else c=pow(texture2D(uPicture,vec2(vUv.x,vUv.y)).rgb,vec3(1.1)); gl_FragColor=vec4(mix(c,vec3(.98,.68,.30),rim),1.); }`, { side: THREE.DoubleSide }, { uAt: { value: new Vector4() }, uDown: { value: new THREE.Vector2() }, uPen: { value: new THREE.Vector2() }, uPicture: { value: none } }), 4); this.world.add(this.screenMesh);
  }
  /** Fetches the picture of one project, once. load gives back a texture. */
  picture(i) { if (!this.loadPicture || this.pictures.has(i)) return; this.pictures.set(i, null); this.loadPicture(i).then((t) => { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; this.pictures.set(i, t); }, () => this.pictures.delete(i)); }
  /** The drawing for one step of how a project was built. Made when it is first asked for. */
  drawing(room, step) {
    const key = `${room},${step}`; let t = this.drawings.get(key); if (!t) { t = new THREE.DataTexture(new Uint8Array(sketch(this.makeCanvas, room, step, TYPE.family)), WIDE, HIGH); Object.assign(t, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 }); t.needsUpdate = true; this.drawings.set(key, t); } return t;
  }
  stepScreen(dt) {
    const H = this.house, want = this.goal === "house" && !this.change ? (H.shows ?? -1) : -1, step = want >= 0 && DRAWN.includes(want) ? (H.step_ ?? -1) : -1, has = want >= 0 && (step >= 0 || this.pictures.get(want)); if (want >= 0 && this.rolled === 0) this.rolledFor = want; const down = has && want === this.rolledFor; this.rolled = this.calm ? (down ? 1 : 0) : clamp(this.rolled + (down ? dt / 0.5 : -dt / 0.3)); if (down && this.drawn !== step) { this.drawn = step; this.penAt = 0; } if (this.rolled > 0.7) this.penAt = this.calm ? 1 : Math.min(1, this.penAt + dt / 1.7); if (!this.rolled) this.drawn = -1; const m = this.screenMesh, U = m.material.uniforms; m.visible = this.rolled > 0 && this.rolledFor >= 0; if (!m.visible) return;
    const o = SPOT[this.rolledFor], u = this.rolled; U.uAt.value.set(o.x, o.y + 0.5, 0.565, 1.24); U.uDown.value.x = u * u * (3 - 2 * u) * 1.001; U.uPen.value.set(this.drawn >= 0 ? 1 : 0, this.penAt * 1.02); U.uPicture.value = this.drawn >= 0 ? this.drawing(this.rolledFor, this.drawn) : (this.pictures.get(this.rolledFor) ?? this.blankPicture);
  }
  /** Writes every fixed word of the house on its picture, in rows. */
  drawHouse() { for (const step of this.drawingHouse()) void step; }
  *drawingHouse() {
    const { ink: c, map, at } = this.sheet, W = 1024, T = 2048; at.clear(); c.clearRect(0, 0, W, T); let x = 0, y = 0, row = 0; const put = (t, w, h) => { const key = t + "|" + Math.round((w / h) * 20), ph = t.includes("\n") || (w === h && w > 0.26) ? 150 : w / h > 5 ? 56 : w / h > 1.5 ? 68 : 92, pw = Math.ceil(ph * (w / h)); if (at.has(key)) return; if (x + pw + 4 > W) { x = 0; y += row + 4; row = 0; } this.write(c, t, x, y, pw, ph); at.set(key, [x / W, y / T, pw / W, ph / T]); x += pw + 4; row = Math.max(row, ph); };
    const words = this.house.words(); words.sort((a, b) => b[1] / b[2] - a[1] / a[2]); for (const [i, w] of words.entries()) { put(...w); if (i % 24 === 23) yield; } for (let y = 0; y < T; y += 512) { yield; const px = c.getImageData(0, y, W, 512).data, from = y * W; for (let i = 0; i < W * 512; i++) map.image.data[from + i] = px[i * 4 + 3]; } map.needsUpdate = true; for (const f of this.few.at) f[2] = null; this.said.was = null;
  }
  write(c, t, x, y, w, h) {
    if (t === "logo") return this.logo(c, [x, y, w]); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = c.strokeStyle = "#fff"; if (t === "ring") { c.lineWidth = w * 0.07; c.beginPath(); c.arc(x + w / 2, y + h / 2, w * 0.4, 0, 6.2832); c.stroke(); c.globalAlpha = 0.35; c.beginPath(); c.arc(x + w / 2, y + h / 2, w * 0.3, 0, 6.2832); c.fill(); c.globalAlpha = 1; return; }
    const lines = t.split("\n"), n = lines.length; let s = Math.min(h * 0.82, (h * 0.94) / n / 1.02); const font = () => (c.font = `700 ${s}px ${TYPE.family}, system-ui, sans-serif`); font(); const m = Math.max(...lines.map((l) => c.measureText(l).width)); if (m > w * 0.92) { s *= (w * 0.92) / m; font(); } lines.forEach((l, i) => c.fillText(l, x + w / 2, y + h / 2 + s * (0.05 + (i - (n - 1) / 2) * 1.06)));
  }
  /** The house's part of a frame. */
  stepHouse(dt) {
    const F = this.shift, H = this.house, U = this.uniforms, on = F.goal === "house" && !this.change, seen = on || !!this.change?.shows("house"), during = !!this.change?.ends.includes("house"); this.home = clamp(this.home + (F.goal === "house" ? dt : -dt) / 2.4); this.houseOf.visible = seen; for (const m of this.houseShadow) m.visible = seen; if (on) { H.calm(this.goal !== "house"); H.step(dt, { live: true, calmly: this.calm || this.script || this.still }); }
    if (!seen) { this.houseFace.visible = this.houseWords.visible = false; return; } const h = H.head, N = h.face, f = this.houseFace.material.uniforms, W = f.uFace.value, lit = H.panel * H.lit, dim = H.dim[9]; this.houseFace.visible = lit > 0; f.uHeadP.value.set(h.p.x, h.p.y, h.p.z, h.k); f.uHeadQ.value.set(h.q.x, h.q.y, h.q.z, h.q.w); f.uFade.value = dim; W[0].set(...N.L); W[1].set(...N.R); W[2].set(N.low[0], N.low[1], N.mouth[0], N.mouth[1]); W[3].set(N.mouth[2], N.mouth[3], h.look[0], h.look[1]); W[4].set(clamp(lit * 2 - 1), lit < 1 ? lit : 2, 0, N.blush);
    this.houseWords.visible = H.panel > 0; if (H.panel > 0) {
      const { tP, tQ, tCell, tInk } = this.tags, p = new Vector3(), q = new THREE.Quaternion(); for (const s of this.few.at) if (s[2] !== s[0].t) { const c = this.few.ink, x = s[1] * 128; s[2] = s[0].t; c.clearRect(x, 0, 128, 128); this.write(c, s[2], x + 4, 4, 120, 120); const px = c.getImageData(0, 0, 512, 128).data, d = this.few.map.image.data; for (let i = 0; i < d.length; i++) d[i] = px[i * 4 + 3]; this.few.map.needsUpdate = true; }
      if (H.said && this.said.was !== H.said + H.view) { const S = this.said, c = S.ink, l = H.boards[H.view === -1 ? 0 : 1].l; S.was = H.said + H.view; const w = 1016, h = Math.min(250, w / (l.w / l.h)), ww = Math.min(w, h * (l.w / l.h)); S.cell = [8 + 4 / 1024, 3 / 256, ww / 1024, h / 256]; c.clearRect(0, 0, 1024, 256); this.write(c, H.said, 4, 3, ww, h); const px = c.getImageData(0, 0, 1024, 256).data, d = S.map.image.data; for (let i = 0; i < d.length; i++) d[i] = px[i * 4 + 3]; S.map.needsUpdate = true; }
      H.labels.forEach((l, i) => { const k = H.label(l, p, q), d = H.dim[l.dim] * 1.05, few = l.any ? this.few.at.find((s) => s[0] === l) : null, cell = l.says ? (this.said.cell ?? [0, 0, 0, 0]) : few ? [4 + few[1] / 4, 0, 0.25, 1] : (this.sheet.at.get(l.t + "|" + Math.round((l.w / l.h) * 20)) ?? [0, 0, 0, 0]); tP.array.set([p.x, p.y, p.z, k], i * 4); tQ.array.set([q.x, q.y, q.z, q.w], i * 4); tCell.array.set(cell, i * 4); if (l.color !== l.was) l.tint.set((l.was = l.color)); tInk.array.set([l.tint.r * d, l.tint.g * d, l.tint.b * d, H.panel * clamp(k * 1.5) * (l.a ?? 1)], i * 4); }); for (const k in this.tags) this.tags[k].needsUpdate = true;
    }
    if (on || during) { U.uCore.value.set(h.mid.x, h.mid.y - 0.2, h.mid.z + 0.25); U.uGlow.value = 0.9; } if (H.dirty) { for (const a of this.houseFly) a.needsUpdate = true; H.dirty = false; }
  }
  drawWords() {
    const c = this.wordInk; c.clearRect(0, 0, 1024, 768); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; this.words.forEach((w, i) => { const fps = w === "fps"; const lines = (fps ? `${this.fps} fps` : w).split("\n"), size = Math.min(lines.length > 1 ? 56 : fps ? 68 : 82, ...lines.map((l) => ((c.font = `700 100px ${TYPE.family}, system-ui, sans-serif`), 23600 / c.measureText(l).width))); c.font = `700 ${size}px ${TYPE.family}, system-ui, sans-serif`; lines.forEach((l, k) => c.fillText(l, (i % 4) * 256 + 128, (i >> 2) * 128 + 68 + (k - (lines.length - 1) / 2) * size * 1.02)); }); this.wordMap.image.data.set(c.getImageData(0, 0, 1024, 768).data); this.wordMap.needsUpdate = true;
  }
  /** How fast the page runs, for Watch's sign. */
  tellSpeed(fps) { const v = Math.round(fps / 5) * 5; if (v !== this.fps && this.squadOf.visible) { this.fps = v; this.drawWords(); } }
  /** Picks a robot of the crew, and one of its skills if one was named. The view moves in on it. -1 is everyone. */
  /** Which of the six worked somewhere? null is all of them again. */
  gather(place) { if (this.goal !== "crew") return; this.touched = true; this.idle = 0; this.crew.choose(-1); this.crew.gather(place ? place.robots : null, place ? signOf(place.year) : null); if (this.calm) this.jumpEye = true; this.onPick?.(-1, null, place); }
  choose(robot, skill = null) { if (this.goal !== "crew") return; this.touched = true; this.idle = 0; this.crew.choose(robot, skill); if (this.calm) this.jumpEye = true; this.onPick?.(robot, skill); }
  /** The crew's part of a frame: they live, or hold still for the change. */
  stepCrew(dt) {
    const F = this.shift, C = this.crew, U = this.uniforms, on = F.goal === "crew" && !this.change, during = !!this.change?.ends.includes("crew"); if (this.awakeAt !== null && !this.script) this.changes.find((c) => !c.done)?.ready(5);
    this.squad = clamp(this.squad + (F.goal === "crew" ? dt : -dt) / 2.4); const seen = on || !!this.change?.shows("crew"); this.squadOf.visible = seen; for (const m of this.crewShadow) m.visible = seen; const alone = this.change ? this.change.shows("robot") : F.goal !== "crew" && F.goal !== "house"; this.body.visible = this.caster.visible = alone; this.mirror.visible = alone && this.mirrorOn;
    if (!on && !during) { for (const f of this.crewFaces) f.visible = false; this.signs.visible = false; return; }
    if (on) { C.calm(this.goal !== "crew", this.goal === "house"); C.step(dt, { live: true, calmly: this.calm || this.script || this.still }); } for (const f of this.crewFaces) f.visible = C.panel > 0 && seen; this.signs.visible = C.panel > 0 && seen;
    if (seen) {
      const M = this.signs.material.uniforms; C.heads.forEach((h, r) => { const f = this.crewFaces[r].material.uniforms, N = h.face, W = f.uFace.value; f.uHeadP.value.set(h.p.x, h.p.y, h.p.z, 0); f.uHeadQ.value.set(h.q.x, h.q.y, h.q.z, h.q.w); f.uFade.value = C.dim[r]; W[0].set(...N.L); W[1].set(...N.R); W[2].set(N.low[0], N.low[1], N.mouth[0], N.mouth[1]); W[3].set(N.mouth[2], N.mouth[3], h.look[0], h.look[1]); W[4].set(clamp(C.panel * 2 - 1), C.panel < 1 ? C.panel : N.glyph, 0, N.blush);
        const s = C.signs[r], id = this.words.indexOf(s.word); M.uSign.value[r].set(s.p.x, s.p.y, s.p.z, 0); M.uSignQ.value[r].set(s.q.x, s.q.y, s.q.z, s.q.w); M.uWord.value[r].set(id % 4, id >> 2, C.dim[r] * 1.15, C.panel); });
      U.uCore.value.copy(C.cube.p); U.uGlow.value = 0.45 + 0.9 * C.cube.light * C.show; for (const a of this.crewFly) a.needsUpdate = true;
    }
  }
  /** The bigger armor and the cape: one more set of blocks, drawn only on the climb. */
  buildSuit(list, base, light) {
    const cape = (this.cape = new Cape(light)), m = list.length, n = m + cape.n, rnd = random(41), D = Object.fromEntries(["aHome", "aTurn", "aSize", "aPile", "aCurve", "aShape"].map((k) => [k, new Float32Array(n * 4)])), A = this.armor, seeds = new Float32Array(n * 8), group = new Uint8Array(n).fill(99), order = new Float32Array(n), size = new Float32Array(n * 3), face = new Float32Array(n * 3), wide = (a, k) => { const out = new Float32Array(n * k); out.set(a.subarray(base * k)); return out; };
    for (let i = 0; i < n * 8; i++) seeds[i] = i % 8 ? rnd() * 2 - 1 : rnd() * 0.6;
    list.forEach((b, i) => { D.aHome.set([...b.p, b.bone], i * 4); D.aTurn.set(b.q, i * 4); D.aSize.set([...b.s, b.color + 16 * b.cut], i * 4); D.aCurve.set(b.bend.slice(0, 4), i * 4); D.aShape.set(b.bend.slice(4), i * 4); size.set(b.s, i * 3); { const v = new Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion(...b.q)); if (b.job === 3) v.setY(b.p[2] < -0.1 ? 0.3 : 0.9).normalize(); face.set(v.toArray(), i * 3); } group[i] = b.job; order[i] = clamp(rnd() * 0.8 + (b.color === COLOR.brass ? 0.2 : 0)); });
    cape.tiles.forEach((b, k) => { const i = m + k; D.aHome.set([rnd(), rnd(), rnd(), 0], i * 4); D.aTurn.set([0, 0, 0, 1], i * 4); D.aSize.set([1e-3, 1e-3, b.t, b.color + 16 * b.cut], i * 4); });
    this.suit = new Suit({ count: n, home: D.aHome, turn: D.aTurn, size, order, seeds, out: face, tight: Uint8Array.from(group, (g) => (g === 3 ? 1 : 0)) }, { jobs: { ...A, p: (this.suitPlaces = { p: wide(A.p, 3), s: wide(A.s, 3), paint: wide(A.paint, 8) }).p, s: this.suitPlaces.s, paint: this.suitPlaces.paint, order: wide(A.order, 1), group } });
    this.suit.bones = this.shift.bones; this.suit.sunk = true; this.suit.level = 0; this.suit.jump("robot"); this.suitN = m; const four = (a) => new THREE.InstancedBufferAttribute(a, 4);
    this.suitParts = Object.fromEntries(Object.entries(D).map(([k, a]) => [k, four(a)])); this.suitFly = [["aFly", "P"], ["aFlyTurn", "Q"], ["aFlySize", "S"], ["aInk", "A"], ["aLit", "E"]].map(([k, a]) => (this.suitParts[k] = four(this.suit[a]).setUsage(THREE.DynamicDrawUsage))); this.capeFly = ["aCurve", "aShape"].map((k) => this.suitParts[k].setUsage(THREE.DynamicDrawUsage));
  }
  /** Moves the bigger armor and the cape, after the robot has moved. */
  stepSuit(dt, s) {
    const F = this.suit, A = this.armor, C = this.cape, here = this.shift.goal === "jobs" && this.goal === "jobs", m = this.suitN; F.sunk = this.rise === 0; F.floor = this.walker.y; F.rush = this.shift.rush * 1.15; if (F.goal !== (here ? "jobs" : "robot")) { F.level = 0; F.go(here ? "jobs" : "robot"); }
    F.step(dt, this.uniforms.uBones.value); let any = F.moving > 0; if (this.rise > 0 || here) { const L = this.suitPlaces, base = A.base; L.p.set(A.p.subarray(base * 3)); L.s.set(A.s.subarray(base * 3)); for (let i = 0; i < m; i++) if (F.at[i] === STAIRS) { F.follow(i, STAIRS); any = true; } }
    C.goal = here && this.capeOn ? 1 : 0; C.quick = this.goal !== "jobs"; const hook = new Vector3(0, 0.99, -0.42).applyQuaternion(s.qc).add(s.chest), moved = C.step(dt, this.time, hook, s.qc);
    if (moved) { F.P.set(C.P, m * 4); F.Q.set(C.Q, m * 4); F.S.set(C.S, m * 4); this.capeFly[0].array.set(C.C, m * 4); this.capeFly[1].array.set(C.D, m * 4); for (const a of this.capeFly) a.needsUpdate = true; }
    if (any || moved || F.dirty) { for (const a of this.suitFly) a.needsUpdate = true; F.dirty = false; } const worn = F.worn || C.live, count = C.live ? F.n : m; for (const e of this.extra) { e.visible = worn; e.geometry.instanceCount = count; }
  }
  /** Is it still changing clothes? Then it stands still. */
  get dressing() { return this.shift.moving > 0 || this.suit.moving > 0 || this.shift.level !== this.worn || this.suit.level !== this.worn || (this.cape.busy && !this.capeOn) || (this.cape.out > 0 && this.job !== this.walker.at); }

  /** Letters for the badge and the stairs: one small picture, one draw call. */
  buildLetters() {
    this.letters = this.makeCanvas(768, 768); this.ink = this.letters.getContext("2d", { willReadFrequently: true });
    this.atlas = new THREE.DataTexture(new Uint8Array(768 * 768 * 4), 768, 768); this.atlas.minFilter = THREE.LinearMipmapLinearFilter; this.atlas.magFilter = THREE.LinearFilter; this.atlas.generateMipmaps = true; this.uniforms.uAtlas.value = this.atlas;
    // the badge, then the plaques on the stairs
    this.cells = [[576, 0, 192, 192], ...PLAQUES.map((p, i) => [i * 153, 640, 153, 128])];
    const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1); g.index = quad.index; g.setAttribute("position", quad.attributes.position); g.setAttribute("uv", quad.attributes.uv);
    g.setAttribute("aCell", new THREE.InstancedBufferAttribute(new Float32Array(this.cells.flatMap(([x, y, w, h]) => [x / 768, y / 768, w / 768, h / 768])), 4)); g.setAttribute("aId", new THREE.InstancedBufferAttribute(new Float32Array(this.cells.map((c, i) => i)), 1)); g.instanceCount = this.cells.length;
    g.setAttribute("aWide", new THREE.InstancedBufferAttribute(new Float32Array([0.3, 0.3, ...PLAQUES.flatMap(() => [0.62, 0.52])]), 2));
    this.labels = new THREE.Mesh(g, this.material(`attribute vec4 aCell; attribute float aId; attribute vec2 aWide; uniform vec4 uLabels[6]; uniform vec4 uLogoP,uLogoQ; varying vec2 vUv; varying float vO;
      vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
      void main(){ int i=int(aId+.5); vec4 L=uLabels[i]; vUv=aCell.xy+vec2(uv.x,1.-uv.y)*aCell.zw; vec3 p=vec3(position.xy*aWide,0.); if(i==0){ p=uLogoP.xyz+qr(uLogoQ,p+vec3(0.,0.,.049)); vO=uLogoP.w; } else { p=p*abs(L.w)+L.xyz; vO=step(.05,L.w); } gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `precision highp float; uniform sampler2D uAtlas; varying vec2 vUv; varying float vO; void main(){ vec4 c=texture2D(uAtlas,vUv); gl_FragColor=vec4(c.rgb,c.a*vO); }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    this.labels.frustumCulled = false; this.labels.renderOrder = 3; this.world.add(this.labels); this.drawLetters();
  }

  drawLetters() {
    const c = this.ink; c.clearRect(0, 0, 768, 768); c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 58px ${TYPE.family}, system-ui, sans-serif`; c.fillStyle = "#ffc46b";
    this.logo(c, this.cells[0]); PLAQUES.forEach((p, i) => { const [x, y, w, h] = this.cells[1 + i]; c.fillText(JOBS[i + 1].year, x + w / 2, y + h / 2 + 3); });
    const px = c.getImageData(0, 0, 768, 768).data; this.atlas.image.data.set(px); this.atlas.needsUpdate = true;
  }

  /** The AP mark, from its own outline. */
  logo(c, [x, y, w]) {
    const k = (w * 0.9) / 982; c.save(); c.translate(x + w * 0.05, y + w * 0.09); c.scale(k, k); c.fillStyle = "#ffb45e"; c.lineJoin = "round";
    const path = (pts) => { c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); };
    path([[418, 576], [150, 576], [452, 26], [491, 1], [531, 26], [976, 838], [970, 888], [938, 899], [498, 899], [498, 656]]); c.arc(508, 496, 160, Math.PI / 2, -Math.PI / 2, true); c.lineTo(418, 336); c.closePath(); c.fill();
    path([[105, 658], [418, 658], [418, 899], [42, 899], [2, 865], [7, 834]]); c.closePath(); c.fill(); c.beginPath(); c.moveTo(498, 576); c.arc(498, 496, 80, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill(); c.restore();
  }

  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.uniforms.uAspect.value = w / h; this.dot.set(h * dpr * 2.2, 0); this.eyeAt = null;
  }
  /** Parts of the screen kept free for words and buttons, in pixels. */
  setRoom(top, bottom, left = 0) { this.room = [top, bottom]; this.leftGoal = left; if (!this.eyeAt) [this.top, this.bottom] = this.room; }

  /** Where the page leaves room for the robot's board, in pixels: over its head, and beside it. */
  setSign(over, beside) { this.sign = { over, beside }; }
  /** The place for the board in this window, and how wide it is there. side: 1 right of the head, -1 left of it, 0 over it. */
  signRoom() {
    const S = this.sign, W = this.w, H = this.h, L = this.leftGoal ?? 0, over = S?.over ?? { left: 8, right: W - 8, top: (this.room?.[0] ?? 0) + 8 }, [top, bottom] = this.room ?? [0, 0], one = Math.min((H - top - bottom) / 6.15, (W - L) / 3.5), mid = (W + L) / 2;
    // beside: as big as it always was there, unless the page leaves less. Too small to read, and it goes over the head
    const free = H - Math.max(over.top, top) - bottom, wide = Math.min(over.right - over.left, Math.max(3.36 * Math.min(free / 7.5, (W - L) / 3.5), Math.min(READS, free * 0.95))), above = { side: 0, ...over, bottom: H - bottom, wide };
    if (this.tall && wide >= READS - 24) return above;
    // next to the head at its own height, or lower, under what stands in the corner of the page. Where it reaches down to the arms, it stays clear of them
    let best = null; const big = Math.max(2.87 * one, READS), low = (big * SHARE) / one > 1.35; for (const side of [1, -1]) for (const [end, high] of S?.beside[side > 0 ? "right" : "left"] ?? [[side > 0 ? W - 8 : L + 8, 8]]) { const gap = side > 0 && !low ? 0.87 : 1.55, edge = mid + side * gap * one, left = side > 0 ? edge : end, right = side > 0 ? end : edge, wide = Math.min(right - left, big); if (wide >= READS - 24 && (!best || wide > best.wide + 20)) best = { side, gap, left, right, top: high, bottom: H - bottom, wide }; }
    return best ?? above;
  }

  /** The middle of a body part right now. */
  middle(name) { const p = PARTS[name], o = BONES[p.bone] * 8, B = this.uniforms.uBones.value; return new Vector3(...p.at).applyQuaternion(new THREE.Quaternion(B[o + 4], B[o + 5], B[o + 6], B[o + 7])).add(new Vector3(B[o], B[o + 1], B[o + 2])); }

  /** Where the camera wants to be: whole robot, heap, or close to one part. It always glides there. */
  frameCamera(dt) {
    if (this.room) { this.top = damp(this.top ?? 0, this.room[0], dt ? 4 : 99, dt || 1); this.bottom = damp(this.bottom ?? 0, this.room[1], dt ? 4 : 99, dt || 1); }
    this.tall = this.w - (this.left ?? 0) < this.h * 1.05; const a = Math.max(0.3, (this.w - (this.left ?? 0)) / this.h), tan = Math.tan((26 * Math.PI) / 360), top = this.top ?? 0, bottom = this.bottom ?? 0, free = Math.max(this.least ?? 0.4, (this.h - top - bottom) / this.h);
    const mixv = (p, q, k) => p + (q - p) * k, g = this.squad * this.squad * (3 - 2 * this.squad), n = this.home * this.home * (3 - 2 * this.home), high = mixv(mixv(6.15, 4.05, g), 6.82, n), wide = mixv(mixv(3.5, 4.3, g), 3.2, n), mid = mixv(mixv(2.84, 1.66, g), 3.23, n);
    const whole = { x: 0.02 * (1 - n), y: mid, z: 0, d: Math.max(high / free / (2 * tan), wide / a / (2 * tan)), side: mixv(-0.5 - 0.1 * g, -2.6, n), up: mixv(0.05 + 0.75 * g, 1.0, n) };
    // with the board over its head the robot takes the height that is left: its feet stay where they were, and it gets smaller
    this.usual = whole.d; const lift = this.board.k * this.board.k * (3 - 2 * this.board.k); if (lift > 0) { const S = this.signRoom(); if (!S.side) { const room = this.h - Math.max(S.top, top) - bottom, tallest = Math.max(60, room - S.wide * (SHARE + POINT) - 14) / 6.3, d = Math.max(whole.d, this.h / (2 * tan * tallest)), y = d > whole.d ? -0.25 + ((this.h - top - bottom) / 2) * ((2 * tan * d) / this.h) : whole.y; whole.d = mixv(whole.d, d, lift); whole.y = mixv(whole.y, y, lift); } }
    if (this.onStairs > 0) { const j = this.onStairs * this.onStairs * (3 - 2 * this.onStairs), w = this.walker, far = Math.max(7.1 / free / (2 * tan), 3.7 / a / (2 * tan)); whole.x = mixv(whole.x, 0.22, j); whole.y = mixv(whole.y, w.y + 2.58, j); whole.d = mixv(whole.d, far, j); whole.side = mixv(whole.side, -0.3 * far, j); whole.up = mixv(whole.up, 0.085 * far, j); }
    const near = (v, r, side = -0.05, up = 0.02) => { const d = r / (tan * Math.min(a, free)); return { x: v.x, y: v.y, z: v.z, d, side: side * d, up: up * d }; };
    if (this.melt.u > 0) { const j = smooth(0.05, 0.95, this.melt.u), near = 4.1 / free / (2 * tan), across = 3.95 / a / (2 * tan); whole.x = mixv(whole.x, 0, j); whole.y = mixv(whole.y, 1.72, j); whole.d = mixv(whole.d, Math.max(near, across), j); whole.side = mixv(whole.side, 0, j); whole.up = mixv(whole.up, 0.5, j); }
    let to = whole, pace = 3.2; const t = this.time;
    if (this.goal === "crew" && this.shift.goal === "crew" && !this.change && this.crew.pick >= 0) { const r = this.crew.pick, d = Math.max(1.16 / free, 1.62 / a) / (2 * tan) + 0.5, v = this.crew.middle(r); to = { x: v.x, y: v.y, z: v.z, d, side: -0.04 * d, up: 0.05 * d }; pace = 4.2; }
    else if (this.goal === "house" && this.shift.goal === "house" && !this.change && this.house.view >= 0) { const H = this.house, v = H.frame(), more = this.tall && H.view < 8 ? 0.28 : 0 /* the board stays under the links, and what lies on the floor over the line of help */, d = Math.max((v.h + more) / free, v.w / a) / (2 * tan) + 0.46; to = { x: v.x, y: v.y - more * 0.15 * Math.min(1, Math.max(0, (v.h + more) / free / (v.w / a) - 1) * 8), z: 0, d, side: (H.view === 8 ? -0.1 : -0.055) * d, up: (H.view === 8 ? 0.16 : 0.05) * d }; pace = 4.2; }
    else if (this.told === "hand" && this.goal === "robot") { const d = Math.max(6.75 / free, 3.1 / a) / (2 * tan); to = { x: 0.42, y: 2.43, z: 0.2, d, side: 0.06 * d, up: 0.05 * d }; }
    else if (this.told === "legs" && this.goal === "robot") to = { ...whole, y: whole.y - 0.3, d: 1.09 * whole.d, side: -0.42 * whole.d };
    else if (this.told === "whole" && this.goal === "robot") to = { ...whole, y: whole.y - 0.3, d: 1.09 * whole.d }; // the line that is told stands over the floor
    else if (this.told === "chest" && this.zoom === "chest") { const c = this.middle("chest"), d = (this.tall ? 1.25 : 1.6) / (tan * Math.min(a, free)); to = { x: c.x, y: c.y + (this.tall ? 0.12 : 0.34), z: 0.5, d: 0.8 * d, side: -0.72 * d, up: 0.1 * d }; pace = 4; }
    else if (this.zoom) { to = near(this.middle(this.zoom), PARTS[this.zoom].near, -0.06, 0.03); pace = 4; }
    else if (this.awakeAt !== null && t < this.awakeAt + 1.9 && !this.touched) to = near(this.middle("face"), 0.95);
    if (this.jumpEye) { this.eyeAt = null; this.jumpEye = false; } if (!this.eyeAt || dt === 0) this.eyeAt = { ...to }; else { const k = 1 - Math.exp(-pace * dt); for (const n in to) this.eyeAt[n] += (to[n] - this.eyeAt[n]) * k; }
    const E = this.eyeAt, view = 2 * tan * E.d, shift = ((bottom - top) / 2 / this.h) * view, calm = Math.min(1, E.d / 12), sway = this.still ? 0 : Math.sin(t * 0.17) * 0.12;
    this.camera.position.set(E.x + (E.side + sway - this.look.x * (this.goal === "house" ? (this.house.view >= 0 ? 0.9 : 1.6) : 0.22)) * calm, E.y + E.up - this.look.y * 0.12 * calm, E.z + E.d); this.camera.lookAt(E.x, E.y, E.z); this.left = damp(this.left ?? 0, this.leftGoal ?? 0, dt ? 4 : 99, dt || 1); this.camera.translateY(-shift); this.camera.translateX(((-this.left / 2 / this.h) * view)); this.camera.near = Math.max(0.1, E.d * 0.2); this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld();
    const foot = new Vector3(0, 0, -6).project(this.camera); this.uniforms.uHorizon.value = foot.y * 0.5 + 0.5;
    this.uniforms.uEye.value.copy(this.camera.position); this.mirrorEye?.copy(this.camera.position);
  }

  /** Out of the logo and into the robot, from the point that was touched. */
  start(at = null) { if (this.goal !== "logo") return; this.goal = "robot"; this.idle = 0; this.touched = this.awakeAt !== null; this.from = at; this.logo_.finger = null; this.onShape?.("robot"); }
  /** Left alone, it goes back to being the logo. */
  rest() { if (this.goal !== "robot" || this.awakeAt === null) return; this.tells(null); this.goal = "logo"; this.zoom = null; this.act.until = 0; this.mood.until = 0; this.yawGoal = 0; this.onShape?.("logo"); }
  /** Becomes robot, jobs, crew or house, from whatever it is now. */
  become(shape) { if (this.goal === shape) return; if (shape === "crew" || shape === "house") this.finish(); this.hush(); this.climbs = shape === "jobs" && !this.calm && !this.script; this.goal = shape; this.zoom = null; this.touched = true; this.idle = 0; if (shape === "jobs") this.job = this.linger = 0; if (shape !== "robot") { this.tells(null); this.openGoal = 0; this.act.until = 0; this.yawGoal = 0; this.yawSpeed = 0; } if (shape === "crew" && this.shift.goal !== "crew") this.house.view = -1; if (shape === "house") { this.house.view = -1; this.house.leaving = false; } this.onShape?.(shape); }
  /** Holds up a board with a few words on it, for a while or until someone touches something. */
  speak(text, sec = 9) { this.board.say(text); this.board.goal = 1; this.boardUntil = this.time + sec; this.feel("joyful", 2.4); if (this.goal === "robot" && !this.calm) this.gesture(this.signRoom().side < 0 ? { R: "wave" } : { L: "wave" }, 2.6, { from: this.time }); }
  hush() { this.board.goal = 0; this.boardUntil = 0; }
  /** Someone touched something, so it stops climbing by itself until they come back to Jobs. */
  hold() { this.climbs = false; this.hush(); }
  /** It looks at a button that is pointed at. x and y are pixels, null looks away again. */
  glanceAt(x, y) { this.glance = x === null ? null : { x, y }; if (this.goal === "crew") this.crew.finger = x === null ? null : this.floorPoint(x, y, 2.4); if (this.goal === "house") this.house.finger = x === null ? null : this.floorPoint(x, y, 2); }
  floorPoint(x, y, z) { const { origin: o, direction: d } = this.ray(x, y); return o.clone().addScaledVector(d, (z - o.z) / d.z); }
  /** Straight into a shape, with nothing on the way: every block in its new place, awake and at rest. In Jobs it can stand on any step, in the armor it has by then. */
  arrive(shape, job = 0) {
    if (shape === "crew" || shape === "house") this.finish();
    const { number } = this.act, level = this.shift.level; this.reset(); this.act.number = number; this.awakeAt = this.time - 30; this.touched = true; this.melt.jump(false); this.goal = shape; this.shift.level = 0; this.suit.level = 0; this.armor.play.fill(0); this.patAt = this.cheerAt = 0; this.panel = shape === "robot" || shape === "jobs" ? 1 : 0;
    if (shape === "jobs") { this.walker.arrive(job); this.shift.level = this.suit.level = this.worn = this.job = job; this.armor.play.fill(1, 1, job + 1); this.suit.jump("jobs"); this.rise = this.onStairs = 1; this.jobAge = job ? 9 : 1.9; this.linger = 0; this.climbs = !job && !this.calm && !this.script; } if (shape === "crew") this.squad = 1; if (shape === "house") this.home = 1; this.shift.jump(shape); if (shape === "jobs") { this.stepStairs(0); this.shift.jump(shape); } for (const n of ["crew", "house"]) if (shape === n) for (let i = 0; i < 30; i++) this[n].step(1 / 30, { live: true, calmly: true });
    this.poseState(this.time, true); this.jumpEye = true; if (level !== this.shift.level) this.shift.dirty = true; this.onShape?.(shape);
  }
  /** Climbs to a job, or back down to an earlier one. 0 is the ground. */
  climb(i, hurry = false) {
    if (this.goal !== "jobs") return; const to = clamp(i, 0, STEPS.length - 1); if (to !== i) { this.feel(i < 0 ? "curious" : "winking", 1.6); this.peek = { until: this.time + 1.5, dir: i < 0 ? -1 : 1 }; } i = to; if (i === this.job) return;
    if (hurry || this.walker.at < 0) this.walker.pace = Math.min(2, (hurry ? 1.55 : 1.15) * this.walker.pace); this.over = -1; this.linger = 0; this.job = i; this.jobAge = 9; this.idle = 0; this.onJob?.(i); }
  /** Nothing in the air and nothing waiting to leave. */
  get settled() { return this.shift.goal === this.goal && !this.shift.moving; }
  /** The part of the robot that has its turn on Home: the whole of it, a hand, the legs, the face or the chest. Each has a line about Abhijeet in content/told.ts, and something it does until another one is asked for. */
  tells(what) { if (this.told === what) return; this.told = what; this.faceIn = 0; this.onTold?.(what); }
  /** What it does for each. They are made ahead of time, one at a time, so that the first tap has nothing to wait for. True when there is nothing left to make. */
  readyMoves() { if (!this.ball) this.ball = new Ball(this); else if (!this.cricket) { this.cricket = new Cricket(this); this.moves = { whole: this.cricket, hand: new Bounce(this), legs: new Squat(this) }; } else if (!this.heart) this.heart = new Heart(this); return !!this.heart; }
  dropMoves() { if (this.moves) for (const m of Object.values(this.moves)) if (m.on || m.want) m.drop(); this.heart?.drop(); this.sitting = null; }
  /** The one that is on now, also while it puts its things away. */
  get move() { return this.moves ? (Object.values(this.moves).find((m) => m.on) ?? null) : null; }
  /** Starts one of them. Asked for again, it does more of the same. */
  plays(what) { while (!this.readyMoves()); this.become("robot"); this.zoom = null; this.toOpen(false); this.yawGoal = 0; this.act.until = 0; const m = this.moves[what]; if (this.told === what && m.on) m.more(); this.feel("joyful", 1.6); this.tells(what); this.onZoom?.(null); }
  /** One moment. The one that was on ends first, and only then does the next one begin. */
  stepMoves(dt, free) {
    if (!this.moves) return; const on = this.move, want = this.goal === "robot" ? (this.moves[this.told] ?? null) : null; for (const m of Object.values(this.moves)) if (m !== want && (m.on || m.want)) m.stop(); if (want && !want.want && (!on || on === want)) want.start(); for (const m of Object.values(this.moves)) if (m.on || (m === want && !on)) m.step(dt, free, this.calm);
    this.sitting = this.moves.legs.on ? this.moves.legs.sit : null; this.heart?.step(dt, this.open === 1 && !!this.openGoal && this.told === "chest" && !this.change, this.calm);
  }
  /** It goes through its faces by itself, a new one every two seconds. */
  stepFaces(dt) { if (this.told !== "face" || this.still || this.calm) return; this.faceIn += dt; if (this.faceIn > 2.4) this.nextFace(); }
  /** Opens or closes the chest. It can turn round halfway. */
  toOpen(on) { if (on) { this.become("robot"); this.tells("chest"); } else if (this.told === "chest") this.tells(null); this.openGoal = on ? 1 : 0; this.touched = true; this.act.until = 0; if (on) { this.feel("proud", 2.4); while (!this.readyMoves()); } this.onOpen?.(on); }
  /** Comes close to a part, or steps back with null. */
  closer(name) { this.tells(null); this.zoom = name; this.touched = true; if (name && this.goal !== "robot") this.become("robot"), (this.zoom = name); if (name === "face") this.feel("curious", 1.6); this.onZoom?.(name); }
  feel(name, sec = 2) { this.mood = { name, until: this.time + sec }; if (FACES[name].blush > 0.5) this.wonder = Math.max(this.wonder, 0.6); }
  /** The next of its faces: only the friendly ones. */
  nextFace() { this.faceAt = ((this.faceAt ?? -1) + 1) % KIND.length; const n = KIND[this.faceAt]; this.faceIn = 0; this.feel(n, 3); if (n === "thinking") this.gesture({ R: "think" }, 2.2); if (n === "star-struck") this.gesture({ L: "cheer", R: "cheer" }, 1.6); return n; }
  gesture(hands, sec, more = {}) { this.act = { until: this.time + sec, L: null, R: null, number: 5, target: [0, 0, 0], ...hands, ...more }; }
  /** A tap on a hand: the left one bounces the ball. While it does, the right one counts to five, pinches, or turns over to look at itself. */
  nextHand(k) { if (this.told !== "hand" || k === "R") { this.plays("hand"); return "ball"; } const plan = ["count", "pinch", "look"][this.turnOf[k]++ % 3]; this.gesture({ [k]: plan }, plan === "count" ? 4.6 : 2.8, { from: this.time }); this.feel(plan === "count" ? "calm" : "curious", 2.6); return plan; }
  greet() { this.gesture({ L: "wave" }, 2.2); this.feel("joyful", 2.2); }
  turnBy(angle) { this.yawGoal += angle; this.yawSpeed = angle; this.yawIdle = 0; this.touched = true; }

  ray(x, y) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.camera); return r.ray; }
  /** The body part under a point, with the place that was touched. */
  pick(ray) {
    let best = null; for (const name in PARTS) { const c = this.middle(name), P = PARTS[name], v = c.clone().sub(ray.origin), along = v.dot(ray.direction), miss = v.lengthSq() - along * along, r = P.r; if (along < 0 || miss > r * r) continue; const d = along - Math.sqrt(r * r - miss) + (P.hand ? -0.25 : 0); if (!best || d < best.d) best = { d, name, hit: ray.origin.clone().addScaledVector(ray.direction, along - Math.sqrt(r * r - miss) * 0.72) }; }
    return best;
  }

  /** Pointer in pixels. Returns what is under it. */
  point(x, y, active = true) {
    const { origin: o, direction: d } = this.ray(x, y), on = (z) => o.clone().addScaledVector(d, (z - o.z) / d.z); if (this.goal === "logo") { const f = on(0.18); if (active) this.logo_.finger = { x: this.logo_.local(f.x, f.z), y: f.y }; return { hit: f, part: null }; }
    if (this.goal === "crew") { const C = this.crew, live = this.shift.goal === "crew" && !this.change, f = on(REACH); if (active && !C.held) C.finger = on(2.4); return { hit: f, part: null, who: live ? C.hit({ origin: o, direction: d }) : null }; }
    if (this.goal === "house") { const H = this.house, live = this.shift.goal === "house" && !this.change, what = live ? H.hit({ origin: o, direction: d }) : null; this.look.gx = clamp((x / this.w) * 2 - 1, -1, 1); this.look.gy = 0; this.look.idle = 0; if (live && active) { H.finger = on(H.view >= 0 && H.view < 8 ? 0.45 : 2); H.over = what.what === "room" && H.view < 0 ? what.i : -1; } return { hit: on(0.46), part: null, what }; }
    const body = this.pick({ origin: o, direction: d }), hit = body?.hit ?? on(0.3);
    const flat = on(2.2); this.look.gx = clamp(flat.x / 1.7, -1, 1); this.look.gy = clamp((flat.y - 4.85) / 2.2, -1, 1); this.look.idle = 0;
    if (active) { this.hoverGoal = 1; this.touches[0].x = hit.x; this.touches[0].y = hit.y; this.touches[0].z = hit.z; }
    if (this.goal === "jobs" && !body && this.rise > 0.6) { const f = on(FRONT), x = f.x + this.walker.x, i = stepAt(x), top = i > 0 ? STEPS[i].y : 0; let s = i > 0 && f.y < top + 0.1 && f.y > -0.2 ? i : -1; if (s < 0 && d.y < 0) for (let k = STEPS.length - 1; k > 0 && s < 0; k--) { const m = (STEPS[k].y - o.y) / d.y, tx = o.x + d.x * m + this.walker.x, tz = o.z + d.z * m; if (tx > STEPS[k].from && tx < STEPS[k].to && tz < FRONT && tz > -0.9) s = k; } if (s < 0 && f.y < 0.4 && x < 0) s = 0; if (active) { if (s !== this.over) this.overAge = 0; this.over = s; } return { hit: f, part: null, step: s }; }
    return { hit, part: body?.name ?? null };
  }
  leave() { this.logo_.finger = null; if (this.whole) { this.crew.finger = this.house.finger = null; this.house.over = -1; } this.hoverGoal = 0; this.over = -1; this.look.idle = Math.max(this.look.idle, 2); }

  tap(x, y) {
    const { hit, part, step, who, what } = this.point(x, y, false); this.touched = true; this.idle = 0;
    if (this.goal === "logo") { this.start([this.logo_.local(hit.x, hit.z), hit.y]); return "wake"; }
    if (this.goal === "crew") { const C = this.crew; if (who === "cube") { C.throwIt(); return "cube"; } if (who === "medal") { if (C.skill === MEDAL) C.ring(); else this.choose(MEDAL.robot, MEDAL); return "medal"; } if (typeof who === "number") { if (C.pick === who) { const own = SKILLS.filter((k) => k.robot === who), k = own[(own.indexOf(C.skill) + 1) % own.length]; this.choose(who, k); return "skill:" + k.name; } if (C.pick < 0) { this.choose(who); return "crew:" + who; } } if (C.pick >= 0) return this.choose(-1), "all"; return "none"; }
    if (this.goal === "house") return what ? this.tapHouse(what) : "none";
    if (this.goal === "jobs" && part) { const g = ARMOR_OF[part.replace(/[LR]$/, "")] ?? 0; if (g > 0 && g <= this.worn && this.walker.at >= 0) { this.touches[this.touchSlot].set(hit.x, hit.y, hit.z, 1.7); this.touchSlot = (this.touchSlot % 3) + 1; if (g !== this.job) this.climb(g); else this.feel("proud", 1.8); return "armor:" + g; } }
    if (this.goal === "jobs" && !part) { if (step >= 0) { this.climb(step); return "step:" + step; } return "none"; }
    const t = this.touches[this.touchSlot]; this.touchSlot = (this.touchSlot % 3) + 1; t.set(hit.x, hit.y, hit.z, part ? 1.7 : 0);
    if (part) {
      this.wonder = 1; this.leanGoal = hit.x > 0 ? -0.7 : 0.7; this.blink.at = this.time;
      if (part === "face") { t.w = 0.7; this.tells("face"); return "face:" + this.nextFace(); } if (/boot|knee|thigh|hips/.test(part) && this.goal === "robot") { t.w = 0.6; this.plays("legs"); return "legs"; } if (PARTS[part].hand && this.goal === "robot") { t.w = 0.5; return "hand:" + this.nextHand(PARTS[part].hand); } if (part === "chest" && this.goal === "robot") { this.toOpen(!this.openGoal); return "chest"; }
      this.tells(null); this.feel(/boot|knee/.test(part) ? "surprised" : "curious", 1.3); return "body:" + part;
    }
    const busy = this.move; this.tells(null); const { origin: o, direction: d } = this.ray(x, y); if (d.y < 0) { const k = -o.y / d.y, p = o.clone().addScaledVector(d, k); if (Math.hypot(p.x, p.z) < 6) { this.uniforms.uTap.value.set(p.x, p.z, 0.001); this.tapAge = 0; if (busy) return "floor"; const c = Math.cos(-this.yaw), s = Math.sin(-this.yaw); this.gesture({ [p.x < 0 ? "L" : "R"]: "point" }, 1.7, { target: [p.x * c + p.z * s, 0.1, -p.x * s + p.z * c] }); this.feel("curious", 1.6); } }
    return "floor";
  }

  /** Goes into a room, to a drawer, or back to the whole house. */
  visit(view, drawer = -1) { if (this.goal !== "house") return; this.touched = true; this.idle = 0; this.house.enter(view, drawer); if (this.calm) this.jumpEye = true; this.onVisit?.(view, this.house.drawer); }
  tapHouse({ what, i }) {
    const H = this.house; if (H.view >= 0 && H.view < 8) { if (H.view === 0 && H.sum.solved && what !== "out") return H.press(0) ? "key" : "none"; if (what === "tile") return H.press(i) ? "key" : "none"; if (what === "sign") return H.press(3 + i) ? "key" : "none"; if (what === "bar") return H.ask(i), "key"; if (what === "book") return H.open(i) ? "key" : "none"; if (what === "page") return H.open(H.novel + i) ? "key" : "none"; if (what === "dye") return H.dip(i) ? "key" : "none"; if (what === "shirt") return H.stamp() ? "key" : "none"; if (what === "pad") return H.hitPad(i) ? "key" : "none"; if (what === "pin") return H.tellPin(i) ? "key" : "none"; if (what === "lamp") return H.toLamp(i), "key"; if (what === "bot") return H.feel("joyful", 1.6), "bot"; if (what === "out") return this.visit(-1), "all"; return "none"; }
    if (what === "drawer") { this.visit(H.view === 8 && H.drawer === i ? -1 : 8, i); return "drawer"; } if (what === "next") { H.knock = 1; H.feel("curious", 1.4); return "next"; } if (what === "bot") { H.feel("joyful", 1.8); H.hello = 0; H.wave = H.t + 1.6; return "bot"; } if (what === "room") { this.visit(i); return "room:" + i; } if (H.view === 8) this.visit(-1); return "all";
  }
  poseState(t, first = false) {
    const L = this.look, s = { time: t, lookX: L.x, lookY: L.y, hold: 0, lean: this.lean, joy: this.joy, brow: this.brow, blink: this.lids, open: this.open, spin: this.spin, beat: this.heart?.beat, swell: this.heart?.swell, kick: this.heart?.kick, yaw: this.yaw, tip: this.tip, badge: this.badgeOut ?? 0, number: 5, target: this.act.target, sit: this.sit ?? this.sitting, bow: this.bow ?? 0, twist: this.twist ?? 0, root: this.walker.mode !== "off" || this.walker.land > 0.004 ? this.walker.root() : null }; if (first || !this.hands) this.hands = { L: GESTURES.offer(-1, t, s), R: GESTURES.hang(1, t, s) }; s.hands = this.hands; return s;
  }

  stepHands(dt, t) {
    const s = this.poseState(t), busy = t < this.act.until, dressing = this.goal !== "jobs" && this.shift.goal === "robot" && this.shift.dressing; const on = this.move, own = on && on !== this.moves.hand; s.number = this.act.from ? Math.min(5, 1 + Math.floor((t - this.act.from) / 0.72)) : 5;
    for (const [k, d] of [["L", -1], ["R", 1]]) {
      const name = this.walker.mode === "on" && this.walker.at < 0 ? "stride" : this.walker.mode === "leap" ? "cheer" : (this.goal === "jobs" && (this.shift.moving || this.suit.moving)) || dressing ? "suit" : busy && this.act[k] ? this.act[k] : this.openGoal ? "show" : this.sit?.rest ? this.sit.rest[k] : this.restHands ? this.restHands[k] : d < 0 ? "offer" : "hang", goal = GESTURES[name](d, t, s), h = this.hands[k];
      const k1 = 1 - Math.exp(-(name === "wave" || name === "cheer" ? 10 : 6) * dt), k2 = 1 - Math.exp(-13 * dt); if (!(k === "L" ? own : on)) goal.forEach((v, i) => (h[i] += (v - h[i]) * (i > 11 ? k2 : k1)));
    }
    on?.hands(this.hands);
    return s;
  }

  step(dt) {
    dt = Math.min(dt, 0.05); this.time += dt; const t = this.time, L = this.look, U = this.uniforms;
    if (this.goal === "logo" && this.awakeAt === null && !this.script && (this.waitAt += dt) > 5) this.start(); // nobody touched it: it comes to life by itself
    // the chest closes before the robot turns into something else, and the robot faces front again
    this.stepStairs(dt); this.stepRest(dt); this.stepChange(); const near1 = (v, on, sec) => clamp(v + (on ? dt : -dt) / sec);
    const home = this.shift.goal === "robot" && !this.shift.moving, whole = (list) => list.every((i) => this.shift.at[i] === ROBOT); if (this.goal !== "robot" && this.open < 0.02) this.yawGoal = 0;
    if (this.open !== this.openGoal && (this.openGoal ? home && !this.move : !this.heart?.out)) { const d = Math.sign(this.openGoal - this.open), k = dt / (this.goal === "robot" ? 1.5 : 0.7); this.open = d > 0 ? Math.min(1, this.open + k) : Math.max(0, this.open - k); }
    this.panel = near1(this.panel, whole(this.onHead), 0.3); this.badge = near1(this.badge, whole(this.onBadge), 0.25); { const on = home || (this.shift.goal === "jobs" && whole(this.onFrame)); this.wires = near1(this.wires, on, on ? 0.5 : 0.25); } this.spin += dt * (0.25 + 1.0 * this.open);
    this.yawIdle = (this.yawIdle ?? 0) + dt; if (!this.turning) this.yawGoal += this.yawSpeed * dt * 14; this.yawSpeed *= Math.exp(-3.2 * dt); if (this.yawIdle > (this.zoom ? 9 : 4) && !this.turning) { const near = Math.round(this.yawGoal / (Math.PI * 2)) * Math.PI * 2; this.yawGoal = damp(this.yawGoal, near, 1.6, dt); } this.yaw = damp(this.yaw, this.yawGoal, 12, dt); if (Math.abs(this.yaw) > Math.PI) { const c = Math.sign(this.yaw) * Math.PI * 2; this.yaw -= c; this.yawGoal -= c; }
    L.idle += dt; let gx = L.gx, gy = L.gy; if (L.idle > 3.5) { const g = Math.floor(t / 2.3), r = random(g + 11); gx = r() < 0.4 ? 0 : (r() - 0.5) * 1.3; gy = r() < 0.5 ? 0 : (r() - 0.5) * 0.7; }
    if (this.open > 0.15 && L.idle > 1.6 && this.zoom !== "face") { gx = 0.05; gy = -0.9; }
    if (this.board.goal && this.time > this.boardUntil) this.hush(); this.sparks.step(dt); this.curtain.step(dt);
    // left alone, it finds something to do, and after a while it gets sleepy
    this.idle = (this.idle ?? 0) + dt; if (this.idle < 0.1) this.nextIdea = 0; if (this.awakeAt !== null && !this.still && !this.script && home && !this.open && !this.board.goal && !this.told && !this.move && this.idle > 5 + this.nextIdea * 5) { const i = this.nextIdea++; if (i % 3 === 0) { this.gesture({ R: "look" }, 3.4); this.feel("curious", 3.2); } else if (i % 3 === 1) { this.gesture({ R: "think" }, 3.4); this.feel("thinking", 3.4); } else this.feel("sleepy", 6); if (i > 2) this.rest(); }
    const M = t < this.mood.until ? this.mood.name : "calm", F = { ...FACE, ...FACES[M] }; if (F.look && L.idle > 0.8) [gx, gy] = F.look; if (this.act.R === "look" && t < this.act.until) [gx, gy] = [0.45, -0.5]; if (this.act.L === "look" && t < this.act.until) [gx, gy] = [-0.45, -0.5]; if (this.act.target[1] && t < this.act.until) { gx = clamp(this.act.target[0] / 2, -1, 1); gy = -0.7; }
    if (this.goal === "jobs") { const w = this.walker; if ((this.shift.moving || this.suit.moving) && w.at >= 0) { gx = 0; gy = 0.1; } else if (w.at < 0) { gx = 0; gy = w.swing && w.swing.y > w.y + 0.1 ? -0.3 : -0.55; } else if (this.pull) { gx = this.pull.x; gy = this.pull.y; } else if (this.rise < 0.98 || (w.at > 0 && this.armor.play[w.at] < 1)) { gx = 0.05; gy = -1; } }
    else if (this.shift.moving && !this.zoom) { gx = Math.sin(t * 2.4) * 0.45; gy = -0.75; }
    { const g = this.move?.gaze; if (g && L.idle > 0.6) [gx, gy] = g; }
    if (this.glance) { const h = this.middle("face").project(this.camera); gx = clamp(((this.glance.x / this.w) * 2 - 1 - h.x) * Math.max(1, this.w / this.h) * 1.1, -1, 1); gy = clamp((1 - (this.glance.y / this.h) * 2 - h.y) * 0.9, -1, 0.8); }
    if (this.melt.u > 0 || this.change) gx = gy = 0;
    const facing = Math.cos(this.yaw) > 0.2 ? clamp(-Math.sin(this.yaw) * 1.3, -1, 1) : 0; gx = clamp(gx + facing, -1.15, 1.15);
    L.x = damp(L.x, gx, 5, dt); L.y = damp(L.y, gy, 5, dt); this.eyeX = damp(this.eyeX ?? 0, clamp(gx, -1, 1), 14, dt); this.eyeY = damp(this.eyeY ?? 0, gy, 14, dt);
    const B = this.blink; if (t > B.next) { B.at = t; B.next = t + 1.8 + random(Math.floor(t * 10))() * 3.6; if (random(Math.floor(t * 7))() < 0.2) B.next = t + 0.28; } const bl = t - B.at, shut = bl < 0.2 ? Math.sin((bl / 0.2) * Math.PI) : 0;
    // the eyes open one after the other
    const since = this.awakeAt === null ? -1 : t - this.awakeAt, openL = clamp(since / 0.28), openR = clamp((since - 0.34) / 0.28); this.lids = shut; const goal = faceNumbers(M), N = this.face_; for (let i = 0; i < N.length; i++) N[i] = damp(N[i], goal[i], i === 1 || i === 5 ? 16 : 11, dt); this.brow = N.slice(14, 18);
    this.joy = damp(this.joy, M === "joyful" || M === "star-struck" ? 1 : 0, 10, dt); this.lean = damp(this.lean, clamp(this.leanGoal + F.lean, -1, 1), 6, dt); this.leanGoal = damp(this.leanGoal, 0, 0.7, dt); this.wonder = damp(this.wonder, 0, 2, dt);
    this.hover = damp(this.hover, (this.hoverGoal ?? 0) * (L.idle < 2.5 ? 1 : 0), 7, dt); this.touches[0].w = this.hover * (this.zoom ? 0.16 : 0.34); for (let i = 1; i < 4; i++) this.touches[i].w = damp(this.touches[i].w, 0, 2.6, dt);
    if (this.tapAge < 1) { this.tapAge = Math.min(1, this.tapAge + dt / 1.1); U.uTap.value.z = this.tapAge; }
    this.badgeOut = damp(this.badgeOut ?? 0, this.shift.chestBusy ? 1 : 0, 11, dt); this.stepFaces(dt); this.stepMoves(dt, home && this.goal === "robot" && !this.script && !this.open && !this.melt.on && !this.melt.u && !this.change && this.walker.mode === "off" && this.walker.land < 0.004); const ps = this.stepHands(dt, this.still ? 0 : t), s = solvePose(ps, U.uBones.value), q = s.qh; U.uHeadP.value.set(s.head.x, s.head.y, s.head.z, 0); U.uHeadQ.value.set(q.x, q.y, q.z, q.w); this.heart?.put(); U.uCore.value.set(0, 0.55, 0.12 + 0.22 * this.open + BEAT * (this.heart?.beat ?? 0)).applyQuaternion(s.qc).add(s.chest);
    if (this.melt.on) { this.shift.bones = U.uBones.value; this.logo_.step(dt, t, this.still); if (this.melt.step(dt, U.uBones.value, this.seeds)) this.shift.jump(this.melt.u ? "logo" : "robot"); if (!this.melt.on && !this.melt.u) { this.awakeAt = t; if (this.goal === "robot") this.greet(); this.onAwake?.(); } }
    else if (this.melt.u) { this.logo_.step(dt, t, this.still); for (let i = 0; i < this.shift.n; i++) this.shift.follow(i, LOGO_); this.shift.dirty = true; }
    else if (this.change) { for (const n of ["crew", "house"]) if (this.change.ends.includes(n)) this[n].step(dt, { live: false }); const at = this.change.step(dt, U.uBones.value, this.seeds); if (at) { this.shift.jump(at); this.change = null; this.stepChange(); } }
    else this.shift.step(dt, U.uBones.value);
    if (this.rise > 0 || this.goal === "jobs") { const F = this.shift; let any = false; for (let i = 0; i < F.n; i++) if (F.at[i] === STAIRS) { if (F.stranded(i)) F.fetch(i); else F.follow(i, STAIRS); any = true; } if (any) F.dirty = true; }
    this.stepSuit(dt, s); this.stepTie();
    const o = BONES.badge * 8, b = U.uBones.value; U.uLogoP.value.set(b[o], b[o + 1], b[o + 2], this.awakeAt === null ? 0 : clamp(since / 0.4) * this.badge); U.uLogoQ.value.set(b[o + 4], b[o + 5], b[o + 6], b[o + 7]);
    const W = U.uFace.value, live = this.open * 0; W[0].set(N[0], N[1] * Math.max(0.05, (1 - shut) * openL), N[2], N[3]); W[1].set(N[4], N[5] * Math.max(0.05, (1 - shut) * openR), N[6], N[7]); W[2].set(N[8], N[9], N[10], N[11]); W[3].set(N[12], N[13], clamp(this.eyeX, -1, 1), clamp(this.eyeY, -1, 0.9)); W[4].set(N[18] * clamp((since + 0.12) / 0.3) * clamp(this.panel * 2 - 1) + live, this.panel >= 1 ? 2 : this.panel, N[19], N[20]); this.face.visible = this.wake > 0.93 && this.panel > 0;
    U.uTime.value = t; U.uWake.value = this.wake; U.uGlow.value = this.wake < 0.02 ? 0.55 + 0.35 * Math.sin(t * 1.6) : 1 + 0.6 * Math.sin(Math.PI * clamp(this.wake)) + 0.3 * this.wonder + 0.35 * this.open + (this.goal === "robot" && this.awakeAt !== null ? 1.1 * smooth(14, 20, this.idle) : 0);
    U.uDetail.value = damp(U.uDetail.value, this.detailOn ? 1 : 0, 9, dt); this.insides.visible = (this.open > 0.004 || (this.shift.goal === "jobs" && this.worn < 3)) && this.detailOn && this.wake === 1; U.uCable.value.set(this.detailOn ? clamp((this.wake - 0.95) * 20) * this.wires : 0, this.insides.visible ? 1 : 0); U.uStairs.value.set(this.walker.x, this.rise); for (const m of this.stairs) m.visible = this.rise > 0; PLAQUES.forEach((p, i) => { const up = riseAt(p[0], this.rise); U.uLabels.value[1 + i].set(p[0] - this.walker.x, p[1], p[2] + 0.056 * this.uniforms.uStep.value.z * (this.uniforms.uStep.value.x === STEPS[i + 1].from ? 1 : 0), up > 0.97 ? 1 : 0); }); this.cables.visible = U.uCable.value.x > 0;
    if (this.whole) { this.stepCrew(dt); this.stepHouse(dt); this.stepScreen(dt); } else { this.body.visible = this.caster.visible = true; this.mirror.visible = this.mirrorOn; } this.face.visible &&= this.body.visible; if (this.shift.dirty) { for (const a of this.fly) a.needsUpdate = true; this.shift.dirty = false; } this.frameCamera(dt); this.board.step(dt);
  }

  /** Stands with every block in its place, its feet on the floor and its arms at rest? Only then can it come apart. */
  get ready() { return this.shift.goal === "robot" && !this.shift.moving && !this.suit.moving && !this.cape.busy && this.open === 0 && this.walker.mode === "off" && this.walker.land < 0.004 && Math.abs(this.yaw) < 0.02 && this.time > this.act.until && !this.move; }
  /** What it does next to become its goal. The robot is always the way from one shape to another. */
  stepChange() {
    const F = this.shift, C = this.change, goal = this.goal, w = this.walker; if (F.goal === "logo" || this.melt.on) return;
    if (C) { const straight = C.ends.includes(goal); C.hurry = (straight ? 1 : 1.4) * (this.brisk ? 1.75 : 1); C.toward(straight ? goal : C.ends.includes("robot") ? "robot" : C.ends[C.u > 0.5 ? 1 : 0]); return; }
    if (F.goal === goal || this.open >= 0.02 || this.move) return;
    if (F.goal === "jobs") { F.away = this.suit.away = goal !== "robot"; F.rush = F.away ? 2.6 : 1.35; w.quick = F.away ? 1.3 : 1.12; return F.go("robot"); }
    if (F.goal === "robot") {
      if (goal === "logo") return; if (goal === "jobs") { if (w.mode !== "off") return; w.begin(); F.level = this.worn = 0; this.armor.play.fill(0); this.jobAge = 0; return F.go("jobs"); }
      if (!this.ready) return;
    } else if (!this[F.goal].still) return; // the crew comes to rest first, and the robot of the house goes back up to its roof
    if (goal === "crew") { const { pick, skill } = this.crew; this.crew.reset(); this.crew.choose(pick, skill); } if (goal === "house") this.house.reset();
    const find = (to) => this.changes.find((c) => c.ends.includes(F.goal) && c.ends.includes(to)); this.change = find(goal) ?? find("robot"); this.change.begin(F.goal);
  }

  /** Between the robot and the logo: only from standing still, and back again at any moment. */
  stepRest() {
    const M = this.melt, want = this.goal === "logo"; M.hurry = this.goal === "robot" ? 1 : 1.45; if (want ? M.u === 1 || M.dir > 0 : M.u === 0 || M.dir < 0) return;
    if (want && !M.on && !(this.shift.goal === "robot" && !this.shift.moving && this.open === 0 && this.walker.mode === "off" && this.walker.land < 0.004 && Math.abs(this.yaw) < 0.02 && this.time > this.act.until + 0.8 && !this.move)) return;
    M.go(want, want ? null : this.from); this.from = null; if (this.shift.goal !== "logo") { this.shift.goal = "logo"; } for (let i = 0; i < this.shift.n; i++) { this.shift.at[i] = AIR; this.shift.to[i] = LOGO_; this.shift.tidy[i] = 0; } this.shift.moving = this.shift.n;
  }

  /** The climb: the walk, the small scene on each step, and the armor it leaves behind. */
  stepStairs(dt) {
    const t0 = this.time, w = this.walker, A = this.armor, here = this.goal === "jobs" && this.shift.goal === "jobs"; if (!here && w.mode === "on") w.jump();
    const up = here && w.mode === "on"; this.rise = clamp(this.rise + (up ? dt / 1.5 : w.mode === "leap" && w.leap < 0.1 ? 0 : -dt / 0.5)); this.onStairs = clamp(this.onStairs + (here ? dt : -dt) / 1.5);
    if (up) {
      this.jobAge += dt; if (this.job === 0 && this.jobAge > 2.6 && this.jobAge < 9) this.climb(1); // the first climb starts by itself
      const flying = this.dressing, waits = flying && this.rise === 1; this.shift.rush = waits && w.at >= 0 && this.job !== w.at ? 2.2 : 1; // it puts its armor on standing still, faster when someone is in a hurry
      if (this.rise === 1 && !(flying && w.at >= 0)) w.to(this.job); { const top = w.at === STEPS.length - 1 && this.job === w.at && this.worn === w.at && this.suit.level === w.at && !this.shift.moving && !this.suit.moving && !this.patAt && !this.cheerAt; this.landed = w.still ? (this.landed ?? 0) + dt : 0; this.capeOn = top && this.landed > 0.8; } /* the cape waits until its chest is upright again */ const at = w.at;
      if (at >= 0) { if (at > 0 && this.worn < at) { if (this.worn < at - 1) this.worn = at - 1; if (A.play[at] === 0) { this.feel("curious", 1.7); this.gesture({ R: "point" }, 1.5, { target: [0.75, 0.6, 1.7] }); } A.play[at] = Math.min(1, A.play[at] + dt / 1.7); if (A.play[at] === 1) { this.actAge += dt; if (this.actAge > 0.25) { this.worn = at; this.actAge = 0; this.patAt = this.time + 1.25; this.patFor = at; } } } }
      else this.actAge = 0;
      if (at === this.job && at < this.worn && w.still) this.worn = at; for (let i = 1; i < A.play.length; i++) if (i > this.worn && i !== at) A.play[i] = Math.max(0, A.play[i] - dt * 1.5);
      if (this.patAt && this.time > this.patAt && !(flying && !this.cape.busy)) { this.patAt = 0; if (at === this.patFor) { const both = { 1: [0.44, 2.42, 0.36, 0.1, 0, 1], 2: [0.82, 2.74, 0.16, 1, 0, 0], 3: [0.44, 4.0, 0.58, 0, 0, 1] }[at]; this.gesture(both ? { L: "pat", R: "pat" } : at === 5 ? { L: "fist", R: "fist" } : { L: "look", R: "look" }, both ? 1.3 : at === 5 ? 0.9 : 2.4, both ? { target: both } : {}); this.feel(at === 5 ? "joyful" : "proud", 2.2); if (at === 5) this.cheerAt = this.time + 0.9; } }
      if (this.cheerAt && this.time > this.cheerAt) { this.cheerAt = 0; if (at === 5) this.gesture({ L: "hail", R: "hail" }, 1.7); } // and the cape drops
    }
    // it notices what a visitor does: leans toward a step under the finger, gets curious when someone stays, peers over the edges
    this.pull = null; let tip = 0; const free = up && w.at === this.job && this.rise === 1 && (w.at === 0 || A.play[w.at] === 1) && !this.patAt, peek = this.peek && t0 < this.peek.until ? this.peek : null;
    if (free) {
      this.linger += dt; if (this.climbs && this.over < 0 && this.linger > 5 && w.at < STEPS.length - 1 && (w.at === 0 || this.worn === w.at)) { this.climb(w.at + 1); this.onAuto?.(this.job); }
      if (this.over >= 0) { this.overAge += dt; if (this.over !== w.at) { const dx = STEPS[this.over].stand - w.x, side = Math.sign(dx), long = this.overAge > 1.1; this.pull = { x: side * 0.9, y: long ? -0.75 : -0.35 }; tip = side * (long ? 1.25 : 0.7); if (this.overAge > 0.25) this.gesture({ [side < 0 ? "L" : "R"]: "point" }, 0.25, { target: [clamp(dx, -2.2, 2.2), STEPS[this.over].y - w.y + 0.5, 0.9] }); if (long && this.overAge - dt <= 1.1) this.feel("curious", 2.4); } else { this.pull = { x: 0.1, y: -1 }; if (this.overAge > 1.1 && this.overAge - dt <= 1.1) { this.feel("curious", 2); this.gesture({ L: "look" }, 2.2); } } }
      else if (peek) { this.pull = { x: peek.dir, y: -0.7 }; tip = peek.dir * 1.3; }
      else if (this.linger > 5.5) { const n = Math.floor((this.linger - 5.5) / 6), k = (this.linger - 5.5) % 6; if (k < 2.2) { if (n % 3 === 0 && w.at < STEPS.length - 1) { this.pull = { x: 0.95, y: -0.2 }; tip = 0.8; if (k - dt <= 0) { this.feel("curious", 2.2); this.gesture({ R: "point" }, 1.9, { target: [2, STEPS[w.at + 1].y - w.y + 0.5, 0.9] }); } } else if (k - dt <= 0) { if (n % 3 === 1) { this.gesture({ L: "look" }, 2.4); this.feel("proud", 2.4); } else { this.feel("winking", 1.2); } } } }
    } else { this.overAge = 0; if (w.at < 0) this.linger = 0; }
    this.tip = damp(this.tip, tip, 5, dt); { const o = this.over >= 1 && here ? this.over : 0, U = this.uniforms.uStep.value; if (o) { U.x = STEPS[o].from; U.y = STEPS[o].to; } U.z = damp(U.z, o ? 1 : 0, 9, dt); }
    this.shift.floor = w.y; w.step(dt); { // the armor under it goes on first and comes off last
      const F = this.suit, n = this.worn; if (F.level > n) F.wear(n); if (!F.moving && F.level <= n) this.shift.wear(n); if (!this.shift.moving && this.shift.level === n && F.level < n) F.wear(n); } if (this.rise > 0 || here) A.step(w.x, this.rise);
  }

  render() {
    const r = this.renderer; r.info.reset();
    if (this.shadow) {
      const cam = (this.sun ??= new THREE.OrthographicCamera(-3.4, 3.4, 3.7, -3.7, 0.5, 14)); { const y = this.walker.y + 0.75 * this.home; const m = this.uniforms.uMood.value; cam.position.set(-3.6 - 1.6 * m, 7.6 - 2 * m + y, 4.6 - 1.1 * m); cam.lookAt(0, 2.4 - 0.65 * m + y, 0); } cam.updateMatrixWorld(); this.uniforms.uLight.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      r.setRenderTarget(this.shadow); r.clear(); r.render(this.shadowWorld, cam); r.setRenderTarget(null);
    }
    r.clear(); r.render(this.world, this.camera);
  }
}
