// "What I want next": a bridge. First a plan in gold points, then it is built piece by piece from both sides, then the small robot walks across to the people on the other side.
import * as THREE from "three";
import { BOARD } from "./dust.js";
const add_ = new THREE.Vector3(), OFF_ = new THREE.Vector3();
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, back = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const INK = { ivory: [0.62, 0.56, 0.47, 0, 0, 0, 0, 0.42], gold: [0.83, 0.48, 0.15, 1, 0, 0, 0, 0.24], black: [0.012, 0.0118, 0.012, 0.3, 0, 0, 0, 0.4], rock: [0.045, 0.037, 0.031, 0.1, 0, 0, 0, 0.7], edge: [0.42, 0.25, 0.09, 1, 0, 0, 0, 0.4], lit: [0.5, 0.25, 0.08, 0, 1.5, 0.82, 0.3, 0.4], };
/** The parts of the drawing. The board is 5 wide and 3.1 high. */
const END = 1.2, TOWER = 0.66, TOP = 0.98, FOOT = -1.08, BANK = -0.36, RISE = 0.15, NEAR = 0.5, FAR = 0.1, PIPS = 26;
const OFF = V(-0.02, 0.07, 0.5);
export const deckAt = (x) => BANK + RISE * Math.max(0, 1 - (x / END) ** 2);
const cableAt = (x) => { const a = Math.abs(x); if (a <= TOWER) { const low = deckAt(0) + 0.14; return low + (TOP - low) * (a / TOWER) ** 2; } const e = (a - TOWER) / (END + 0.16 - TOWER); return TOP + (BANK - TOP) * e - 0.1 * Math.sin(Math.PI * e); };
/** How long each step takes, in seconds. The plan stands while the first line is read, the second line builds it, and with the third the robot walks across. */
export const TIMES = { plan: 2.6, build: 4.2, walk: 3.7 };

