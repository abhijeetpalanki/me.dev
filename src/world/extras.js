// Small things around the robot: gold sparks from the button that was pressed, and the board it introduces itself with.
import { TYPE } from "./type.js";
import * as THREE from "three";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Gold points that leave a button and fly to the shape that is about to change. They stay in front of it, so they touch nothing. */
export class Sparks {
  constructor(stage, n = 110) {
    this.s = stage; this.n = n; this.t = 9; this.from = V(); this.to = V(); let r = 4711; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; this.R = Float32Array.from({ length: n * 6 }, rnd); this.P = new Float32Array(n * 3); this.L = new Float32Array(n * 2); const g = new THREE.BufferGeometry();
    g.setAttribute("position", (this.aP = new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage))); g.setAttribute("aLook", (this.aL = new THREE.BufferAttribute(this.L, 2).setUsage(THREE.DynamicDrawUsage)));
    this.mesh = new THREE.Points(g, stage.material("attribute vec2 aLook; uniform vec2 uDot; varying float vG; void main(){ vG=aLook.y; vec4 q=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=max(aLook.x*uDot.x/-q.z,1.6); }",
      "precision highp float; varying float vG; void main(){ float d=length(gl_PointCoord-.5)*2.; float core=(1.-smoothstep(.25,.55,d)), halo=max(0.,1.-d); vec3 c=mix(vec3(1.,.60,.20),vec3(1.,.93,.74),clamp(vG*.6,0.,1.)); gl_FragColor=vec4(c*(core*(.6+.6*vG)+halo*halo*.3*(.5+vG))*min(vG*3.,1.),1.); }", { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }, { uDot: { value: stage.dot } })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; this.mesh.visible = false; stage.world.add(this.mesh);
  }
  /** x, y: the middle of the button, in pixels. */
  go(x, y) { this.px = x; this.py = y; this.t = 0; }
  step(dt) {
    if (this.t > 1.25) { this.mesh.visible = false; return; } this.t += dt; const { s, t, n, R, P, L, from, to } = this, c = s.camera, ray = s.ray(this.px, this.py), near = clamp(c.position.z * 0.45, 2.4, 9); from.copy(ray.origin).addScaledVector(ray.direction, (c.position.z - near) / Math.max(0.2, -ray.direction.z)); this.mesh.visible = true; const front = Math.max(2.1, near * 0.55), room = V();
    for (let i = 0; i < n; i++) {
      const o = i * 6, late = 0.45 * R[o], u = clamp((t - late) / 0.75), e = 1 - (1 - u) ** 2.2; to.set((R[o + 1] - 0.5) * 2.2, 0.7 + R[o + 2] * 4.3, front + 0.5 * R[o + 3]); room.lerpVectors(from, to, e); room.x += (R[o + 4] - 0.5) * 1.5 * Math.sin(Math.PI * e); room.y += 0.35 * Math.sin(Math.PI * e) * (R[o + 5] - 0.3); room.toArray(P, i * 3);
      L[i * 2] = 0.03 + 0.03 * R[o + 5]; L[i * 2 + 1] = u <= 0 ? 0 : smooth(0, 0.12, u) * (1 - smooth(0.62, 1, u)) * (0.6 + 0.9 * R[o + 4]);
    }
    this.aP.needsUpdate = this.aL.needsUpdate = true;
  }
}

