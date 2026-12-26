import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  Fog,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  NormalBlending,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  Scene,
  ShapeGeometry,
  SpotLight,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Material,
  type Texture,
  type WebGLRendererParameters,
} from "three";
import { Device } from "./device";
import { layoutFor, PROJECT_DEVICES, shotAt, standingAt, type Layout } from "./framing";
import { createMarkSilhouette, MARK_DEPTH } from "./mark";
import { COLORS } from "./palette";
import type { Reel } from "./screen";
import { DEVICE_IDS, DEVICES } from "./specs";
import { clamp01, poseAt, ramp, STEP, type StoryPose } from "./timeline";
import type { DeviceId, LayerLabels, ProjectReel, Quality } from "./types";

const FOV = 26;
const WAKE_SECONDS = 1.5;
/** Order in which the devices come on when woken. */
const WAKE_DELAY: Record<DeviceId, number> = { laptop: 0, phone: 0.22, kiosk: 0.4 };
const CORE_FLOOR = 0.03;
/** Size of the finished mark once it becomes the stage. */
const STAGE_SCALE = 2.1;
/** It also sinks to a low plinth, so it reads as part of the floor. */
const STAGE_THICKNESS = 0.3;

const mix = MathUtils.lerp;
const CORE_LIT = new Color("#fbf9f4");
/** As the stage the pieces go dark and only the A and the P stay lit, so the screens hold the eye. */
const CORE_STAGE = new Color("#26262a");
const FLAT = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);

export interface CoreSceneOptions {
  canvas: HTMLCanvasElement;
  quality: Quality;
  /** Called after each frame with where the three layer labels belong, in CSS pixels. */
  onLabels?: (labels: LayerLabels) => void;
  /** The GPU went away and did not come back. */
  onLost?: () => void;
  /** False centers the scene instead of leaving room for captions. */
  captions?: boolean;
  /** Lets the still-image script render without a browser. */
  renderer?: WebGLRendererParameters;
}

/**
 * Draws the story. Give it a scroll position with `scrollTo`,
 * and it renders until everything has settled, then stops. An idle page costs nothing.
 */
