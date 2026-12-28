// The gold points: one set that draws everything in About. They fly, settle, move aside for a finger and come back.
import * as THREE from "three";
import { EDGE, INNER, N, NP, PLACES, SHAPES } from "./shapes.js";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** The board everything is drawn on. Where it is depends on the layout: free in the air next to the seat, or the screen in the robot's hands. */
export const BOARD = { o: V(2, 2, 1), ax: V(1, 0, 0), up: V(0, 1, 0), out: V(0, 0, 1), q: new THREE.Quaternion(), k: 0.93, u: 1, m: new THREE.Matrix4() };
export const setBoard = (o, q, k) => { const B = BOARD; B.o.copy(o); B.q.copy(q); B.k = k; B.u = k / 0.93; B.ax.set(1, 0, 0).applyQuaternion(q); B.up.set(0, 1, 0).applyQuaternion(q); B.out.set(0, 0, 1).applyQuaternion(q); B.m.compose(o, q, new THREE.Vector3(k, k, B.u)); };
export const onBoard = (x, y, z = 0, out = V()) => { const B = BOARD, k = B.k, u = z * B.u; x *= k; y *= k; return out.set(B.o.x + B.ax.x * x + B.up.x * y + B.out.x * u, B.o.y + B.ax.y * x + B.up.y * y + B.out.y * u, B.o.z + B.ax.z * x + B.up.z * y + B.out.z * u); };

/** The journey, stop after stop. remote: worked from there. again: the second time in one place. */
export const STOPS = [
  { at: "bridgeport", name: "Bridgeport", year: "2016", more: "University of Bridgeport, Connecticut. A master’s in computer science, 2016." },
  { at: "bentonville", name: "Bentonville", year: "2017", more: "Bentonville, first time. Walmart Global Tech, 2017 to 2018." },
  { at: "littlerock", name: "Little Rock", year: "2018", more: "Arkansas Department of Education, 2018 to 2020." },
  { at: "albany", name: "Albany, remote", year: "2020", remote: true, more: "Tyler Technologies, 2020 to 2024. I worked from Albany, New York." },
  { at: "bentonville", name: "Bentonville", year: "2024", again: true, more: "Bentonville again. Sam’s Club, 2024 to 2026." },
  { at: "atlanta", name: "Atlanta", year: "2026", more: "Tropical Smoothie Cafe, since February 2026." },
];
const LIFT = [0.62, 0.2, 0.7, 0.62, 0.42], STEPS = 150;

