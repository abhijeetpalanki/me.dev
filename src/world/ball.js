// The gold cricket ball, and how a hand holds it. On Home the robot tosses it or bounces it on the floor.
import { BackSide, Matrix4, Mesh, Quaternion, SphereGeometry, Vector3 } from "three";
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const GOLD = [0.83, 0.48, 0.15, 1, 0, 0, 0, 0.24];
export const basis = (x, y, z) => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
/** The way a hand is turned, from where its fingers point and where its palm faces. */
export const turned = (h) => { const y = V(h[3], h[4], h[5]).normalize().negate(), n = V(h[6], h[7], h[8]), z = n.addScaledVector(y, -n.dot(y)).normalize(); return basis(y.clone().cross(z), y, z); };
/** r: its size. seat: its middle in the space of the hand that holds it, for the robot's right hand. For the left one x is turned round. shut and wide: the fingers around it, and out of its way. */
export const BALL = { r: 0.16, seat: V(0.032, -0.229, 0.207), shut: [0.691, 0.65, 0.603, 0.533, 0.292, -0.463, 0.049], wide: [0.24, 0.22, 0.22, 0.24, 0.05, 0.75, 0.05] };
export const seatOf = (hand, d) => V(-d * BALL.seat.x, BALL.seat.y, BALL.seat.z).applyQuaternion(turned(hand));

export class Ball {
  constructor(stage) {
    this.s = stage; this.at = V(); this.make();
    // the gold points it is made of, each on a straight line of its own
    let r = 31; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, n = 46, f = (k) => new Float32Array(n * k), list = [];
    for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, w = Math.sqrt(1 - y * y), way = V(Math.cos(a) * w, y, Math.sin(a) * w); list.push({ way, far: 0.42 + 0.3 * rnd(), late: 0.35 * rnd(), p: [i * 0.37, 0, 0], s: [0.04, 0.04, 0.04], color: 0, cut: 0, bend: [0, 0, 0, 0, 0, 0, 0, 0] }); }
    this.C = { n, nPlates: 0, list, robot: new Uint8Array(n), P: f(4), Q: f(4), S: f(4), LA: f(4), LE: f(4), dim: new Float32Array([1]) }; list.forEach((b, i) => { this.C.LA.set(GOLD.slice(0, 4), i * 4); this.C.LE.set(GOLD.slice(4), i * 4); this.C.P[i * 4 + 3] = 2.001; this.C.Q[i * 4 + 3] = 1; });
    this.set = stage.crowd(this.C, 1); this.show(false);
  }
  /** Gold, with the seam of a real one: a raised band and two rows of stitches. */
  make() {
    const s = this.s, g = new SphereGeometry(BALL.r, 40, 28), vs = "varying vec3 vN,vW,vL; uniform float uFlip; void main(){ vL=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*position); vW=w.xyz; w.y*=uFlip; gl_Position=projectionMatrix*viewMatrix*w; }";
    const fs = `precision highp float; varying vec3 vN,vW,vL; uniform vec3 uEye; uniform float uFlip; void main(){ if(uFlip<0.&&vW.y<0.) discard; vec3 n=normalize(vN), v=normalize(uEye-vW), l=normalize(vec3(-.45,.75,.6)), r=reflect(-v,n); float nl=max(dot(n,l),0.), sky=smoothstep(-.2,.9,r.y), spark=pow(max(dot(r,l),0.),38.);
      vec3 c=vec3(.80,.44,.12)*(.20+.85*nl)+vec3(1.,.74,.36)*(.32*sky+.9*spark); float a=atan(vL.z,vL.x), y=abs(vL.y), w=fwidth(vL.y)+.004, band=1.-smoothstep(.175-w,.175+w,y), row=(1.-smoothstep(.022,.022+w,abs(y-.115)))*smoothstep(.30,.42,abs(fract(a*7.64)-.5)*2.), mid=1.-smoothstep(.012,.012+w,y);
      c=mix(c,vec3(.93,.86,.74)*(.22+.86*nl)+.25*spark,band); c=mix(c,vec3(.05,.035,.02),max(row,mid)*band); c=pow(clamp(c,0.,1.),vec3(1./1.6)); gl_FragColor=vec4(c*(uFlip<0.?exp(-vW.y*1.15)*.55:1.),1.); }`;
    const mesh = (material, order) => { const m = new Mesh(g, material); m.frustumCulled = false; m.renderOrder = order; return m; };
    this.meshes = [mesh(s.material(vs, fs, {}, { uFlip: { value: 1 } }), 0), mesh(s.material(vs, fs, { side: BackSide }, { uFlip: { value: -1 } }), -5)]; s.world.add(...this.meshes);
  }
  show(on) { const mirror = on && !!this.s.mirrorOn; this.meshes[0].visible = on; this.meshes[1].visible = mirror; this.points(false); }
  points(on) { this.set.all.visible = on; for (const m of this.set.shadow) m.visible = on; for (const m of [this.set.meshes[2], this.set.meshes[3]]) m.visible = on && !!this.s.mirrorOn; }
  /** at: its middle. turn: how it lies. u: 0 is gone, 1 is whole. away: which way the palm faces, so the points come from there and not through the hand. */
  put(at, turn, u, still, away) {
    this.at.copy(at); const k = still ? (u > 0 ? 1 : 0) : smooth(0.5, 1, u); for (const m of this.meshes) { m.position.copy(at); m.quaternion.copy(turn); m.scale.setScalar(Math.max(k, 1e-4)); }
    const loose = !still && u > 0 && u < 1; this.points(loose); if (!loose) return;
    const w = V(); this.C.list.forEach((b, i) => { w.copy(b.way).multiplyScalar(0.8).add(away).normalize(); const e = smooth(b.late, b.late + 0.6, u), o = i * 4, d = BALL.r * 0.5 + b.far * (1 - e), s = 0.04 * smooth(0, 0.15, u) * (1 - smooth(0.88, 1, e)); this.C.P.set([at.x + w.x * d, Math.max(0.03, at.y + w.y * d), at.z + w.z * d], o); this.C.S.set([s, s, s], o); }); for (const a of this.set.fly) a.needsUpdate = true;
  }
}