/** The board with its gold edge is this wide in the room at size 1, this much of that high, and the corner that points down sticks out this much. */
export const PLATE = 2.47, SHARE = 0.97 / 2.47, POINT = 0.116 / 2.47;
/** The board: cream with a gold edge, like the ones in the house, and a corner that points at the robot. */
export class Board {
  constructor(stage) {
    this.s = stage; this.k = 0; this.goal = 0; this.text = ""; const c = (this.canvas = stage.makeCanvas(1024, 384)); this.ink = c.getContext("2d", { willReadFrequently: true });
    this.map = new THREE.DataTexture(new Uint8Array(1024 * 384 * 4), 1024, 384); Object.assign(this.map, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 });
    const box = (w, h, d, face) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stage.material("varying vec3 vN; varying vec2 vU; void main(){ vN=normalize(mat3(modelMatrix)*normal); vU=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }",
      `precision highp float; varying vec3 vN; varying vec2 vU; uniform sampler2D uText; uniform float uFace; void main(){ float l=.62+.38*max(dot(vN,normalize(vec3(-.4,.6,.7))),0.); vec3 gold=vec3(.88,.62,.26)*l, c=gold; if(uFace>.5&&vN.z>.6) c=mix(vec3(1.,.97,.90)*(.86+.14*l),vec3(.13,.09,.03),texture2D(uText,vU).a); gl_FragColor=vec4(c,1.); }`, {}, { uText: { value: this.map }, uFace: { value: face } })); m.frustumCulled = false; m.renderOrder = 3; return m; };
    this.all = new THREE.Group(); const plate = box(2.4, 0.9, 0.05, 1), rim = box(2.47, 0.97, 0.04, 0), beak = box(0.2, 0.2, 0.03, 0); plate.position.z = 0.012; rim.position.z = -0.02; beak.rotation.z = Math.PI / 4; this.beak = beak; this.all.add(plate, rim, beak); this.all.visible = false; stage.world.add(this.all);
  }
  say(text) {
    this.text = text; const c = this.ink, W = 1024, H = 384, rows = text.split("\n"); c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; let s = Math.min(98, (H * 0.86) / rows.length); const font = () => (c.font = `700 ${s}px ${TYPE.family}, system-ui, sans-serif`); font(); const w = Math.max(...rows.map((r) => c.measureText(r).width)); if (w > W * 0.92) { s *= (W * 0.92) / w; font(); } rows.forEach((r, i) => c.fillText(r, W / 2, H / 2 + (i - (rows.length - 1) / 2) * s * 1.12 + s * 0.04));
    const d = c.getImageData(0, 0, W, H).data, out = this.map.image.data; for (let y = 0; y < H; y++) out.set(d.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); this.map.needsUpdate = true;
  }
  /**
   * sign: where on the screen the board may be, in pixels. It hangs over the head, or stands beside it, whichever has room for words
   * that can be read. It is laid out in pixels after the camera has moved, so it never lies on the page's own words and buttons.
   */
  step(dt) {
    const s = this.s; this.k = s.calm ? this.goal : clamp(this.k + (this.goal > this.k ? dt / 0.34 : -dt / 0.2)); const u = this.k; this.all.visible = u > 0.001; if (!this.all.visible) return;
    const e = u * u * (3 - 2 * u) + 0.07 * Math.sin(Math.PI * u), t = s.time, bob = s.calm || s.still ? 0 : 0.018 * Math.sin(t * 1.7), c = s.camera, R = s.signRoom(), z = R.side ? 0.45 : 0.5;
    const flat = (x, y, d) => { const v = V(x, y, d).project(c); return [((v.x + 1) / 2) * s.w, ((1 - v.y) / 2) * s.h]; }, head = flat(0, 5.45, 0.3), one = (flat(1, 5.45, z)[0] - flat(0, 5.45, z)[0]) || 1, W = R.wide, H = W * SHARE;
    let x, y; if (R.side) { x = head[0] + R.side * (R.gap * one + W / 2); y = flat(0, 5.42 + bob, z)[1]; } else { x = flat(0.12, 6, z)[0]; y = flat(0, 5.95 + bob, z)[1] - W * POINT - 3 - H / 2; }
    x = Math.min(Math.max(x, R.left + W / 2), R.right - W / 2); y = Math.min(Math.max(y, R.top + H / 2), R.bottom - H / 2);
    // back from the screen to where that is in the room, at the depth of the board
    const p = V((x / s.w) * 2 - 1, 1 - (y / s.h) * 2, 0.5).unproject(c).sub(c.position), k = (z - c.position.z) / p.z, at = c.position.clone().addScaledVector(p, k), size = W / PLATE / one, to = clamp((head[0] - x) / one / size, -1.05, 1.05);
    this.all.position.copy(at); this.all.quaternion.copy(c.quaternion); this.all.scale.setScalar(Math.max(0.001, e) * size); this.now = { x, y, w: W, h: H, k: e };
    if (R.side) this.beak.position.set(-1.21 * R.side, clamp((y - head[1]) / one / size, -0.3, 0.3), -0.004); else this.beak.position.set(to, -0.46, -0.004);
  }
}

/**
 * A quick way from anywhere to anywhere: the picture that was on the screen comes apart into gold points, from the button that was
 * pressed, and the new section is already behind it. It is one flat picture, so nothing in the room can run into anything.
 */
