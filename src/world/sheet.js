// The sheet of paper in Contact. It folds into a paper plane and back again.
import { TYPE } from "./type.js";
import * as THREE from "three";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// A letter page, folded the way a dart is folded. Every crease on a half starts at the same point near the nose.
const W = 0.68, H = 1.76, G = 0.014, E = 0.0035, D = Math.PI / 180; // half the width, the height, half the spine, and the paper's thickness
const WING = Math.atan(0.172), C1 = 45 * D, C2 = 22.5 * D, RAYS = [0, WING, C2, C1 - WING, C1, C1 + WING, 3 * C2, 2 * C1 - WING, 2 * C1];

export class Sheet {
  constructor(stage, title) {
    this.s = stage; this.mode = "away"; this.t = 0; this.fold = 0; this.p = V(); this.q = new THREE.Quaternion(); this.k = 0; this.out = V();
    // the crease pattern: nine rays from the nose cut each half into eight panels, and a narrow spine joins the halves
    const tri = [], w = W - G, end = (r) => { const s = Math.sin(r), c = Math.cos(r); return Math.min(s > 1e-6 ? w / s : 9e9, c > 1e-6 ? H / c : 9e9); }, at = (r, d) => [G + d * Math.sin(r), H - d * Math.cos(r)], corner = Math.atan2(w, H), poly = (pts, part, s) => { for (let i = 1; i < pts.length - 1; i++) { const f = [pts[0], pts[i], pts[i + 1]].map(([x, y, q]) => [x * s, y, q ?? part]); tri.push(...(s > 0 ? f : [f[0], f[2], f[1]])); } };
    for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const a = RAYS[i], b = RAYS[i + 1], pts = [[G, H], at(a, end(a))]; if (corner > a + 1e-6 && corner < b - 1e-6) pts.push([W, 0]); pts.push(at(b, end(b))); poly(pts, i, s);
      if (i) { const far = at(a, end(a)); poly([[G, H, i - 1], [...far, i - 1], [...far, i], [G, H, i]], i, s); } } // the rounded edge of a crease, as wide as the paper is thick
    poly([[-G, 0], [G, 0], [G, H], [-G, H]], 8, 1); this.panels = tri.map((r) => r[2]);
    this.tri = tri; const n = tri.length, g = new THREE.BufferGeometry(); this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); g.setAttribute("position", (this.aP = new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage))); g.setAttribute("normal", (this.aN = new THREE.BufferAttribute(this.N, 3).setUsage(THREE.DynamicDrawUsage))); g.setAttribute("uv", new THREE.Float32BufferAttribute(tri.flatMap(([x, y]) => [(x + W) / (2 * W), y / H]), 2));
    const c = stage.makeCanvas(512, 662), x = c.getContext("2d", { willReadFrequently: true }), tex = new THREE.DataTexture(new Uint8Array(512 * 662 * 4), 512, 662); Object.assign(tex, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 });
    this.print = (paint) => { x.clearRect(0, 0, 512, 662); x.fillStyle = x.strokeStyle = "#fff"; paint(x); const d = x.getImageData(0, 0, 512, 662).data; for (let j = 0; j < 662; j++) for (let i = 0; i < 512; i++) tex.image.data[((661 - j) * 512 + i) * 4] = d[(j * 512 + i) * 4 + 3]; tex.needsUpdate = true; }; this.write = () => { x.clearRect(0, 0, 512, 662); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `700 50px ${TYPE.family}, system-ui, sans-serif`; x.fillText(title, 256, 176); x.lineWidth = 4; x.strokeStyle = "#fff"; for (const y of [258, 326]) { x.beginPath(); x.moveTo(70, y); x.lineTo(442, y); x.stroke(); } const d = x.getImageData(0, 0, 512, 662).data; for (let j = 0; j < 662; j++) for (let i = 0; i < 512; i++) { const o = (j * 512 + i) * 4, e = ((661 - j) * 512 + i) * 4; tex.image.data[e] = d[o + 3]; } tex.needsUpdate = true; }; this.write();
    this.mesh = new THREE.Mesh(g, stage.material("varying vec3 vN,vW; varying vec2 vU; void main(){ vU=uv; vN=normal; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }", `precision highp float; varying vec3 vN,vW; varying vec2 vU; uniform sampler2D uInk; uniform vec3 uEye; uniform float uK; uniform vec4 uMade; uniform float uShut;
      float crease(vec2 p,float r){ vec2 u=vec2(sin(r),cos(r)); float d=abs(p.x*u.y-p.y*u.x), w=max(fwidth(d),.002); return 1.-smoothstep(w*.7,w*1.7,d); }
      void main(){ bool f=gl_FrontFacing; vec3 n=normalize(vN)*(f?1.:-1.), v=normalize(uEye-vW), L=normalize(vec3(-.55,.62,.62)); float nl=max(dot(n,L),0.), rim=max(dot(n,normalize(vec3(.8,.2,-.4))),0.); vec2 e=min(vU,1.-vU)*vec2(${(2 * W).toFixed(2)},${H.toFixed(2)}); float edge=1.-smoothstep(.018,.028,min(e.x,e.y)); vec3 paper=vec3(.78,.66,.47)*(.16+.92*nl+.22*rim), gold=vec3(.95,.60,.20)*(.35+.9*nl+.5*rim);
      vec3 c=mix(paper,gold,edge); if(f) c=mix(c,vec3(.07,.05,.03),texture2D(uInk,vU).r*.92*(1.-uShut*step(abs(vU.x*2.-1.),${(G / W).toFixed(4)}))); vec2 p=vec2(abs(vU.x*2.-1.)*${W.toFixed(3)}-${G.toFixed(3)},(1.-vU.y)*${H.toFixed(3)}); float k=max(max(uMade.x*crease(p,${C1.toFixed(4)}),uMade.y*max(crease(p,${C2.toFixed(4)}),crease(p,${(3 * C2).toFixed(4)}))),max(uMade.z*crease(p,0.),uMade.w*max(max(crease(p,${WING.toFixed(4)}),crease(p,${(C1 - WING).toFixed(4)})),max(crease(p,${(C1 + WING).toFixed(4)}),crease(p,${(2 * C1 - WING).toFixed(4)}))))); c*=1.-.20*k; c=c*1.05; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),uK); }`, { side: THREE.DoubleSide, transparent: true }, { uInk: { value: tex }, uK: { value: 1 }, uShut: { value: 0 }, uMade: { value: (this.made = new THREE.Vector4(0, 0, 0, 0)) } })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.mesh.visible = false; stage.world.add(this.mesh);
  }
  /** How far each fold has gone, in the order a hand would make them. */
  angles(k = this.fold) { const e = (a, b) => smooth(a, b, k); return { f1: Math.PI * e(0, 0.24), l1: e(0.17, 0.24), f2: Math.PI * e(0.27, 0.5), l2: e(0.43, 0.5), half: (Math.PI / 2) * e(0.52, 0.7), wing: 2.5 * e(0.72, 0.87) - (2.5 - Math.PI / 2 + 0.10) * e(0.89, 1) }; }
  /** A place on the unfolded page, folded as far as it is now, before it is turned and moved. Panels only turn: none of them stretches. */
  bend(x, y, part, out, F = this.now ?? this.angles()) {
    if (part === 8) return out.set(x, y - H / 2, 0); const s = x < 0 ? -1 : 1; let X = Math.abs(x) - G, Y = y - H, Z = 0;
    const turn = (r, a) => { const ux = Math.sin(r), uy = -Math.cos(r), al = X * ux + Y * uy, d = -X * uy + Y * ux, c = Math.cos(a), n = Math.sin(a), e = d * c - Z * n; Z = d * n + Z * c; X = al * ux - e * uy; Y = al * uy + e * ux; }; // about a crease, toward the reader
    if (part > 3) { turn(C1, F.f1); Z += E * F.l1; }
    if (part > 1 && part < 6) { turn(C2, F.f2); Z += 3 * E * F.l2; }
    if (part !== 0 && part !== 3 && part !== 4 && part !== 7) turn(WING, -F.wing);
    const c = Math.cos(F.half), n = Math.sin(F.half); return out.set(s * (G + X * c - Z * n), Y + H / 2, X * n + Z * c);
  }
  world(v) { return v.multiplyScalar(this.k).applyQuaternion(this.q).add(this.p); }
  step() {
    if (this.mode === "away") return; this.mesh.material.uniforms.uK.value = 1;
    this.now = this.angles(); { const F = this.now, m = this.made; this.mesh.material.uniforms.uShut.value = F.l1; m.set(Math.max(m.x, F.l1), Math.max(m.y, F.l2), Math.max(m.z, F.half / (Math.PI / 2)), Math.max(m.w, clamp(F.wing))); } const { P, N, tri } = this, a = V(), b = V(), c = V(), n = V(); for (let i = 0; i < tri.length; i += 3) { [a, b, c].forEach((v, j) => { const r = tri[i + j]; this.world(this.bend(r[0], r[1], r[2], v)); v.toArray(P, (i + j) * 3); }); n.copy(b).sub(a).cross(c.clone().sub(a)); if (n.lengthSq() < 1e-16) n.set(0, 0, 1); n.normalize(); for (let j = 0; j < 3; j++) n.toArray(N, (i + j) * 3); } this.aP.needsUpdate = this.aN.needsUpdate = true;
  }
}