export class Bridge {
  constructor(stage) {
    this.s = stage; this.on = false; this.calm = false; this.size = 0.95; this.depth = OFF.z; this.t = 0; this.show = 0; this.line = 0; this.built = this.walked = this.after = 0; this.q = new THREE.Quaternion(); this.c = V(); this.k = 1; this.turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, -0.13, 0)); this.glow = -1; const L = (this.list = []), zero = [0, 0, 0, 0, 0, 0, 0, 0];
    const add = (p, s, ink, at, more = {}) => { L.push({ p: V(...p), s, q: more.q ?? new THREE.Quaternion(), ink: INK[ink], at, color: 0, cut: 0, bend: zero, ...more }); return L.at(-1); }, side = (x) => clamp(1 - Math.abs(x) / END);
    // the two banks, there from the start
    for (const d of [-1, 1]) { const w = 2.27 - END; [[1, 0.17], [0.9, 0.2], [0.76, 0.2], [0.62, 0.2]].reduce((y, [k, h], i) => { add([d * (2.27 - (w * k) / 2), y - h / 2, 0.3], [w * k - 0.012, h - 0.014, 0.56 - i * 0.04], "rock", -1, { ground: true }); return y - h; }, BANK - 0.03); add([d * (2.27 - w / 2), BANK - 0.015, 0.3], [w - 0.012, 0.03, 0.58], "edge", -1, { ground: true }); }
    // towers: feet first
    for (const d of [-1, 1]) { const n = 9, h = (TOP + 0.05 - FOOT) / n; for (const z of [FAR, NEAR]) { for (let i = 0; i < n; i++) add([d * TOWER, FOOT + h * (i + 0.5), z], [0.115 - i * 0.004, h - 0.012, 0.1 - i * 0.003], "ivory", (0.36 * i) / n); add([d * TOWER, TOP + 0.075, z], [0.12, 0.05, 0.12], "gold", 0.38); add([d * TOWER, FOOT - 0.03, z], [0.24, 0.07, 0.17], "gold", 0); } for (const [y, at] of [[TOP - 0.13, 0.36], [0.56, 0.3], [BANK - 0.14, 0.14]]) add([d * TOWER, y, (NEAR + FAR) / 2], [0.07, 0.075, NEAR - FAR - 0.1], "ivory", at); }
    // the road, from both banks to the middle
    for (let i = 0; i < PIPS; i++) { const w = (2 * END) / PIPS, x = -END + w * (i + 0.5), a = Math.atan2(deckAt(x + w / 2) - deckAt(x - w / 2), w), q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a), at = 0.42 + 0.34 * side(x); add([x, deckAt(x) - 0.03, 0.3], [w - 0.01, 0.05, 0.3], "ivory", at, { q }); for (const z of [0.3 - 0.165, 0.3 + 0.165]) add([x, deckAt(x) - 0.022, z], [w - 0.004, 0.066, 0.022], "gold", at, { q, road: x }); }
    // the cables over the towers, and the wires that carry the road
    const rope = (x0, x1, n, at) => { for (const z of [FAR, NEAR]) for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, ya = cableAt(a), yb = cableAt(b), m = Math.atan2(yb - ya, b - a); add([(a + b) / 2, (ya + yb) / 2, z], [Math.hypot(b - a, yb - ya) + 0.01, 0.032, 0.032], "gold", at(i / n), { q: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), m) }); } };
    rope(-TOWER, TOWER, 22, (e) => 0.62 + 0.22 * (1 - Math.abs(e - 0.5) * 2)); rope(-TOWER, -END - 0.16, 9, (e) => 0.62 + 0.1 * e); rope(TOWER, END + 0.16, 9, (e) => 0.62 + 0.1 * e);
    for (let i = -8; i <= 8; i++) { const x = i * 0.132; if (Math.abs(Math.abs(x) - TOWER) < 0.07) continue; const y0 = deckAt(x), y1 = cableAt(x); if (y1 - y0 < 0.09) continue; for (const z of [FAR + 0.03, NEAR - 0.03]) add([x, (y0 + y1) / 2, z], [0.013, y1 - y0, 0.013], "gold", 0.84 + 0.14 * side(x)); }
    // who is there: the small robot on this side, three people on the other
    this.me = this.body("me", 0.62, 0.3); this.people = [this.body("person", 0.7, 0.2, 1.64), this.body("person", 0.58, 0.44, 1.86), this.body("person", 0.66, 0.24, 2.09)]; for (const b of [this.me, ...this.people]) for (const m of b.parts) if (m.s) add([0, 0, 0], m.s, m.ink, -1, { of: b, m });
    const n = L.length, f = (k) => new Float32Array(n * k), C = (this.C = { n, nPlates: 0, list: L.map((b) => ({ ...b, p: b.p.toArray() })), robot: new Uint8Array(n), P: f(4), Q: f(4), S: f(4), LA: f(4), LE: f(4), dim: new Float32Array([1]) }); L.forEach((b, i) => { C.LA.set(b.ink.slice(0, 4), i * 4); C.LE.set(b.ink.slice(4), i * 4); C.P[i * 4 + 3] = 2.001; });
    this.set = stage.crowd(C, 1); for (const m of [this.set.meshes[2], this.set.meshes[3], ...this.set.shadow]) m.visible = false; this.buildRound(stage); this.draw();
  }
  /** A small figure, all rounded: where each part hangs, and what it swings from. r is how thick, l how long. */
  body(kind, tall, z, x = -1.75) {
    const k = tall / 0.66, P = [], me = kind === "me", pill = (name, at, r, l, ink, from = null) => P.push({ name, at: V(...at.map((v) => v * k)), r: r * k, l: (l * k) / 2, ink, from: from && V(...from.map((v) => v * k)) }), box = (at, s, ink) => P.push({ name: "", at: V(...at.map((v) => v * k)), s: s.map((v) => v * k), ink }), skin = me ? "white" : "gold";
    for (const d of [-1, 1]) { pill(d < 0 ? "legL" : "legR", [0, 0.125, d * 0.05], 0.036, 0.178, skin, [0, 0.23, d * 0.045]); pill(d < 0 ? "armL" : "armR", [0, 0.315, d * 0.122], 0.026, 0.16, skin, [0, 0.4, d * 0.115]); }
    pill("body", [0, 0.325, 0], 0.078, 0.07, skin); if (me) { pill("head", [0, 0.545, 0], 0.112, 0.012, "white"); box([0.082, 0.54, 0], [0.06, 0.105, 0.15], "black"); for (const d of [-1, 1]) box([0.114, 0.545, d * 0.036], [0.01, 0.052, 0.026], "lit"); box([0.076, 0.35, 0], [0.012, 0.055, 0.055], "lit"); } else pill("head", [0, 0.545, 0], 0.086, 0.018, "gold");
    return { kind, k, x, z, y: BANK, parts: P, step: 0, up: 0, face: me ? 0.55 : Math.PI - 0.7, hop: 0 };
  }
  /** Everything round is one shape, stretched to length. */
  buildRound(stage) {
    const L = (this.round = []); for (const of of [this.me, ...this.people]) for (const m of of.parts) if (m.r) L.push({ of, m }); const g = new THREE.InstancedBufferGeometry(), e = new THREE.SphereGeometry(1, 18, 14); g.setIndex(e.index); g.setAttribute("position", e.attributes.position); g.instanceCount = L.length; const at = (name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }; this.rP = at("aP"); this.rQ = at("aQ"); this.rS = at("aS");
    this.pills = new THREE.Mesh(g, stage.material("attribute vec4 aP,aQ,aS; varying vec3 vN,vW; varying float vI; vec3 rot(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); } void main(){ vec3 p=position*aP.w; p.y+=sign(position.y)*aS.x; vN=rot(aQ,position); vW=rot(aQ,p)+aP.xyz; vI=aS.y; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }", `precision highp float; varying vec3 vN,vW; varying float vI; uniform vec3 uEye; void main(){ vec3 n=normalize(vN), v=normalize(uEye-vW), l=normalize(vec3(-.5,.65,.6)), h=normalize(l+v); float nl=max(dot(n,l),0.), rim=pow(1.-max(dot(n,v),0.),2.6), up=.5+.5*n.y, sp=pow(max(dot(n,h),0.),mix(26.,40.,vI)); vec3 a=mix(vec3(.95,.87,.75),vec3(.82,.41,.10),vI), c=a*(.16+.2*up+.86*nl)+mix(vec3(.35),vec3(1.,.72,.34),vI)*sp*mix(.35,.8,vI)+vec3(1.,.62,.26)*rim*.28; gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`, {}, {})); Object.assign(this.pills, { frustumCulled: false, renderOrder: 1, visible: false }); stage.world.add(this.pills);
  }
  start() { this.on = true; this.t = this.line = this.built = this.walked = this.after = 0; this.glow = -1; }
  /** The line that is being said decides how far the work may go. */
  says(line) { this.line = line; }
  stop() { this.on = false; }
  /** Gone at once. */
  hide() { this.on = false; this.show = 0; this.pills.visible = this.set.all.visible = false; }
  /** A tap: lights run across. */
  light() { if (this.built < 1 || this.glow >= 0) return false; this.glow = 0; return true; }
  /** The people, and the ground they stand on, lead to Contact. */
  hit(ray) { if (!this.on || this.built < 1) return ""; const near = (x, y, r) => { const v = this.world(V(x, y, 0.3)).sub(ray.origin), d = v.dot(ray.direction); return Math.sqrt(Math.max(0, v.lengthSq() - d * d)) < r * this.k; }; if (near(1.86, -0.05, 0.6)) return "people"; for (let x = -1.7; x < 1.3; x += 0.25) for (let y = -0.9; y < 1.1; y += 0.25) if (near(x, y, 0.3)) return "bridge"; return ""; }
  /** From the drawing to the world. */
  world(p, out = V()) { return out.copy(p).applyQuaternion(this.turn).multiplyScalar(this.size).add(OFF_.copy(OFF).setZ(this.depth)).multiplyScalar(this.k).applyQuaternion(BOARD.q).add(BOARD.o); }
  /** The plan: every line of the drawing as a row of points. */
  draw() {
    const n = 1782, P = (this.plan = new Float32Array(n * 3)), rows = [], row = (w, f) => rows.push({ w, f }), line = (a, b, w) => row(w ?? Math.hypot(b[0] - a[0], b[1] - a[1]), (e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] ?? 0.3]);
    for (const z of [FAR, NEAR]) { row(3.1, (e) => { const x = (END + 0.16) * (2 * e - 1); return [x, cableAt(x), z]; }); for (const d of [-1, 1]) for (const k of [-1, 1]) line([d * TOWER + k * 0.06, FOOT, z], [d * TOWER + k * 0.045, TOP + 0.1, z]); for (let i = -8; i <= 8; i++) { const x = i * 0.132; if (Math.abs(Math.abs(x) - TOWER) > 0.07 && cableAt(x) - deckAt(x) > 0.09) line([x, deckAt(x), z], [x, cableAt(x), z], (cableAt(x) - deckAt(x)) * 0.55); } }
    for (const z of [0.13, 0.47]) for (const y of [0, -0.06]) row(2.3, (e) => { const x = END * (2 * e - 1); return [x, deckAt(x) + y, z]; }); for (let i = 0; i <= PIPS; i += 2) { const x = -END + (2 * END * i) / PIPS; row(0.2, (e) => [x, deckAt(x), 0.13 + 0.34 * e]); }
    // measuring lines, as on a drawing
    const h = 1.28; line([-TOWER, h, 0.3], [TOWER, h, 0.3], 0.8); for (const d of [-1, 1]) { line([d * TOWER, h - 0.07, 0.3], [d * TOWER, h + 0.07, 0.3], 0.16); row(0.22, (e) => { const a = (e - 0.5) * 1.7; return [d * (TOWER - Math.abs(a) * 0.09), h + a * 0.05, 0.3]; }); }
    this.wet = rows.length; for (let j = 0; j < 4; j++) row(1.75, (e) => [(END - 0.02) * (2 * e - 1), -1.12 - j * 0.045, 0.05 + j * 0.2]);
    const all = rows.reduce((a, r) => a + r.w, 0); this.water = new Uint8Array(n); let i = 0, sum = 0; rows.forEach((r, k) => { sum += r.w; const end = k === rows.length - 1 ? n : Math.round((n * sum) / all), m = end - i; for (let j = 0; j < m; j++, i++) { P.set(r.f((j + 0.5) / m), i * 3); this.water[i] = k >= this.wet ? 1 : 0; } });
  }
  /** Where gold point i is. */
  point(i, out) { const P = this.plan, a = i * 3; this.w_ ??= V(); this.w_.set(P[a], P[a + 1], P[a + 2]); if (this.water[i]) this.w_.y += 0.024 * Math.sin(P[a] * 9 + this.s.time * 1.6 + P[a + 2] * 11);  return this.world(this.w_, out); }
  /** How bright the points are: the plan steps back once the real thing stands. */
  get points() { return 1 - 0.4 * smooth(0.2, 1, this.built); }
  step(dt) {
    this.show = clamp(this.show + (this.on ? dt / 0.6 : -dt / 0.3)); this.pills.visible = this.set.all.visible = this.show > 0.004; if (!this.set.all.visible) return; this.k = BOARD.k; const T = TIMES, C = this.C, t = (this.t += dt); if (this.calm) this.built = this.walked = this.after = 1; else if (this.on) { if (this.line > 0 && t > T.plan) this.built = clamp(this.built + dt / T.build); if (this.line > 1 && this.built === 1) this.walked = clamp(this.walked + dt / T.walk); if (this.walked === 1) { if (!this.after) this.light(); this.after += dt; } } const built = this.built, w = this.walked;
    { const m = this.me, e = smooth(0, 1, w), x0 = -1.72, x1 = 1.3; m.x = x0 + (x1 - x0) * e; m.y = Math.abs(m.x) < END ? deckAt(m.x) : BANK; const v = w > 0 && w < 1 ? Math.sin(Math.PI * w) ** 0.4 : 0; m.step = 0.55 * v * Math.sin(m.x * 17); m.up = smooth(0, 0.4, this.after) * (1 - smooth(3.4, 4, this.after)) * (2.5 + 0.25 * Math.sin(t * 7)); m.face = 0.55 - 0.35 * smooth(0.6, 1, built); m.hop = 0.012 * v * Math.abs(Math.cos(m.x * 17)); }
    // the people see the robot coming, and wave until it is with them
    this.people.forEach((p, i) => { const a = 0.74 + i * 0.07, u = smooth(a, a + 0.12, w) * (1 - smooth(3 + i * 0.3, 3.6 + i * 0.3, this.after)); p.up = i === 1 ? 0 : u * (2.6 + 0.28 * Math.sin(t * 6 + i * 2)); p.hop = 0.03 * u * Math.max(0, Math.sin(t * 5 + i * 1.7)); });
    if (this.calm) for (const p of [this.me, this.people[0]]) p.up = 2.6;
    if (this.glow >= 0 && (this.glow += dt) > 3) this.glow = -1; const p = V(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), base = BOARD.q.clone().multiply(this.turn), Y = V(0, 1, 0), Z = V(0, 0, 1);
    const limb = (o, m) => { r.setFromAxisAngle(Y, -o.face); p.copy(m.at); q.identity(); if (m.from) { const leg = m.name.startsWith("leg"), d = m.name.endsWith("L") ? 1 : -1, w = leg ? o.step * d : m.name === "armR" && o.up ? o.up : -o.step * d * 0.8; q.setFromAxisAngle(Z, w); p.sub(m.from).applyQuaternion(q).add(m.from); } p.applyQuaternion(r).add(add_.set(o.x, o.y + o.hop, o.z)); q.premultiply(r); };
    this.round.forEach(({ of, m }, i) => { limb(of, m); this.world(p, p); q.premultiply(base); const k = smooth(0, 1, this.show * 1.2) * this.k * this.size; this.rP.setXYZW(i, p.x, p.y, p.z, Math.max(1e-4, m.r * k)); this.rQ.setXYZW(i, q.x, q.y, q.z, q.w); this.rS.setXYZW(i, m.l * k, m.ink === "gold" ? 1 : 0, 0, 0); }); this.rP.needsUpdate = this.rQ.needsUpdate = this.rS.needsUpdate = true;
    this.list.forEach((b, i) => {
      const a = i * 4; let k = smooth(0, 1, this.show * 1.2); if (b.of) limb(b.of, b.m); else { p.copy(b.p); q.copy(b.q); if (b.at >= 0) { const u = clamp((built * 1.08 - b.at) / 0.07); k *= u <= 0 ? 0 : back(u); p.y += (1 - smooth(0, 1, u)) * 0.12; } }
      this.world(p, p); q.premultiply(base); C.P[a] = p.x; C.P[a + 1] = p.y; C.P[a + 2] = p.z; q.toArray(C.Q, a); for (let j = 0; j < 3; j++) C.S[a + j] = Math.max(1e-4, b.s[j] * k * this.k * this.size);
      if (b.road !== undefined) { const lit = this.glow < 0 ? 0 : Math.exp(-(((b.road + 1.6 - this.glow * 1.7) / 0.22) ** 2)); C.LE.set([2.2 * lit, 1.3 * lit, 0.5 * lit], a); }
    }); for (const f of this.set.fly) f.needsUpdate = true;
  }
}