export class Curtain {
  static TIME = 0.95;
  constructor(stage) { this.s = stage; this.t = 9; this.mesh = null; this.size = ""; }
  get on() { return this.t < Curtain.TIME; }
  build(cols, rows) {
    const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), n = cols * rows, cell = new Float32Array(n * 4); g.index = quad.index; g.setAttribute("position", quad.attributes.position); g.setAttribute("uv", quad.attributes.uv); let r = 911; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) cell.set([(i % cols + 0.5) / cols, (Math.floor(i / cols) + 0.5) / rows, rnd(), rnd()], i * 4); g.setAttribute("aCell", new THREE.InstancedBufferAttribute(cell, 4)); g.instanceCount = n;
    if (this.mesh) { this.mesh.geometry.dispose(); this.mesh.geometry = g; } else {
      this.mesh = new THREE.Mesh(g, this.s.material(`attribute vec4 aCell; uniform vec4 uGrid,uFrom; uniform float uAspect,uFlat; varying vec2 vUv,vAt; varying vec3 vK;
        void main(){ vec2 c=aCell.xy, away=(c-uFrom.xy)*vec2(uAspect,1.); float t=clamp((uFrom.z-.30*min(1.,length(away)/max(1.,uAspect))-.10*aCell.z)/.55,0.,1.), e=t*t*(3.-2.*t);
          float small=mix(1.,.30+.16*aCell.w,smoothstep(0.,.5,t)); vec2 go=normalize(vec2(.5,.52)-c+1e-3)*.10*e*e+vec2((aCell.w-.5)*.09,(aCell.z-.25)*.12)*e; go*=1.-uFlat; small=mix(small,1.,uFlat);
          vUv=(c*uGrid.xy+position.xy)/uGrid.xy; vAt=position.xy*2.; vK=vec3(smoothstep(.12,.55,t)*(1.-uFlat),1.-smoothstep(.55,1.,t),aCell.z); if(t>=1.) small=0.; vec2 p=c+go+position.xy*small*1.02/uGrid.xy; gl_Position=vec4(p*2.-1.,0.,1.); }`,
        `precision highp float; uniform sampler2D uPicture; varying vec2 vUv,vAt; varying vec3 vK;
        void main(){ vec3 c=texture2D(uPicture,vUv).rgb; float light=smoothstep(.05,.3,max(c.r,max(c.g,c.b))), round=1.-smoothstep(.55,1.,length(vAt)); vec3 gold=mix(vec3(1.,.60,.20),vec3(1.,.90,.66),(1.-smoothstep(0.,.6,length(vAt)))*.8)*(.5+.7*vK.z);
          gl_FragColor=vec4(mix(c,gold,vK.x),mix(1.,round*light,vK.x)*vK.y); }`, { transparent: true, depthTest: false, depthWrite: false }, { uGrid: { value: new THREE.Vector4() }, uFrom: { value: new THREE.Vector4() }, uFlat: { value: 0 }, uPicture: { value: null } }));
      this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.visible = false; this.s.world.add(this.mesh);
    }
    this.mesh.material.uniforms.uGrid.value.set(cols, rows, 0, 0);
  }
  /** Takes the picture that is on the screen now. x, y: the button, in pixels. */
  take(x, y) {
    const s = this.s, r = s.renderer, W = r.domElement.width, H = r.domElement.height, size = W + "x" + H, step = s.w > 900 ? 15 : 11, U = () => this.mesh.material.uniforms;
    if (this.size !== size) { this.map?.dispose(); this.map = new THREE.FramebufferTexture(W, H); this.map.minFilter = this.map.magFilter = THREE.LinearFilter; this.map.generateMipmaps = false; this.size = size; this.build(Math.max(8, Math.round(s.w / step)), Math.max(8, Math.round(s.h / step))); U().uPicture.value = this.map; }
    s.render(); r.copyFramebufferToTexture(this.map); this.t = 0; U().uFlat.value = s.calm ? 1 : 0; U().uFrom.value.set(x / s.w, 1 - y / s.h, 0, 0); this.mesh.visible = true;
  }
  step(dt) { if (!this.mesh?.visible) return; this.t += dt; this.mesh.material.uniforms.uFrom.value.z = this.t; if (this.t >= Curtain.TIME) this.mesh.visible = false; }
}