export class CoreScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 0.5, 60);
  private readonly quality: Quality;
  private readonly onLabels?: (labels: LayerLabels) => void;
  private readonly onLost?: () => void;
  private readonly canvas: HTMLCanvasElement;
  private readonly captions: boolean;

  private readonly devices: Record<DeviceId, Device>;
  private readonly key = new SpotLight("#fff7ea", 0, 26, 0.56, 1, 1.4);
  private readonly fill = new HemisphereLight("#f2efe9", "#1a1917", 0.1);
  private readonly rims: SpotLight[] = [];
  private readonly coreLight = new PointLight(COLORS.amber, 0, 9, 1.7);
  private readonly mark = new Group();
  private readonly inlay: Mesh<ShapeGeometry, MeshBasicMaterial>;
  private readonly halo: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly ring: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly wires: Record<DeviceId, { along: Mesh; up: Mesh }>;
  private readonly wireMaterial: MeshBasicMaterial;
  private readonly owned: (BufferGeometry | Material | Texture)[] = [];

  private layout: Layout = layoutFor(1.6);
  private width = 1;
  private height = 1;
  private pixelRatio = 1;
  /** Comes down for good on a device that can't keep up. */
  private maxPixelRatio: number;
  private target = 0;
  private current = 0;
  private awake = false;
  private wakeClock = 0;
  private reels: (Reel | null)[] = [];
  private activeProject = -1;
  private pointer = { x: 0, y: 0 };
  private sway = { x: 0, y: 0 };
  private frame = 0;
  private lastTime = 0;
  private running = false;
  private slowFrames = 0;
  private timedFrames = 0;
  private lostTimer = 0;

  private readonly scratch = { a: new Vector3(), b: new Vector3(), q: new Quaternion() };

  constructor({ canvas, quality, onLabels, onLost, captions = true, renderer }: CoreSceneOptions) {
    this.canvas = canvas;
    this.captions = captions;
    this.quality = quality;
    this.maxPixelRatio = quality === "full" ? 2 : 1.6;
    this.onLabels = onLabels;
    this.onLost = onLost;

    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      ...renderer,
    });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    this.scene.background = new Color(COLORS.ground);
    this.scene.fog = new Fog(COLORS.ground, 13, 26);

    const textureSize = quality === "full" ? 1024 : 640;
    this.devices = {
      kiosk: new Device(DEVICES.kiosk, textureSize),
      laptop: new Device(DEVICES.laptop, textureSize),
      phone: new Device(DEVICES.phone, textureSize),
    };
    for (const id of DEVICE_IDS) this.scene.add(this.devices[id].group, this.devices[id].core);

    this.buildReflections();
    this.buildLights();
    this.buildFloor();

    this.inlay = this.glow(new ShapeGeometry(createMarkSilhouette()), COLORS.amber);
    this.halo = this.glow(new PlaneGeometry(1, 1), COLORS.ember, this.haloTexture());
    this.ring = this.glow(new RingGeometry(0.965, 1, 96), COLORS.amber);
    // Solid amber rather than added light, so the A and the P keep their exact color.
    this.inlay.material.blending = NormalBlending;
    this.ring.material.blending = NormalBlending;
    this.halo.position.z = -0.004;
    this.mark.add(this.inlay, this.halo, this.ring);
    this.mark.quaternion.copy(FLAT);
    this.scene.add(this.mark);

    this.wireMaterial = this.own(
      new MeshBasicMaterial({ color: COLORS.amber, transparent: true, fog: false, toneMapped: false }),
    );
    this.wires = {
      kiosk: this.buildWire(),
      laptop: this.buildWire(),
      phone: this.buildWire(),
    };

    canvas.addEventListener("webglcontextlost", this.handleLost);
    canvas.addEventListener("webglcontextrestored", this.handleRestored);
  }

  /** Loads the project recordings. The story works without them, so a failure only leaves a screen idle. */
  async loadReels(reels: readonly ProjectReel[]): Promise<void> {
    const loaded = await Promise.allSettled(
      reels.map(async ({ src, frames }): Promise<Reel> => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return { image, frames };
      }),
    );
    this.setReels(loaded.map((result) => (result.status === "fulfilled" ? result.value : null)));
  }

  setReels(reels: (Reel | null)[]): void {
    this.reels = reels;
    this.activeProject = -1;
    this.invalidate();
  }

  resize(width: number, height: number, devicePixelRatio: number): void {
    if (width === 0 || height === 0) return;
    this.width = width;
    this.height = height;
    this.pixelRatio = Math.min(devicePixelRatio, this.maxPixelRatio);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.layout = layoutFor(width / height);
    this.invalidate();
  }

  /** `t` in steps, see timeline.ts. `immediate` skips the smoothing. */
  scrollTo(t: number, immediate = false): void {
    this.target = t;
    if (immediate) this.current = t;
    if (t > 0.12) this.wake();
    this.invalidate();
  }

  wake(immediate = false): void {
    if (immediate) this.wakeClock = WAKE_SECONDS;
    if (this.awake) return;
    this.awake = true;
    this.invalidate();
  }

  /** -1 to 1 on both axes. A small lean, so the scene feels solid under a mouse. */
  lookAt(x: number, y: number): void {
    this.pointer = { x, y };
    this.invalidate();
  }

  /** Stops and restarts drawing, for when the scene leaves the screen or the tab is hidden. */
  setRunning(running: boolean): void {
    if (running === this.running) return;
    this.running = running;
    if (running) {
      this.invalidate();
    } else {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
  }

  /** Compiles every shader before the first visible frame, so the first scroll doesn't stutter. */
  async prepare(): Promise<void> {
    const hidden: Mesh[] = [];
    this.scene.traverse((object) => {
      if (object instanceof Mesh && !object.visible) {
        object.visible = true;
        hidden.push(object);
      }
    });
    await this.renderer.compileAsync(this.scene, this.camera);
    hidden.forEach((mesh) => (mesh.visible = false));
  }

  dispose(): void {
    this.setRunning(false);
    window.clearTimeout(this.lostTimer);
    this.canvas.removeEventListener("webglcontextlost", this.handleLost);
    this.canvas.removeEventListener("webglcontextrestored", this.handleRestored);
    for (const id of DEVICE_IDS) this.devices[id].dispose();
    this.owned.forEach((item) => item.dispose());
    this.scene.environment?.dispose();
    this.key.dispose();
    this.renderer.dispose();
  }

  /** Draws one frame now. The loop uses it, and so does the still-image script. */
  render(seconds: number): boolean {
    const smoothing = 1 - Math.exp(-seconds / 0.09);
    this.current = mix(this.current, this.target, smoothing);
    if (Math.abs(this.current - this.target) < 0.0002) this.current = this.target;
    this.sway.x = mix(this.sway.x, this.pointer.x, 1 - Math.exp(-seconds / 0.35));
    this.sway.y = mix(this.sway.y, this.pointer.y, 1 - Math.exp(-seconds / 0.35));
    if (this.awake) this.wakeClock = Math.min(WAKE_SECONDS, this.wakeClock + seconds);

    const pose = poseAt(this.current);
    this.placeDevices(pose);
    this.placeCores(pose);
    this.light(pose);
    this.placeCamera();
    const playing = this.playProjects(seconds);

    this.renderer.render(this.scene, this.camera);
    this.reportLabels(pose);

    return (
      playing ||
      this.current !== this.target ||
      (this.awake && this.wakeClock < WAKE_SECONDS) ||
      Math.abs(this.sway.x - this.pointer.x) > 0.002 ||
      Math.abs(this.sway.y - this.pointer.y) > 0.002
    );
  }

  // Frame loop

  private invalidate(): void {
    if (!this.running || this.frame !== 0) return;
    this.lastTime = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (time: number): void => {
    const elapsed = this.lastTime === 0 ? 1 / 60 : (time - this.lastTime) / 1000;
    if (this.lastTime !== 0) this.watchFrameRate(elapsed);
    this.lastTime = time;
    const more = this.render(Math.min(elapsed, 0.1));
    this.frame = more && this.running ? requestAnimationFrame(this.tick) : 0;
  };

  /** Below about 40 frames a second over a second of motion, draw fewer pixels. */
  private watchFrameRate(elapsed: number): void {
    if (elapsed > 0.25) return;
    this.timedFrames += 1;
    if (elapsed > 1 / 40) this.slowFrames += 1;
    if (this.timedFrames < 60) return;
    const struggling = this.slowFrames > 36;
    this.timedFrames = 0;
    this.slowFrames = 0;
    if (!struggling) return;
    if (this.pixelRatio > 1) {
      this.maxPixelRatio = Math.max(1, this.pixelRatio - 0.35);
      this.pixelRatio = this.maxPixelRatio;
      this.renderer.setPixelRatio(this.pixelRatio);
      this.renderer.setSize(this.width, this.height, false);
    } else {
      this.key.castShadow = false;
    }
  }

  private readonly handleLost = (event: Event): void => {
    event.preventDefault();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    // Browsers usually hand the GPU back within a moment. If not, the page falls back to pictures.
    this.lostTimer = window.setTimeout(() => this.onLost?.(), 4000);
  };

  private readonly handleRestored = (): void => {
    window.clearTimeout(this.lostTimer);
    this.invalidate();
  };

  // Placement

  private placeDevices(pose: StoryPose): void {
    for (const id of DEVICE_IDS) {
      const device = this.devices[id];
      const up = standingAt(id, this.current, this.width / this.height);
      const flat = this.layout.flat[id];
      const { group } = device;
      const k = pose.tilt;
      const scale = mix(up.scale, flat.scale, k);
      const lean = id === "laptop" ? -0.2 : id === "phone" ? -0.08 : 0;
      const floor = pose.stage * (CORE_FLOOR + STAGE_THICKNESS * MARK_DEPTH);
      const standing = device.standingHeight * up.scale + floor;
      const floating = 0.35 + this.layout.gap * 2 + pose.lift * this.layout.lift;
      // A small hop clears the floor before the device lies down.
      const hop = Math.sin(Math.PI * clamp01(k)) * 0.35;

      group.position.set(
        mix(up.x, flat.x, k),
        mix(standing, floating, k) + hop,
        mix(up.z + (id === "laptop" ? -0.45 : 0), flat.z, k),
      );
      group.rotation.set(mix(lean, -Math.PI / 2, k), mix(up.yaw, flat.yaw, k), 0, "YXZ");
      group.scale.setScalar(scale);
      device.pose(k, pose.apart, this.layout.gap / scale);
      group.updateMatrixWorld();
    }
  }

  private placeCores(pose: StoryPose): void {
    const { a, b, q } = this.scratch;
    const stageScale = mix(1, STAGE_SCALE, pose.stage);
    const stageZ = mix(0, this.width >= this.height ? 0.55 : 0.3, pose.stage);
    this.mark.position.set(0, 0.012, stageZ);
    this.mark.scale.setScalar(stageScale);

    for (const id of DEVICE_IDS) {
      const device = this.devices[id];
      const { core, group, slot } = device;
      const { travel, arc } = pose.cores[id];
      const reveal = clamp01((pose.apart - 0.06) / 0.2);
      // Once a piece is home it stays, even while its device closes again.
      core.visible = reveal > 0.01 || travel > 0;

      const lift = pose.lift * this.layout.lift;
      a.set(0, 0, (-this.layout.gap * 2 * pose.apart) / group.scale.x).applyMatrix4(group.matrixWorld);
      a.y -= lift;
      b.set(slot.x * stageScale, CORE_FLOOR, stageZ - slot.y * stageScale);

      core.position.lerpVectors(a, b, travel);
      core.position.y += arc * 1.1;
      group.getWorldQuaternion(q);
      core.quaternion.slerpQuaternions(q, FLAT, travel);
      const attached = device.coreFit * group.scale.x * Math.max(0.001, reveal);
      core.scale.setScalar(mix(attached, stageScale, travel));
      core.scale.z *= mix(1, STAGE_THICKNESS / stageScale, pose.stage);
    }
  }

  private light(pose: StoryPose): void {
    const wake = ramp(this.wakeClock, 0, 0.9);
    const { energy, pulse, link, stage, room } = pose;

    this.key.intensity = mix(9, 210, wake * room);
    this.fill.intensity = mix(0.05, 0.55, wake * room);
    this.scene.environmentIntensity = mix(0.6, 0.5, wake * room);
    this.rims.forEach((rim) => (rim.intensity = mix(80, 30, wake)));

    for (const id of DEVICE_IDS) {
      const device = this.devices[id];
      const since = this.wakeClock - WAKE_DELAY[id];
      // Two quick flickers, then on, like a real panel starting up.
      const on =
        since <= 0
          ? 0
          : since < 0.07
            ? 0.5
            : since < 0.14
              ? 0.12
              : mix(0.25, 1, ramp(since, 0.14, 0.7));
      device.setGlow(on * pose.screens * 0.92);
      device.setStandby(1 - ramp(since, 0, 0.3));

      const { travel } = pose.cores[id];
      const warmth = pose.apart * (1 - travel) * 0.34 + travel * 0.2 * (1 - energy);
      device.core.material.emissiveIntensity = warmth + energy * 0.06 * (1 - stage) + pulse * 0.5;
      device.core.material.color.lerpColors(CORE_LIT, CORE_STAGE, stage);
    }

    this.coreLight.position.set(0, mix(0.34, 1.3, link), 0.1);
    this.coreLight.intensity = (pose.apart * 1.6 + energy * 5 + pulse * 26) * (1 - stage);

    this.inlay.material.opacity = energy;
    this.halo.material.opacity = energy * mix(0.4, 0.2, stage) + pulse * 0.5;
    this.halo.scale.setScalar(6.2 + pulse * 2);
    const spread = ramp(this.current, 2.56, 2.78);
    this.ring.visible = spread > 0 && spread < 1;
    this.ring.scale.setScalar(1.2 + spread * 4.2);
    this.ring.material.opacity = (1 - spread) * 0.85;

    this.placeWires(link);
  }

  /** Light runs along the floor from the core to each device, then up through components to the screen. */
  private placeWires(link: number): void {
    const { gap, flat } = this.layout;
    const top = 0.35 + gap * 2;
    this.wireMaterial.opacity = clamp01(link * 4);
    for (const id of DEVICE_IDS) {
      const { along, up } = this.wires[id];
      const reach = Math.abs(flat[id].x);
      const total = reach + top;
      const travelled = link * total;
      const flatPart = Math.min(travelled, reach);
      const upPart = Math.max(0, travelled - reach);
      along.visible = flatPart > 0.01;
      up.visible = upPart > 0.01;
      along.scale.set(flatPart, 1, 1);
      along.position.set((Math.sign(flat[id].x) * flatPart) / 2, 0.02, 0);
      up.scale.set(1, upPart, 1);
      up.position.set(flat[id].x, upPart / 2, 0);
    }
  }

  private placeCamera(): void {
    const aspect = this.width / this.height;
    const shot = shotAt(this.current, aspect);
    const portrait = aspect < 1;

    // Text sits on the left on wide windows and on top on tall ones. The scene gets the rest.
    const roomX = !this.captions || portrait ? 1 : mix(0.98, 0.65, ramp(aspect, 1, 1.45));
    const roomY = this.captions && portrait ? 0.56 : 0.92;
    const shiftX = (1 - roomX) / 2;
    const shiftY = this.captions && portrait ? (1 - roomY) / 2 - 0.02 : 0;

    const half = Math.tan(MathUtils.degToRad(FOV / 2));
    const distance = Math.max(
      shot.height / (2 * half * roomY),
      shot.width / (2 * half * aspect * roomX),
    );
    const azimuth = shot.azimuth + this.sway.x * 0.07;
    const elevation = shot.elevation - this.sway.y * 0.035;
    const [x, y, z] = shot.target;
    this.camera.position.set(
      x + Math.sin(azimuth) * Math.cos(elevation) * distance,
      y + Math.sin(elevation) * distance,
      z + Math.cos(azimuth) * Math.cos(elevation) * distance,
    );
    this.camera.lookAt(x, y, z);
    this.camera.aspect = aspect;
    this.camera.setViewOffset(
      this.width,
      this.height,
      -shiftX * this.width,
      -shiftY * this.height,
      this.width,
      this.height,
    );
    if (this.scene.fog instanceof Fog) {
      this.scene.fog.near = distance + 3;
      this.scene.fog.far = distance + 15;
    }
  }

  private playProjects(seconds: number): boolean {
    const index = Math.floor(this.current - STEP.projects + 0.12);
    const active = Math.max(-1, Math.min(index, PROJECT_DEVICES.length - 1));
    if (active !== this.activeProject) {
      this.activeProject = active;
      for (const id of DEVICE_IDS) {
        // A device keeps showing the last project it played until the next one needs it.
        const played = PROJECT_DEVICES.map((device, i) => (device === id && i <= active ? i : -1));
        const latest = Math.max(...played);
        this.devices[id].play(latest >= 0 ? (this.reels[latest] ?? null) : null);
      }
    }
    // Every screen advances, so one that was scrolled past still finishes.
    return DEVICE_IDS.map((id) => this.devices[id].advance(seconds)).some(Boolean);
  }

  private reportLabels(pose: StoryPose): void {
    if (!this.onLabels) return;
    const shown = pose.apart > 0.82 && this.current < 2.02;
    const { gap, flat } = this.layout;
    // Right of the phone's stack on wide windows, above the kiosk's back edge on tall ones.
    const portrait = this.width < this.height;
    const id: DeviceId = portrait ? "kiosk" : "phone";
    const place = flat[id];
    const half = (DEVICES[id].width / 2) * place.scale;
    const x = portrait ? place.x - half : place.x + half + 0.16;
    const z = portrait ? (-DEVICES[id].height / 2) * place.scale : 0;
    const at = (level: number): { x: number; y: number; visible: boolean } => {
      const v = this.scratch.a.set(x, 0.35 + gap * level, z).project(this.camera);
      return {
        x: Math.max(16, (v.x * 0.5 + 0.5) * this.width),
        y: (-v.y * 0.5 + 0.5) * this.height,
        visible: shown,
      };
    };
    this.onLabels({ screen: at(2), components: at(1), core: at(0) });
  }

  // Set building

  private own<T extends BufferGeometry | Material | Texture>(item: T): T {
    this.owned.push(item);
    return item;
  }

  private glow<T extends BufferGeometry>(
    geometry: T,
    color: string,
    map: Texture | null = null,
  ): Mesh<T, MeshBasicMaterial> {
    const material = this.own(
      new MeshBasicMaterial({
        color,
        map,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    return new Mesh(this.own(geometry), material);
  }

  private buildWire(): { along: Mesh; up: Mesh } {
    const along = new Mesh(this.own(new PlaneGeometry(1, 0.03)), this.wireMaterial);
    along.rotation.x = -Math.PI / 2;
    const up = new Mesh(this.own(new PlaneGeometry(0.03, 1)), this.wireMaterial);
    this.scene.add(along, up);
    return { along, up };
  }

  private haloTexture(): CanvasTexture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, "rgba(255,255,255,1)");
      gradient.addColorStop(0.35, "rgba(255,255,255,0.34)");
      gradient.addColorStop(0.7, "rgba(255,255,255,0.07)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }
    const texture = this.own(new CanvasTexture(canvas));
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }

  /** A dark studio with three soft lights, only ever seen as reflections on the edges of the devices. */
  private buildReflections(): void {
    const studio = new Scene();
    studio.background = new Color("#050506");
    const geometry = new PlaneGeometry(1, 1);
    const lamp = (
      color: string,
      strength: number,
      position: [number, number, number],
      size: [number, number],
    ): MeshBasicMaterial => {
      const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: 2 });
      const mesh = new Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.scale.set(size[0], size[1], 1);
      mesh.lookAt(0, 0, 0);
      studio.add(mesh);
      return material;
    };
    const lamps = [
      lamp("#fff4e4", 9, [-5, 6, 4], [5, 2.4]),
      lamp("#eef1f6", 9, [6, 3, -3], [1.6, 7]),
      lamp("#eef1f6", 8, [-6, 2, -4], [1.6, 7]),
    ];
    const generator = new PMREMGenerator(this.renderer);
    this.scene.environment = generator.fromScene(studio, 0.03).texture;
    generator.dispose();
    geometry.dispose();
    lamps.forEach((material) => material.dispose());
  }

  private buildLights(): void {
    this.key.position.set(-3, 9.4, 5.2);
    this.key.target.position.set(0, 0.4, 0.2);
    this.key.castShadow = true;
    const size = this.quality === "full" ? 2048 : 1024;
    this.key.shadow.mapSize.set(size, size);
    this.key.shadow.camera.near = 3;
    this.key.shadow.camera.far = 18;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.radius = 5;
    this.scene.add(this.key, this.key.target, this.fill, this.coreLight);

    // Two lights from behind draw the outlines while everything is asleep.
    for (const x of [-6, 6]) {
      const rim = new SpotLight("#eef1f6", 0, 22, 0.42, 1, 1.4);
      rim.position.set(x, 3.2, -6.5);
      rim.target.position.set(0, 2, 0);
      this.rims.push(rim);
      this.scene.add(rim, rim.target);
    }
  }

  /** The faint dot grid from the site and the LinkedIn banner, continued across the floor. */
  private buildFloor(): void {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#1c1b1a";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#403e3b";
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    const dots = this.own(new CanvasTexture(canvas));
    dots.colorSpace = SRGBColorSpace;
    dots.wrapS = RepeatWrapping;
    dots.wrapT = RepeatWrapping;
    dots.repeat.set(130, 130);
    dots.anisotropy = this.quality === "full" ? 16 : 4;

    const floor = new Mesh(
      this.own(new CircleGeometry(30, 48)),
      this.own(new MeshStandardMaterial({ map: dots, roughness: 0.62, metalness: 0, envMapIntensity: 0.4 })),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }
}
