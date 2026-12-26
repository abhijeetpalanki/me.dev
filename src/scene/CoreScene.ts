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
  Raycaster,
  RepeatWrapping,
  RingGeometry,
  Scene,
  ShapeGeometry,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Texture,
  type WebGLRendererParameters,
} from "three";
import { Device, type Hit } from "./device";
import {
  blendShots,
  layoutFor,
  PLACE_X,
  PROJECT_DEVICES,
  shotAt,
  standingAt,
  type Layout,
  type Shot,
} from "./framing";
import { createMarkSilhouette, MARK_DEPTH } from "./mark";
import { COLORS, UPDATE_COLORS } from "./palette";
import { Game2048Program } from "./screens/game2048";
import { PagesProgram } from "./screens/pages";
import type { Direction, ScreenProgram } from "./screens/program";
import { ShirtProgram } from "./screens/shirt";
import { SumdayProgram } from "./screens/sumday";
import { Cabinet } from "./sets/Cabinet";
import { Desk } from "./sets/Desk";
import { Keyboard } from "./sets/Keyboard";
import { Menu } from "./sets/Menu";
import { DEVICE_IDS, DEVICES } from "./specs";
import { Spring } from "./spring";
import { clamp01, jobAt, LOCK, poseAt, ramp, STEP, type StoryPose } from "./timeline";
import type {
  BlockKind,
  DeviceId,
  Layer,
  LayerLabels,
  MenuItem,
  Quality,
  Room,
  SceneContent,
  SceneEvent,
  SceneImages,
} from "./types";

const FOV = 26;
const WAKE_SECONDS = 1.5;
/** When each device comes on after the first one that was touched. */
const WAKE_DELAYS = [0, 0.22, 0.4] as const;
/** The standby lights breathe for this long, then hold still so an idle page stays idle. */
const BREATH_SECONDS = 12;
/** An update leaves the core, runs along the wires and reaches the screens. */
const UPDATE_SECONDS = 0.75;
/** Pages in the Sponsor Radar recording. */
const RADAR_PAGES = 3;
/** Finger travel, in pixels, before a press becomes a drag. */
const DRAG_SLOP = 8;
const SWIPE = 26;
/** How far each one turns by hand. The laptop's base would reach the phone if it went further. */
const TURN_LIMIT: Record<DeviceId, number> = { kiosk: 1.1, laptop: 0.6, phone: 1.1 };

/** Follows the finger less and less, so nothing can be turned all the way round. */
const rubber = (value: number, limit: number): number => limit * Math.tanh(value / limit);
const CORE_FLOOR = 0.03;
/** Size of the finished mark once it becomes the stage. */
const STAGE_SCALE = 2.1;
/** It also sinks to a low plinth, so it reads as part of the floor. */
const STAGE_THICKNESS = 0.3;

/** How long the view takes to fly to a section picked from the menu. */
const FLIGHT_SECONDS = 1.25;

/** The objects past the projects. Built together once the opening is on screen. */
interface Sets {
  cabinet: Cabinet;
  keyboard: Keyboard;
  desk: Desk;
}

/** What a press landed on in one of those sets. */
type SetHit =
  | { set: "cabinet"; index: number }
  | { set: "keyboard"; name: string | null }
  | { set: "desk"; id: string | null; mark: boolean };

interface Gesture {
  hit: Hit | null;
  setHit: SetHit | null;
  x: number;
  y: number;
  moved: boolean;
  swiped: boolean;
}

type LoadedImage = CanvasImageSource & { width: number; height: number };

export interface LoadedImages {
  sponsorRadar: LoadedImage | null;
  shirty: LoadedImage | null;
}