export class Dust {
  constructor(stage) {
    this.s = stage; this.n = N; this.shape = "palm"; this.t = 99; this.sec = 1; this.palm = V(-1.3, 2.7, 1.1); this.palmGoal = V(); this.show = 0; this.finger = null; this.wave = { t: 9, x: 0, y: 0 }; this.edge = 0; this.edgeGoal = 0; this.travel = 0; this.travelGoal = 0; this.pane = 0; this.paneGoal = 0; this.trailShow = 0; this.count = 0; this.calm = false; this.slide = 0; this.uU = { value: 1 }; this.fat = 1;
    const n = N; this.P = new Float32Array(n * 3); this.A = new Float32Array(n * 3); this.D = new Float32Array(n * 3); this.W = new Float32Array(n * 3); this.look = new Float32Array(n * 2); this.delay = new Float32Array(n); this.rnd = Float32Array.from({ length: n * 4 }, (_, i) => hash(i + 3)); this.far = new Float32Array(n);
    this.spread = SHAPES.map; const a = PLACES.atlanta; let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, (this.far[i] = Math.hypot(SHAPES.map[i * 2] - a[0], SHAPES.map[i * 2 + 1] - a[1]))); for (let i = 0; i < n; i++) this.far[i] /= m;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", (this.aP = new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage))); g.setAttribute("aLook", (this.aL = new THREE.BufferAttribute(this.look, 2).setUsage(THREE.DynamicDrawUsage)));
    const points = (geo, vs, fs, u = {}) => { const o = new THREE.Points(geo, stage.material(vs, fs, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, { uDot: { value: stage.dot }, ...u })); o.frustumCulled = false; o.renderOrder = 7; stage.world.add(o); return o; };
    this.mesh = points(g, "attribute vec2 aLook; uniform vec2 uDot; varying float vG; void main(){ vG=aLook.y; vec4 q=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=max(aLook.x*uDot.x/-q.z,1.6); }",
      "precision highp float; varying float vG; void main(){ float d=length(gl_PointCoord-.5)*2.; float core=(1.-smoothstep(.25,.55,d)), halo=max(0.,1.-d); vec3 c=mix(vec3(1.,.60,.20),vec3(1.,.93,.74),clamp(vG*.55,0.,1.)); gl_FragColor=vec4(c*(core*(.62+.6*vG)+halo*halo*.30*(.5+vG)),1.); }");
    // state lines
    const seg = []; for (const [L, k] of [[EDGE, 1], [INNER, 0.42]]) for (const l of L) for (let i = 2; i < l.length; i += 2) for (const j of [i - 2, i]) { seg.push(l[j] / 1000, l[j + 1] / 1000, -0.012, k); } const lg = new THREE.BufferGeometry(), f = new Float32Array(seg), ib = new THREE.InterleavedBuffer(f, 4); lg.setAttribute("position", new THREE.InterleavedBufferAttribute(ib, 3, 0)); lg.setAttribute("aK", new THREE.InterleavedBufferAttribute(ib, 1, 3));
    this.lines = new THREE.LineSegments(lg, stage.material("attribute float aK; varying float k; void main(){ k=aK; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }", "precision highp float; varying float k; uniform float uA; void main(){ gl_FragColor=vec4(vec3(1.,.68,.32)*k*uA,1.); }", { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, { uA: { value: 0 } })); this.lines.renderOrder = 7; this.lines.frustumCulled = false; stage.world.add(this.lines);
    // the way from stop to stop: arcs that stand off the map
    const way = [], tag = []; for (let k = 0; k < STOPS.length - 1; k++) { const p = PLACES[STOPS[k].at], q = PLACES[STOPS[k + 1].at]; for (let i = 0; i < STEPS; i++) { const e = i / STEPS, arc = Math.sin(Math.PI * e), side = (k === 2 ? 0.16 : k === 3 ? -0.2 : 0) * arc; way.push(p[0] + (q[0] - p[0]) * e + side * 0.3, p[1] + (q[1] - p[1]) * e + side, 0.02 + LIFT[k] * arc * 0.55); tag.push(k + e, STOPS[k].remote || STOPS[k + 1].remote ? 1 : 0); } }
    this.way = new Float32Array(way); const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.BufferAttribute(this.way, 3)); wg.setAttribute("aTag", new THREE.Float32BufferAttribute(tag, 2));
    this.trail = points(wg, "attribute vec2 aTag; uniform float uU; uniform vec2 uDot; uniform float uGo,uA; varying float vG; void main(){ float d=uGo-aTag.x; vG=step(0.,d)*uA*(.62+1.5*exp(-d*9.)); if(aTag.y>.5&&fract(aTag.x*16.)>.5) vG*=.12; vec4 q=viewMatrix*modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=(.044+.060*exp(-max(d,0.)*30.))*uU*uDot.x/-q.z; }", "precision highp float; varying float vG; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(vec3(1.,.60,.20),vec3(1.,.93,.74),clamp(vG-.4,0.,1.))*(1.-smoothstep(.2,1.,d))*vG,1.); }", { uGo: { value: 0 }, uA: { value: 0 }, uU: this.uU });
    // a ring on every stop
    const rg = new THREE.BufferGeometry(), rp = [], rt = []; STOPS.forEach((s, i) => { rp.push(...PLACES[s.at], 0.02); rt.push(i, s.remote ? 1 : 0, s.again ? 1.75 : 1); }); rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute("aStop", new THREE.Float32BufferAttribute(rt, 3));
    this.rings = points(rg, "attribute vec3 aStop; uniform float uU; uniform vec2 uDot; uniform float uGo,uA,uPick,uTime; varying vec3 v; void main(){ float on=smoothstep(-.02,.10,uGo-aStop.x), pop=1.+.9*exp(-max(uGo-aStop.x,0.)*7.)+(abs(uPick-aStop.x)<.5?.35+.12*sin(uTime*5.):0.); v=vec3(on*uA,aStop.y,aStop.z); vec4 q=viewMatrix*modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=.20*uU*aStop.z*mix(1.,pop,1.)*uDot.x/-q.z; }", "precision highp float; varying vec3 v; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float d=length(p), w=.16/v.z, ring=(1.-smoothstep(w*.4,w,abs(d-.78))); if(v.y>.5) ring*=step(.42,fract(atan(p.y,p.x)*1.2732)); float dot_=v.y>.5||v.z>1.2?0.:(1.-smoothstep(.24,.42,d)); gl_FragColor=vec4(vec3(1.,.86,.58)*(ring*1.1+dot_*1.4)*v.x,1.); }", { uGo: { value: 0 }, uA: { value: 0 }, uPick: { value: -9 }, uU: this.uU });
    this.lay(); for (let i = 0; i < n; i++) { this.target(i, "palm", this.v); this.v.toArray(this.P, i * 3); } this.A.set(this.P);
  }
  v = V(); w = V(); f = V();
  /** Where point i belongs in a shape, this moment. */
  target(i, shape, out) {
    if (shape === "ring" || shape === "rim" || shape === "mist") return this.frame[shape](i, out);
    const r = this.rnd, o = i * 4, T = this.s.time;
    if (shape === "palm") { const a = r[o] * 6.283 + T * (0.5 + r[o + 1]), z = r[o + 2] * 2 - 1, q = Math.sqrt(1 - z * z), R = 0.04 + 0.115 * Math.cbrt(r[o + 3]); return out.set(this.palm.x + Math.cos(a) * q * R, this.palm.y + z * R, this.palm.z + Math.sin(a) * q * R); }
    if (shape === "atlanta") { const a = r[o] * 6.283 + T * 2, R = 0.012 + 0.10 * Math.sqrt(r[o + 1]); return onBoard(PLACES.atlanta[0] + Math.cos(a) * R, PLACES.atlanta[1] + Math.sin(a) * R, 0.03 + 0.05 * r[o + 2], out); }
    if (shape === "bridge" && this.bridge) return this.bridge.point(i, out); if (shape === "model" && this.model) return this.model.corner(i, out); if (shape === "book" && i >= N - NP) return this.page(i - (N - NP), out);
    const S = shape === "map" ? SHAPES.map : SHAPES[shape], x = S[i * 2], y = S[i * 2 + 1]; return onBoard(x, y, 0.012 + 0.012 * r[o], out);
  }
  /** The book is drawn with fewer points than there are. The rest thicken its lines, evenly. */
  page(j, out) { const B = SHAPES.book, k = Math.floor((j * B.length) / 2 / NP) * 2, r = this.rnd, o = j * 4; return onBoard(B[k] + 0.024 * (r[o] - 0.5), B[k + 1] + 0.024 * (r[o + 1] - 0.5), 0.02, out); }
  /** Sends every point to another shape. */
  go(shape, { sec = 1.5, stagger = 0.9, lift = 0.7, order = "x" } = {}) {
    if (this.shape === shape) return; this.A.set(this.P); this.D.fill(0); this.W.fill(0); this.shape = shape; this.t = 0; this.sec = this.calm ? 0.01 : sec; this.stagger = this.calm ? 0 : stagger; this.lift = this.calm ? 0 : lift;
    for (let i = 0; i < N; i++) this.delay[i] = this.stagger * (order === "far" ? this.far[i] * 0.9 + 0.1 * this.rnd[i * 4] : order === "x" ? 0.55 * (i / N) + 0.45 * this.rnd[i * 4] : this.rnd[i * 4]);
  }
  /** Everything at the start again, for a visitor who comes back. */
  jump(shape) { this.shape = shape; this.t = 99; this.lay(); for (let i = 0; i < this.n; i++) { this.target(i, shape, this.v); this.v.toArray(this.P, i * 3); } this.A.set(this.P); this.D.fill(0); this.W.fill(0); }
  fresh() { this.gone = false; this.show = 0; this.jump("ring"); this.edge = this.edgeGoal = this.travel = this.travelGoal = this.trailShow = 0; this.finger = null; this.slide = 0; }
  hide() { for (const o of [this.mesh, this.lines, this.trail, this.rings]) o.visible = false; }
  /** The lines, the way and the rings go where the board goes. */
  lay() { for (const o of [this.lines, this.trail, this.rings]) { o.matrixAutoUpdate = false; o.matrix.copy(BOARD.m); o.matrixWorldNeedsUpdate = true; } this.uU.value = BOARD.u * this.fat; }
  get settled() { return this.t > this.sec + this.stagger + 0.05; }
  /** A wave through all lights, from one place on the board. */
  ripple(x, y) { this.wave = { t: 0, x, y }; }
  step(dt) {
    const { P, A, D, W, look, rnd, v } = this, n = N, T = this.s.time, k = 1 - Math.exp(-5 * dt); this.t += dt; this.palm.lerp(this.palmGoal, 1 - Math.exp(-14 * dt)); this.show = clamp(this.show + (this.gone ? -dt : dt) / (this.gone ? 0.18 : 0.8)); this.mesh.visible = this.show > 0.005; this.wave.t += dt; this.edge += (this.edgeGoal - this.edge) * (1 - Math.exp(-2.6 * dt)); this.pane += (this.paneGoal - this.pane) * (1 - Math.exp(-3.2 * dt)); this.trailShow += ((this.travelGoal > 0 ? this.trailOn ?? 1 : 0) - this.trailShow) * k;
    const F = this.finger, flat = this.shape !== "palm", R = 0.52, wt = this.wave.t, front = wt * 2.1, waving = wt < 2.4; let fx = 0, fy = 0, vx = 0, vy = 0; if (F) { fx = F.x; fy = F.y; vx = F.vx; vy = F.vy; F.vx *= Math.exp(-9 * dt); F.vy *= Math.exp(-9 * dt); }
    const boost = this.shape === "palm" ? 0.35 : 0, { ax, up, out, o: O, k: BK, u: BU } = BOARD, size = { palm: 0.036, map: 0.048, us: 0.046, hi: 0.044, book: 0.040, atlanta: 0.04, ring: 0.034, rim: 0.034, mist: 0.034, bridge: 0.034, model: 0.034 - 0.016 * clamp((this.model?.level ?? 0) / 4) }[this.shape] * BU * this.fat, dim = this.shape === "model" ? this.model.points : this.shape === "bridge" ? this.bridge.points : 1;
    for (let i = 0; i < n; i++) {
      const a = i * 3, r = i * 4; this.target(i, this.shape, v); let e = clamp((this.t - this.delay[i]) / this.sec); const air = e < 1 && e > 0 ? Math.sin(Math.PI * e) : 0; e = e * e * e * (e * (6 * e - 15) + 10);
      let x = A[a] + (v.x - A[a]) * e, y = A[a + 1] + (v.y - A[a + 1]) * e, z = A[a + 2] + (v.z - A[a + 2]) * e; if (air) { const h = air * this.lift * (0.55 + 0.9 * rnd[r + 1]), s = air * 0.5 * (rnd[r + 2] - 0.5); const w = (h + 0.55 * air) * BU, sx = (s + this.slide * air * 0.9) * BU, sy = (s * 0.4 - Math.abs(this.slide) * air * 0.5) * BU; x += ax.x * sx + up.x * sy + out.x * w; y += ax.y * sx + up.y * sy + out.y * w; z += ax.z * sx + up.z * sy + out.z * w; }
      let glow = boost + 0.55 * air + 0.16 * Math.sin(T * (0.8 + 1.7 * rnd[r + 3]) + rnd[r] * 40);
      // a finger pushes them aside and takes some along, then each swings back to its own place
      if (flat) { const rx = x - O.x, ry = y - O.y, rz = z - O.z, bx = (rx * ax.x + ry * ax.y + rz * ax.z) / BK + D[a], by = (rx * up.x + ry * up.y + rz * up.z) / BK + D[a + 1]; if (F) { const dx = bx - fx, dy = by - fy, d = Math.hypot(dx, dy); if (d < R) { const g = (1 - d / R) ** 2, q = 15 * g / Math.max(d, 0.05); W[a] += (dx * q + vx * g * 26) * dt; W[a + 1] += (dy * q + vy * g * 26) * dt; W[a + 2] += g * 13 * (0.3 + rnd[r + 1]) * dt; glow += g * 0.9; } }
        if (waving) { const d = Math.hypot(bx - this.wave.x, by - this.wave.y) - front, g = Math.exp(-d * d * 26) * (1 - wt / 2.4); glow += g * 1.9; x += g * 0.16 * BU * out.x; y += g * 0.16 * BU * out.y; z += g * 0.16 * BU * out.z; } }
      if (D[a] || D[a + 1] || D[a + 2] || W[a] || W[a + 1]) { for (let j = 0; j < 3; j++) { W[a + j] += (-30 * D[a + j] - 5.4 * W[a + j]) * dt; D[a + j] += W[a + j] * dt; } glow += Math.min(0.8, Math.hypot(W[a], W[a + 1]) * 0.35); }
      const dx = D[a] * BK, dy = D[a + 1] * BK, dz = Math.max(D[a + 2], -0.03) * BU; P[a] = x + ax.x * dx + up.x * dy + out.x * dz; P[a + 1] = y + ax.y * dx + up.y * dy + out.y * dz; P[a + 2] = z + ax.z * dx + up.z * dy + out.z * dz; look[i * 2] = size * (0.8 + 0.5 * rnd[r + 1]) * (1 + 0.35 * clamp(glow - 0.3)) * smooth(0, 1, this.show); look[i * 2 + 1] = Math.max(0, glow); if (dim < 1 && e > 0.99) look[i * 2] *= dim;
    }
    this.aP.needsUpdate = this.aL.needsUpdate = true; this.lines.material.uniforms.uA.value = this.edge; this.lines.visible = this.edge > 0.01; 
    this.travel += clamp(this.travelGoal - this.travel, -99, this.calm ? 99 : dt * (this.pace ?? 0.75)); for (const o of [this.trail, this.rings]) { o.material.uniforms.uGo.value = this.travel; o.material.uniforms.uA.value = this.trailShow; o.visible = this.trailShow > 0.01; }
  }
}