const FLOOR_RADIUS = 30;
/** Distance between the dots on the floor. */
const FLOOR_DOT = 0.46;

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
  /** Something the visitor did, or a screen did, that the page may want to put into words. */
  onEvent?: (event: SceneEvent) => void;
  /** The GPU went away and did not come back. */
  onLost?: () => void;
  /** False centers the scene instead of leaving room for captions. */
  captions?: boolean;
  /** Words for the sections after the projects. Without them the scene ends with the last project. */
  content?: SceneContent;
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
  private readonly onEvent: (event: SceneEvent) => void;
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
  private readonly sparks: Record<DeviceId, Mesh<SphereGeometry, MeshBasicMaterial>>;
  private readonly owned: (BufferGeometry | Material | Texture)[] = [];

  private layout: Layout = layoutFor(1.6);
  private width = 1;
  private height = 1;
  private pixelRatio = 1;
  /** Comes down for good on a device that can't keep up. */
  private maxPixelRatio: number;
  private target = 0;
  private current = 0;
  /** The time the devices follow. The same as `current`, except during a flight. */
  private story = 0;
  private awake = false;
  private wakeClock = 0;
  private wakeDelay: Record<DeviceId, number> = {
    laptop: WAKE_DELAYS[0],
    phone: WAKE_DELAYS[1],
    kiosk: WAKE_DELAYS[2],
  };
  private readonly booted = new Set<DeviceId>();
  private breath = 0;

  private readonly programs: {
    radar: PagesProgram | null;
    sumday: SumdayProgram;
    game: Game2048Program;
    shirt: ShirtProgram | null;
  };
  private activeProject = -1;
  private pointer = { x: 0, y: 0 };
  private sway = { x: 0, y: 0 };
  /** Turning the whole scene by hand while the devices lie flat. */
  private readonly orbit = new Spring(0, 80, 12);
  /** The finished core dips when it is pressed. */
  private readonly bump = new Spring(0, 320, 14);
  private gesture: Gesture | null = null;
  private hovered: DeviceId | null = null;
  private focus: { kind: BlockKind | null; layer: Layer | null } = { kind: null, layer: null };
  private updates = 0;
  private update: { age: number; color: Color; hex: string; reached: Set<DeviceId> } | null = null;
  private readonly content: SceneContent | null;
  private sets: Sets | null = null;
  private menu: Menu | null = null;
  private keyboardShape: "portrait" | "landscape" = "landscape";
  private keysShown: Parameters<Keyboard["show"]> = [null, new Set(), new Set()];
  /** Set while the view flies to a section picked from the menu, instead of travelling through the story. */
  private flight: { from: number; age: number } | null = null;
  private glide: { from: number; age: number } | null = null;
  /** Pulling the finished core apart by hand. */
  private readonly tug = new Spring(0, 190, 12);
  private readonly drawerY = new Spring(0, 60, 14);
  private rooms: readonly (Room | null)[] = [];
  /** The room in use, easing toward the measured one, so new text never makes the view jump. */
  private room: Room | null = null;
  private roomMoving = false;
  private lookX = 0;
  private floor: Mesh | null = null;
  private readonly raycaster = new Raycaster();
  private readonly ndc = new Vector2();
  private frame = 0;
  private lastTime = 0;
  private running = false;
  private slowFrames = 0;
  private timedFrames = 0;
  private lostTimer = 0;

  private readonly scratch = { a: new Vector3(), b: new Vector3(), q: new Quaternion() };

  constructor({
    canvas,
    quality,
    onLabels,
    onEvent,
    onLost,
    captions = true,
    content,
    renderer,
  }: CoreSceneOptions) {
    this.canvas = canvas;
    this.content = content ?? null;
    this.captions = captions;
    this.quality = quality;
    this.maxPixelRatio = quality === "full" ? 2 : 1.6;
    this.onLabels = onLabels;
    this.onEvent = onEvent ?? (() => undefined);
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

    this.programs = {
      radar: null,
      sumday: new SumdayProgram((message) => this.onEvent({ type: "puzzle", message })),
      game: new Game2048Program((score, over) => this.onEvent({ type: "score", score, over })),
      shirt: null,
    };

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
      new MeshBasicMaterial({
        color: COLORS.amber,
        transparent: true,
        fog: false,
        toneMapped: false,
      }),
    );
    this.wires = {
      kiosk: this.buildWire(),
      laptop: this.buildWire(),
      phone: this.buildWire(),
    };
    this.sparks = {
      kiosk: this.buildSpark(),
      laptop: this.buildSpark(),
      phone: this.buildSpark(),
    };

    canvas.addEventListener("webglcontextlost", this.handleLost);
    canvas.addEventListener("webglcontextrestored", this.handleRestored);
  }

  /** Loads the two project pictures. The story works without them, so a failure only leaves a screen idle. */
  async loadImages({ sponsorRadar, shirty }: SceneImages): Promise<void> {
    const load = async (src: string): Promise<LoadedImage | null> => {
      const image = new Image();
      image.src = src;
      try {
        await image.decode();
        return image;
      } catch {
        return null;
      }
    };
    const [radar, shirt] = await Promise.all([load(sponsorRadar), load(shirty)]);
    this.setImages({ sponsorRadar: radar, shirty: shirt });
  }

  setImages({ sponsorRadar, shirty }: LoadedImages): void {
    if (sponsorRadar) {
      this.programs.radar = new PagesProgram(sponsorRadar, RADAR_PAGES, (page) =>
        this.onEvent({ type: "page", page }),
      );
    }
    if (shirty) {
      this.programs.shirt = new ShirtProgram(shirty, (index) =>
        this.onEvent({ type: "shirt", index }),
      );
    }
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
    this.room = null;
    this.menu?.resize(width, height);
    if (this.sets && this.keyboardShape !== this.shape) this.buildKeyboard();
    this.invalidate();
  }

  /** The space each step's text leaves free. Null keeps the default framing for that step. */
  setRooms(rooms: readonly (Room | null)[]): void {
    this.rooms = rooms;
    this.invalidate();
  }

  /** Builds the cabinet, the keyboard, the desk and the menu. Left until the opening is up and running. */
  buildSets(): void {
    if (this.sets || !this.content) return;
    const { jobs, contacts } = this.content;
    const density = this.density;
    const cabinet = new Cabinet(jobs, density);
    const desk = new Desk(contacts, density);
    cabinet.group.position.x = PLACE_X.experience;
    desk.group.position.x = PLACE_X.contact;
    this.scene.add(cabinet.group, desk.group);
    this.sets = { cabinet, desk, keyboard: this.newKeyboard(this.content) };
    this.menu = new Menu(this.scene.environment);
    this.menu.resize(this.width, this.height);
    this.invalidate();
  }

  placeMenu(items: readonly MenuItem[], logo: MenuItem | null): void {
    this.menu?.place(items, logo);
    this.invalidate();
  }

  setMenuActive(id: string | null): void {
    this.menu?.setActive(id);
    this.invalidate();
  }

  pointMenu(id: string | null): void {
    this.menu?.point(id);
    this.invalidate();
  }

  pressMenu(id: string): void {
    this.menu?.press(id);
    this.invalidate();
  }

  /** Goes straight to another section: the view lifts, crosses the floor and comes down in front of it. */
  flyTo(t: number): void {
    this.buildSets();
    this.target = t;
    if (this.current < STEP.experience - 0.1 && t < STEP.experience - 0.1) {
      // Both ends are inside the story, so play what lies between, fast.
      this.glide = { from: this.current, age: 0 };
    } else {
      this.flight = { from: this.current, age: 0 };
      this.current = t;
    }
    if (t > 0.12) this.wake();
    this.invalidate();
  }

  get flying(): boolean {
    return this.flight !== null;
  }

  private get shape(): "portrait" | "landscape" {
    return this.width < this.height ? "portrait" : "landscape";
  }

  /** Pixels per scene unit for printed words. */
  private get density(): number {
    return this.quality === "full" ? 220 : 170;
  }

  private newKeyboard({ skills, places }: SceneContent): Keyboard {
    this.keyboardShape = this.shape;
    const keyboard = new Keyboard(skills, places, this.shape === "portrait", this.density);
    keyboard.group.position.x = PLACE_X.skills;
    keyboard.show(...this.keysShown);
    this.scene.add(keyboard.group);
    return keyboard;
  }

  /** A turned phone gets a new board: fewer keys to a row, so the words stay readable. */
  private buildKeyboard(): void {
    if (!this.sets || !this.content) return;
    this.scene.remove(this.sets.keyboard.group);
    this.sets.keyboard.dispose();
    this.sets.keyboard = this.newKeyboard(this.content);
  }

  /** `t` in steps, see timeline.ts. `immediate` skips the smoothing. */
  scrollTo(t: number, immediate = false): void {
    this.target = t;
    if (immediate) this.current = t;
    if (t > 0.12) this.wake();
    // The first scroll that gets near them builds them, if the idle moment hasn't come yet.
    if (t > 5.4) this.buildSets();
    this.invalidate();
  }

  /** `first` is the device that was touched. It comes on first and the light spreads from there. */
  wake(immediate = false, first: DeviceId = "laptop"): void {
    if (immediate) {
      this.wakeClock = WAKE_SECONDS;
      for (const id of DEVICE_IDS) {
        this.booted.add(id);
        this.devices[id].home.finishBoot();
        this.devices[id].redraw();
      }
    }
    if (this.awake) return;
    this.awake = true;
    const order = [first, ...(["laptop", "phone", "kiosk"] as const).filter((id) => id !== first)];
    order.forEach((id, i) => {
      this.wakeDelay[id] = WAKE_DELAYS[i];
    });
    this.onEvent({ type: "awake" });
    this.invalidate();
  }

  /** -1 to 1 on both axes. A small lean, so the scene feels solid under a mouse. */
  lookAt(x: number, y: number): void {
    this.pointer = { x, y };
    this.invalidate();
  }

  // Touch. Positions are CSS pixels from the top left of the canvas.

  pointerDown(x: number, y: number): void {
    const setHit = this.pickSet(x, y);
    const hit = setHit || this.section ? null : this.pick(x, y);
    this.gesture = { hit, setHit, x, y, moved: false, swiped: false };
    if (hit) this.devices[hit.device].press.target = 1;
    if (setHit?.set === "keyboard") this.sets?.keyboard.touch(setHit.name);
    this.invalidate();
  }

  pointerMove(x: number, y: number): void {
    const { gesture } = this;
    if (!gesture) return;
    const dx = x - gesture.x;
    const dy = y - gesture.y;
    if (!gesture.moved && Math.hypot(dx, dy) < DRAG_SLOP) return;
    gesture.moved = true;
    const reach = Math.min(this.width, 900);
    const device = gesture.hit ? this.devices[gesture.hit.device] : null;
    if (device) device.press.target = 0;

    const { section, sets } = this;
    if (section && sets) {
      if (section === "contact") {
        sets.desk.turn.target = rubber((dx / reach) * 5, 1.3);
        if (gesture.setHit?.set === "desk" && gesture.setHit.mark) {
          sets.desk.hold(Math.min(0.9, (Math.hypot(dx, dy) / reach) * 2));
        }
      } else {
        const set = section === "experience" ? sets.cabinet : sets.keyboard;
        set.turn.target = rubber((dx / reach) * 3, section === "experience" ? 0.75 : 0.45);
      }
    } else if (this.swipeTarget(gesture.hit)) {
      if (gesture.swiped || Math.hypot(dx, dy) < SWIPE) return;
      gesture.swiped = true;
      const direction: Direction =
        Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
      this.swipeTarget(gesture.hit)?.swipe?.(direction);
    } else if (gesture.hit?.part === "core" && this.current >= LOCK && this.current < 2.96) {
      this.tug.target = Math.min(1, (Math.hypot(dx, dy) / reach) * 2.6);
    } else if (device && this.standing) {
      device.turn.target = rubber((dx / reach) * 4, TURN_LIMIT[device.spec.id]);
    } else {
      this.orbit.target = rubber((-dx / reach) * 1.8, 0.7);
    }
    this.invalidate();
  }

  /** Returns true when the press did something, so the page can answer with a tick of haptics. */
  pointerUp(): boolean {
    const { gesture } = this;
    this.releaseGesture();
    if (!gesture) return false;
    // Letting go of the pulled core is a moment too: the pieces click home.
    if (gesture.moved) return gesture.hit?.part === "core" && this.current >= LOCK;
    return gesture.setHit ? this.tapSet(gesture.setHit) : this.tap(gesture.hit);
  }

  /** The browser took the gesture over, usually to scroll. */
  releaseGesture(): void {
    if (this.gesture?.hit) {
      const device = this.devices[this.gesture.hit.device];
      device.press.target = 0;
      device.turn.target = 0;
    }
    this.orbit.target = 0;
    this.tug.target = 0;
    if (this.sets) {
      const { cabinet, keyboard, desk } = this.sets;
      cabinet.turn.target = 0;
      keyboard.turn.target = 0;
      desk.turn.target = 0;
      desk.hold(0);
    }
    this.gesture = null;
    this.invalidate();
  }

  /** Mouse only. Returns true over something that reacts to a press. */
  hover(x: number, y: number): boolean {
    const setHit = this.pickSet(x, y);
    this.pointAt(setHit);
    if (this.section) return setHit !== null;
    const hit = this.pick(x, y);
    const id = hit?.device ?? null;
    if (id !== this.hovered) {
      if (this.hovered) this.devices[this.hovered].hover.target = 0;
      if (id) this.devices[id].hover.target = 1;
      this.hovered = id;
      this.invalidate();
    }
    return hit !== null;
  }

  hoverEnd(): void {
    if (this.hovered) this.devices[this.hovered].hover.target = 0;
    this.hovered = null;
    this.pointAt(null);
    this.invalidate();
  }

  private pointAt(hit: SetHit | null): void {
    if (!this.sets) return;
    this.sets.cabinet.point(hit?.set === "cabinet" ? hit.index : -1);
    this.sets.keyboard.point(hit?.set === "keyboard" ? hit.name : null);
    this.sets.desk.point(hit?.set === "desk" ? hit.id : null);
    this.invalidate();
  }

  /** Lifts what a focused or hovered link on the page stands for. */
  pointJob(index: number): void {
    this.sets?.cabinet.point(index);
    this.invalidate();
  }

  pointSkill(name: string | null): void {
    this.sets?.keyboard.point(name);
    this.invalidate();
  }

  pointContact(id: string | null): void {
    this.sets?.desk.point(id);
    this.invalidate();
  }

  pressContact(id: string): void {
    this.sets?.desk.press(id);
    this.invalidate();
  }

  showSkills(held: string | null, lit: ReadonlySet<string>, places: ReadonlySet<string>): void {
    this.keysShown = [held, lit, places];
    this.sets?.keyboard.show(held, lit, places);
    this.invalidate();
  }

  // The same things, for the buttons on the page.

  focusKind(kind: BlockKind | null): void {
    this.setFocus({ kind, layer: kind ? "components" : null });
  }

  focusLayer(layer: Layer | null): void {
    this.setFocus({ kind: null, layer });
  }

  /** Changes one thing in the core. Every screen picks it up. */
  sendUpdate(): void {
    this.finishUpdate();
    const { hex } = UPDATE_COLORS[this.updates % UPDATE_COLORS.length];
    this.updates += 1;
    this.update = { age: 0, color: new Color(hex), hex, reached: new Set() };
    this.bump.kick(-9);
    this.invalidate();
  }

  goToPage(page: number): void {
    this.programs.radar?.goTo(page);
    this.invalidate();
  }

  nextPuzzle(): void {
    this.programs.sumday.next();
    this.invalidate();
  }

  showPuzzle(): void {
    this.programs.sumday.start();
    this.invalidate();
  }

  slide(direction: Direction): void {
    this.programs.game.swipe(direction);
    this.devices.kiosk.press.kick(4);
    this.invalidate();
  }

  newGame(): void {
    this.programs.game.reset();
    this.devices.kiosk.redraw();
    this.invalidate();
  }

  chooseColor(index: number): void {
    this.programs.shirt?.choose(index);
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
    if (this.sets)
      Object.values(this.sets).forEach((set: Cabinet | Keyboard | Desk) => set.dispose());
    this.menu?.dispose();
    this.owned.forEach((item) => item.dispose());
    this.scene.environment?.dispose();
    this.key.dispose();
    this.renderer.dispose();
  }

  /** Draws one frame now. The loop uses it, and so does the still-image script. */
  render(seconds: number): boolean {
    const smoothing = 1 - Math.exp(-seconds / 0.09);
    if (this.glide) {
      this.glide.age += seconds;
      this.current = mix(this.glide.from, this.target, ramp(this.glide.age / FLIGHT_SECONDS, 0, 1));
      if (this.glide.age >= FLIGHT_SECONDS) this.glide = null;
    } else {
      this.current = mix(this.current, this.target, smoothing);
    }
    if (Math.abs(this.current - this.target) < 0.0002) this.current = this.target;
    this.sway.x = mix(this.sway.x, this.pointer.x, 1 - Math.exp(-seconds / 0.35));
    this.sway.y = mix(this.sway.y, this.pointer.y, 1 - Math.exp(-seconds / 0.35));
    if (this.awake) this.wakeClock = Math.min(WAKE_SECONDS, this.wakeClock + seconds);
    else this.breath += seconds;
    const reacting = this.react(seconds);

    // During a flight away from the story, its devices wait as they were until they are out of view.
    this.story = this.flight && this.current >= STEP.experience ? this.flight.from : this.current;
    const pose = poseAt(this.story);
    this.placeDevices(pose);
    this.placeCores(pose);
    this.light(pose);
    this.placeCamera(seconds);
    const playing = this.playProjects(seconds);

    this.renderer.autoClear = true;
    this.renderer.render(this.scene, this.camera);
    if (this.menu) {
      this.renderer.autoClear = false;
      this.menu.render(this.renderer);
    }
    this.reportLabels(pose);

    return (
      playing ||
      reacting ||
      this.roomMoving ||
      (!this.awake && this.breath < BREATH_SECONDS) ||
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

  // Interaction

  /** Which of the later sections is in front of the camera. */
  private get section(): "experience" | "skills" | "contact" | null {
    if (!this.sets || this.current < STEP.experience - 0.02) return null;
    if (this.current < STEP.skills - 0.02) return "experience";
    return this.current < STEP.contact - 0.02 ? "skills" : "contact";
  }

  private aim(x: number, y: number): void {
    this.ndc.set((x / this.width) * 2 - 1, -(y / this.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
  }

  private pickSet(x: number, y: number): SetHit | null {
    const { sets, section } = this;
    if (!sets || !section) return null;
    this.aim(x, y);
    if (section === "experience") {
      const hit = sets.cabinet.pick(this.raycaster);
      return hit && { set: "cabinet", ...hit };
    }
    if (section === "skills") {
      const hit = sets.keyboard.pick(this.raycaster);
      return hit && { set: "keyboard", ...hit };
    }
    const hit = sets.desk.pick(this.raycaster);
    return hit && { set: "desk", ...hit };
  }

  private tapSet(hit: SetHit): boolean {
    if (!this.sets) return false;
    if (hit.set === "cabinet") {
      if (hit.index < 0) return false;
      this.onEvent({ type: "job", index: hit.index });
      return true;
    }
    if (hit.set === "keyboard") {
      if (hit.name === null) return false;
      this.onEvent({ type: "skill", name: hit.name });
      return true;
    }
    if (hit.id) {
      this.sets.desk.press(hit.id);
      this.onEvent({ type: "contact", id: hit.id });
      return true;
    }
    if (hit.mark) this.sets.desk.burst();
    return hit.mark;
  }

  private pick(x: number, y: number): Hit | null {
    this.aim(x, y);
    let nearest: Hit | null = null;
    for (const id of DEVICE_IDS) {
      const hit = this.devices[id].pick(this.raycaster);
      if (hit && (!nearest || hit.distance < nearest.distance)) nearest = hit;
    }
    return nearest;
  }

  private get standing(): boolean {
    return this.current < 0.7 || this.current > 3;
  }

  /** The program that wants swipes for itself, if the finger is on its screen. */
  private swipeTarget(hit: Hit | null): ScreenProgram | null {
    if (!hit || hit.part !== "display" || this.current < STEP.projects - 0.05) return null;
    const { running } = this.devices[hit.device];
    return running.swipe ? running : null;
  }

  private tap(hit: Hit | null): boolean {
    const t = this.current;
    if (t < 0.72) {
      if (!hit) return false;
      if (!this.awake) {
        this.wake(false, hit.device);
        return true;
      }
      const device = this.devices[hit.device];
      if (hit.part === "display") device.home.tap(hit.x, hit.y);
      device.turn.kick(hit.x < 0.5 ? -1.4 : 1.4);
      return true;
    }
    if (t < 2) {
      if (!hit) {
        if (!this.focus.kind && !this.focus.layer) return false;
        this.focusLayer(null);
      } else if (hit.part === "block") {
        const { kind } = hit;
        if (kind && kind !== this.focus.kind) this.focusKind(kind);
        else this.focusLayer(this.focus.layer === "components" ? null : "components");
      } else {
        const layer: Layer = hit.part === "core" ? "core" : "screen";
        this.focusLayer(this.focus.layer === layer ? null : layer);
      }
      return true;
    }
    if (t >= LOCK && t < STEP.projects - 0.08) {
      this.sendUpdate();
      return true;
    }
    if (t >= STEP.projects - 0.08 && hit) {
      const device = this.devices[hit.device];
      if (hit.part === "display") device.running.tap?.(hit.x, hit.y);
      else device.turn.kick(2);
      return true;
    }
    return false;
  }

  private setFocus(focus: { kind: BlockKind | null; layer: Layer | null }): void {
    this.focus = focus;
    for (const id of DEVICE_IDS) {
      this.devices[id].setKind(focus.kind);
      this.devices[id].setLayer(focus.layer);
    }
    this.onEvent({ type: "kind", kind: focus.kind });
    this.onEvent({ type: "layer", layer: focus.layer });
    this.invalidate();
  }

  /** Moves everything that answers to a visitor rather than to the scroll. */
  private react(seconds: number): boolean {
    let moving = this.orbit.step(seconds);
    moving = this.bump.step(seconds) || moving;
    moving = this.tug.step(seconds) || moving;
    if (this.flight) {
      moving = true;
      this.flight.age += seconds;
      if (this.flight.age >= FLIGHT_SECONDS) this.flight = null;
    }
    if (this.sets) {
      const { cabinet, keyboard, desk } = this.sets;
      const job = this.content ? jobAt(this.current, this.content.jobs.length) : -1;
      // Let the view arrive before the drawer opens.
      cabinet.select(this.flight && this.flight.age < FLIGHT_SECONDS * 0.7 ? -1 : job);
      cabinet.group.visible = this.near(STEP.experience);
      keyboard.group.visible = this.near(STEP.skills);
      desk.group.visible = this.near(STEP.contact);
      if (cabinet.group.visible) moving = cabinet.advance(seconds) || moving;
      if (keyboard.group.visible) moving = keyboard.advance(seconds) || moving;
      if (desk.group.visible) moving = desk.advance(seconds) || moving;
    }
    moving = this.drawerY.step(seconds) || moving;
    if (this.menu) moving = this.menu.advance(seconds) || moving;

    if (this.awake) {
      for (const id of DEVICE_IDS) {
        if (this.booted.has(id) || this.wakeClock < this.wakeDelay[id] + 0.12) continue;
        this.booted.add(id);
        this.devices[id].home.bootUp();
        // A small turn as it comes on, which also says that it can be turned.
        this.devices[id].turn.kick(id === "kiosk" ? 1.3 : -1.3);
      }
    }

    const inside = this.current > 0.72 && this.current < 2;
    if (!inside && (this.focus.kind || this.focus.layer)) {
      this.setFocus({ kind: null, layer: null });
      moving = true;
    }

    if (this.update) {
      this.update.age += seconds;
      moving = true;
      if (this.update.age > UPDATE_SECONDS + 0.25) this.finishUpdate();
    }
    return moving;
  }

  /** Whether a section can be in view: the current one, its neighbour while scrolling, or any along a flight. */
  private near(step: number): boolean {
    const [from, to] = [this.flight?.from ?? this.current, this.current].sort((a, b) => a - b);
    return to > step - 0.2 && from < step + 1.2;
  }

  private deliver(id: DeviceId): void {
    if (!this.update || this.update.reached.has(id)) return;
    this.update.reached.add(id);
    this.devices[id].setAccent(this.update.hex);
    if (this.update.reached.size === DEVICE_IDS.length) {
      this.onEvent({ type: "updated", color: this.update.hex });
    }
  }

  private finishUpdate(): void {
    if (!this.update) return;
    DEVICE_IDS.forEach((id) => this.deliver(id));
    this.update = null;
  }

  // Placement

  private placeDevices(pose: StoryPose): void {
    for (const id of DEVICE_IDS) {
      const device = this.devices[id];
      const shown = this.story < STEP.experience + 0.1;
      device.group.visible = shown;
      if (!shown) {
        device.core.visible = false;
        continue;
      }
      const up = standingAt(id, this.story, this.width / this.height);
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

      const upright = 1 - k;
      group.position.set(
        mix(up.x, flat.x, k),
        mix(standing, floating, k) + hop + device.hover.value * 0.05,
        mix(up.z + (id === "laptop" ? -0.45 : 0), flat.z, k),
      );
      group.rotation.set(
        mix(lean, -Math.PI / 2, k),
        mix(up.yaw, flat.yaw, k) + device.turn.value * upright,
        0,
        "YXZ",
      );
      group.scale.setScalar(scale * (1 - device.press.value * 0.03));
      device.pose(k, pose.apart, this.layout.gap / scale);
      group.updateMatrixWorld();
    }
  }

  private placeCores(pose: StoryPose): void {
    const { a, b, q } = this.scratch;
    const stageScale = mix(1, STAGE_SCALE, pose.stage);
    const stageZ = mix(0, this.width >= this.height ? 0.55 : 0.3, pose.stage);
    this.mark.position.set(0, 0.012, stageZ);
    this.mark.visible = this.story < STEP.experience + 0.1;
    this.mark.scale.setScalar(stageScale);

    for (const id of DEVICE_IDS) {
      const device = this.devices[id];
      const { core, group, slot } = device;
      if (!group.visible) continue;
      const { travel, arc } = pose.cores[id];
      const reveal = clamp01((pose.apart - 0.06) / 0.2);
      // Once a piece is home it stays, even while its device closes again.
      core.visible = reveal > 0.01 || travel > 0;

      const lift = pose.lift * this.layout.lift;
      const depth = this.layout.gap * pose.apart * (-2 + device.coreLift * 0.16);
      a.set(0, 0, depth / group.scale.x).applyMatrix4(group.matrixWorld);
      a.y -= lift;
      b.set(slot.x * stageScale, CORE_FLOOR, stageZ - slot.y * stageScale);

      core.position.lerpVectors(a, b, travel);
      // Pulled by hand, each piece leaves along the line from the middle of the logo.
      const away = Math.max(-0.1, this.tug.value) * travel * (1 - pose.stage) * 0.62;
      core.position.x += slot.x * away;
      core.position.z -= slot.y * away;
      core.position.y += Math.max(0, away) * 0.5;
      core.position.y +=
        arc * 1.1 + Math.max(-0.02, this.bump.value * 0.12) * travel * (1 - pose.stage);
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
    // Slow in and out while it waits, ending on full.
    const breath =
      this.breath < BREATH_SECONDS ? 0.6 + 0.4 * Math.cos((this.breath / 3) * Math.PI * 2) : 1;
    this.rims.forEach((rim) => (rim.intensity = mix(80, 30, wake)));

    for (const id of DEVICE_IDS) {
      const device = this.devices[id];
      const since = this.wakeClock - this.wakeDelay[id];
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
      device.setStandby((1 - ramp(since, 0, 0.3)) * breath);

      const { travel } = pose.cores[id];
      const warmth = pose.apart * (1 - travel) * 0.34 + travel * 0.2 * (1 - energy);
      device.core.material.emissiveIntensity = warmth + energy * 0.06 * (1 - stage) + pulse * 0.5;
      device.core.material.emissiveIntensity += device.coreLift * 0.3 * (1 - travel);
      const dim = mix(device.coreLight, 1, travel);
      device.core.material.emissiveIntensity *= dim;
      device.core.material.color.lerpColors(CORE_LIT, CORE_STAGE, stage).multiplyScalar(dim);
    }

    this.coreLight.position.set(0, mix(0.34, 1.3, link), 0.1);
    this.coreLight.intensity = (pose.apart * 1.6 + energy * 5 + pulse * 26) * (1 - stage);

    this.inlay.material.opacity = energy;
    this.halo.material.opacity = energy * mix(0.4, 0.2, stage) + pulse * 0.5;
    this.halo.scale.setScalar(6.2 + pulse * 2);
    const spread = ramp(this.story, 2.56, 2.78);
    this.ring.visible = spread > 0 && spread < 1;
    this.ring.scale.setScalar(1.2 + spread * 4.2);
    this.ring.material.opacity = (1 - spread) * 0.85;

    // An update runs through in its own color.
    const sent = this.update ? 1 - ramp(this.update.age, 0.1, UPDATE_SECONDS) : 0;
    this.inlay.material.color.set(COLORS.amber);
    if (this.update) this.inlay.material.color.lerp(this.update.color, sent);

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

      const spark = this.sparks[id];
      spark.visible = this.update !== null && !this.update.reached.has(id);
      if (!this.update || !spark.visible) continue;
      const run = ramp(this.update.age, 0, UPDATE_SECONDS) * total;
      spark.material.color.copy(this.update.color);
      spark.position.set(
        Math.sign(flat[id].x) * Math.min(run, reach),
        Math.max(0.05, run - reach),
        0,
      );
      if (run >= total * 0.995) this.deliver(id);
    }
  }

  private placeCamera(seconds: number): void {
    const aspect = this.width / this.height;
    const shot = this.shot(aspect);
    const room = this.easeRoom(seconds);

    // Pick the distance at which the shot fills the free part of the window, then slide the picture there.
    const half = Math.tan(MathUtils.degToRad(FOV / 2));
    const roomX = (room.right - room.left) / this.width;
    const roomY = (room.bottom - room.top) / this.height;
    const distance = Math.max(
      shot.height / (2 * half * roomY),
      shot.width / (2 * half * aspect * roomX),
    );
    const shiftX = (room.left + room.right) / 2 - this.width / 2;
    const shiftY = (room.top + room.bottom) / 2 - this.height / 2;

    const azimuth = shot.azimuth + this.sway.x * 0.07 + this.orbit.value;
    const elevation = shot.elevation - this.sway.y * 0.035;
    const [x, y, z] = shot.target;
    this.camera.position.set(
      x + Math.sin(azimuth) * Math.cos(elevation) * distance,
      y + Math.sin(elevation) * distance,
      z + Math.cos(azimuth) * Math.cos(elevation) * distance,
    );
    this.camera.lookAt(x, y, z);
    this.camera.aspect = aspect;
    this.camera.setViewOffset(this.width, this.height, -shiftX, -shiftY, this.width, this.height);
    this.camera.updateMatrixWorld();
    if (this.scene.fog instanceof Fog) {
      this.scene.fog.near = distance + 3;
      this.scene.fog.far = distance + 15;
    }

    // The studio travels with the view, so every section gets the same light.
    if (x !== this.lookX) {
      const step = x - this.lookX;
      this.lookX = x;
      for (const light of [this.key, ...this.rims]) {
        light.position.x += step;
        light.target.position.x += step;
      }
      // The later sections have words printed on their fronts, so there the light comes more from the front.
      const front = ramp(x, 0, PLACE_X.experience);
      this.key.position.y = mix(9.4, 7.2, front);
      this.key.position.z = mix(5.2, 8.6, front);
      // In whole dots, so the pattern on the floor stays put.
      if (this.floor) this.floor.position.x = Math.round(x / FLOOR_DOT) * FLOOR_DOT;
    }
  }

  private shot(aspect: number): Shot {
    const to = this.follow(shotAt(this.current, aspect));
    if (!this.flight) return to;
    const k = ramp(this.flight.age / FLIGHT_SECONDS, 0, 1);
    const shot = blendShots(shotAt(this.flight.from, aspect), to, k);
    // Up and over: the further the way, the higher the view climbs.
    const climb = Math.sin(Math.PI * k) * Math.min(1, Math.abs(this.target - this.flight.from) / 4);
    return {
      ...shot,
      elevation: shot.elevation + climb * 0.22,
      width: shot.width * (1 + climb * 0.55),
      height: shot.height * (1 + climb * 0.55),
    };
  }

  /** In the experience step the view leans toward whichever drawer is open. */
  private follow(shot: Shot): Shot {
    if (!this.sets || !this.near(STEP.experience)) return shot;
    const { cabinet } = this.sets;
    this.drawerY.target = cabinet.openHeight - cabinet.height / 2;
    const inside =
      ramp(this.current, STEP.experience - 0.12, STEP.experience + 0.12) -
      ramp(this.current, STEP.skills - 0.12, STEP.skills + 0.12);
    const [x, y, z] = shot.target;
    return { ...shot, target: [x, y + this.drawerY.value * 0.14 * inside, z] };
  }

  /** Where the text isn't, at this point of the scroll. */
  private easeRoom(seconds: number): Room {
    const wanted = this.roomAt(this.current);
    const from = this.room;
    if (!from || seconds === 0) {
      this.room = wanted;
      this.roomMoving = false;
      return wanted;
    }
    const k = 1 - Math.exp(-seconds / 0.12);
    this.roomMoving = false;
    const next = { ...wanted };
    for (const side of ["left", "top", "right", "bottom"] as const) {
      if (Math.abs(wanted[side] - from[side]) < 0.4) continue;
      next[side] = mix(from[side], wanted[side], k);
      this.roomMoving = true;
    }
    this.room = next;
    return next;
  }

  private roomAt(t: number): Room {
    const step = Math.floor(t);
    const into = t - step;
    if (into < 0.12 && step > 0) return this.blendRooms(step - 1, step, ramp(into, -0.12, 0.12));
    if (into > 0.88) return this.blendRooms(step, step + 1, ramp(into, 0.88, 1.12));
    return this.roomOf(step);
  }

  private blendRooms(a: number, b: number, k: number): Room {
    const from = this.roomOf(a);
    const to = this.roomOf(b);
    return {
      left: mix(from.left, to.left, k),
      top: mix(from.top, to.top, k),
      right: mix(from.right, to.right, k),
      bottom: mix(from.bottom, to.bottom, k),
    };
  }

  private roomOf(step: number): Room {
    const { width, height } = this;
    if (!this.captions) {
      return { left: 0, top: height * 0.04, right: width, bottom: height * 0.96 };
    }
    // Used by the opening picture, and until the text has been measured: words on the left of a wide
    // window and at the top of a tall one.
    const aspect = width / height;
    const usual: Room =
      aspect < 1
        ? { left: 0, top: height * 0.42, right: width, bottom: height * 0.88 }
        : {
            left: width * (1 - mix(0.98, 0.65, ramp(aspect, 1, 1.45))),
            top: height * 0.04,
            right: width,
            bottom: height * 0.96,
          };
    const measured = this.rooms[Math.min(step, this.rooms.length - 1)];
    if (!measured) return usual;
    if (step > 0) return measured;
    return {
      left: Math.max(usual.left, measured.left),
      top: Math.max(usual.top, measured.top),
      right: usual.right,
      bottom: Math.min(usual.bottom, measured.bottom),
    };
  }

  private playProjects(seconds: number): boolean {
    const index = Math.floor(this.story - STEP.projects + 0.12);
    const active = Math.max(-1, Math.min(index, PROJECT_DEVICES.length - 1));
    if (active !== this.activeProject) {
      this.activeProject = active;
      const { radar, sumday, game, shirt } = this.programs;
      const programs: readonly (ScreenProgram | null)[] = [radar, sumday, game, shirt];
      for (const id of DEVICE_IDS) {
        // A device keeps showing the last project it ran until the next one needs it.
        const ran = PROJECT_DEVICES.map((device, i) => (device === id && i <= active ? i : -1));
        const latest = Math.max(...ran);
        this.devices[id].run((latest >= 0 ? programs[latest] : null) ?? this.devices[id].home);
      }
    }
    if (this.story > STEP.experience + 0.1) return false;
    // Every screen advances, so one that was scrolled past still finishes.
    return DEVICE_IDS.map((id) => this.devices[id].advance(seconds)).some(Boolean);
  }

  private reportLabels(pose: StoryPose): void {
    if (!this.onLabels) return;
    const shown = pose.apart > 0.82 && this.story < 2.02 && !this.flight;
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

  private buildSpark(): Mesh<SphereGeometry, MeshBasicMaterial> {
    const mesh = new Mesh(
      this.own(new SphereGeometry(0.075, 16, 12)),
      this.own(new MeshBasicMaterial({ fog: false, toneMapped: false })),
    );
    mesh.visible = false;
    this.scene.add(mesh);
    return mesh;
  }

  private haloTexture(): CanvasTexture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(
        size / 2,
        size / 2,
        0,
        size / 2,
        size / 2,
        size / 2,
      );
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
      const material = new MeshBasicMaterial({
        color: new Color(color).multiplyScalar(strength),
        side: 2,
      });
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
    dots.repeat.setScalar((FLOOR_RADIUS * 2) / FLOOR_DOT);
    // A dot sits on the middle of the floor, which is what the floor moves by.
    dots.offset.setScalar(0.5 - ((FLOOR_RADIUS / FLOOR_DOT) % 1));
    dots.anisotropy = this.quality === "full" ? 16 : 4;

    const floor = new Mesh(
      this.own(new CircleGeometry(FLOOR_RADIUS, 48)),
      this.own(
        new MeshStandardMaterial({
          map: dots,
          roughness: 0.62,
          metalness: 0,
          envMapIntensity: 0.4,
        }),
      ),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.floor = floor;
  }
}
