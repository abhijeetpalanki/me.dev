import {
  Color,
  Group,
  Mesh,
  CircleGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type BufferGeometry,
  type Intersection,
  type Material,
  type Raycaster,
} from "three";
import { createMarkPiece } from "./mark";
import { COLORS } from "./palette";
import { panel, slab } from "./shapes";
import { DeviceScreen } from "./screens/DeviceScreen";
import { InterfaceProgram } from "./screens/interface";
import type { ScreenProgram } from "./screens/program";
import { Spring } from "./spring";
import { clamp01 } from "./timeline";
import type { BlockKind, DeviceId, DeviceSpec, Layer, UiBlock } from "./types";

const SHELL_COLOR: Record<DeviceId, string> = {
  kiosk: COLORS.porcelain,
  laptop: COLORS.aluminium,
  phone: COLORS.graphite,
};

/** How much a core piece is scaled so that it fills its device before the merge. */
const CORE_FIT: Record<DeviceId, number> = { kiosk: 1.16, laptop: 0.72, phone: 1.95 };

const BLOCK_DEPTH: Record<UiBlock["kind"], number> = {
  bar: 0.05,
  media: 0.09,
  card: 0.13,
  panel: 0.1,
  button: 0.17,
};

const BLOCK_COLOR: Record<BlockKind, string> = {
  bar: "#5b5d62",
  media: "#9a9790",
  card: "#f1eee7",
  panel: "#d4d1c9",
  button: "#2c2d31",
};
const BLOCK_KINDS = Object.keys(BLOCK_COLOR) as BlockKind[];

/** Everything outside the layer someone picked drops to this much of its brightness. */
const DIMMED = 0.22;

const LAPTOP_BASE_DEPTH = 0.1;
const LAPTOP_BASE_LENGTH = 1.92;
const KIOSK_STAND_HEIGHT = 0.86;

/** What a finger or a mouse landed on. */
export interface Hit {
  device: DeviceId;
  part: "display" | "block" | "core" | "body";
  /** Position on the display, 0 to 1, y down. */
  x: number;
  y: number;
  kind: BlockKind | null;
  distance: number;
}

/**
 * One device in three layers. The group sits at the middle of the panel with the screen facing +z:
 *
 *   screen      shell, display and stand, at z = 0
 *   components  the interface rebuilt as solid blocks, pushed back along -z as the device opens
 *   core        one piece of the mark, pushed back twice as far, and free to leave
 */
export class Device {
  readonly spec: DeviceSpec;
  readonly group = new Group();
  readonly components = new Group();
  readonly core: Mesh<BufferGeometry, MeshStandardMaterial>;
  readonly slot: { x: number; y: number };
  readonly coreFit: number;
  /** Distance from the floor to the middle of the panel when the device stands up. */
  readonly standingHeight: number;

  /** The device's own interface. It is what the screen shows until a project takes over. */
  readonly home: InterfaceProgram;
  /** Turning it by hand, in radians. */
  readonly turn = new Spring(0, 90, 11);
  /** The dip when it is pressed. */
  readonly press = new Spring(0, 420, 20);
  /** The small lift under a mouse. */
  readonly hover = new Spring(0, 160, 20);

  private readonly display: DeviceScreen;
  private displayMesh: Mesh | null = null;
  private readonly displayMaterial: MeshBasicMaterial;
  private readonly standby: Mesh<CircleGeometry, MeshBasicMaterial>;
  private readonly blockMeshes: { mesh: Mesh; rest: number; order: number; kind: BlockKind }[] = [];
  private readonly blockMaterials = {} as Record<BlockKind, MeshStandardMaterial>;
  private readonly kindLift = {} as Record<BlockKind, Spring>;
  private readonly dimmable: Record<"screen" | "components", MeshStandardMaterial[]> = {
    screen: [],
    components: [],
  };
  private readonly baseColors = new Map<MeshStandardMaterial, Color>();
  private readonly layerLift: Record<Layer, Spring> = {
    screen: new Spring(0, 150, 17),
    components: new Spring(0, 150, 17),
    core: new Spring(0, 150, 17),
  };
  private readonly layerLight: Record<Layer, Spring> = {
    screen: new Spring(1, 120, 22),
    components: new Spring(1, 120, 22),
    core: new Spring(1, 120, 22),
  };
  private readonly accent = { color: new Color(BLOCK_COLOR.button), k: 1, from: new Color() };
  private readonly support = new Group();
  private readonly disposables: (BufferGeometry | Material)[] = [];

  constructor(spec: DeviceSpec, textureSize: number) {
    this.spec = spec;
    this.coreFit = CORE_FIT[spec.id];
    this.home = new InterfaceProgram(spec);
    this.display = new DeviceScreen(spec, textureSize, this.home);
    // Unlit, so the projects keep their exact colors. setGlow turns it down to black for sleep.
    this.displayMaterial = this.keep(
      new MeshBasicMaterial({ map: this.display.texture, color: "#000000", toneMapped: false }),
    );

    this.buildScreen();
    this.buildComponents();
    this.standby = this.buildStandby();

    const piece = createMarkPiece(spec.id);
    this.slot = piece.slot;
    this.keep(piece.geometry);
    this.core = new Mesh(
      piece.geometry,
      this.keep(
        new MeshStandardMaterial({
          color: "#f6f3ec",
          roughness: 0.42,
          metalness: 0,
          emissive: new Color(COLORS.amber),
          emissiveIntensity: 0,
        }),
      ),
    );
    this.core.castShadow = true;
    this.core.receiveShadow = true;

    this.standingHeight =
      spec.id === "kiosk"
        ? KIOSK_STAND_HEIGHT + spec.height / 2
        : spec.id === "laptop"
          ? LAPTOP_BASE_DEPTH + spec.height / 2
          : spec.height / 2 + 0.02;
  }

  run(program: ScreenProgram): void {
    this.display.run(program);
  }

  get running(): ScreenProgram {
    return this.display.running;
  }

  redraw(): void {
    this.display.refresh();
  }

  /** Moves everything that isn't tied to the scroll. Returns true while something is still moving. */
  advance(seconds: number): boolean {
    let moving = this.display.advance(seconds);
    const springs = [
      this.turn,
      this.press,
      this.hover,
      ...Object.values(this.kindLift),
      ...Object.values(this.layerLift),
      ...Object.values(this.layerLight),
    ];
    for (const spring of springs) moving = spring.step(seconds) || moving;

    if (this.accent.k < 1) {
      this.accent.k = Math.min(1, this.accent.k + seconds / 0.45);
      moving = true;
    }
    this.paint();
    return moving;
  }

  /** Singles out one kind of block, or none. */
  setKind(kind: BlockKind | null): void {
    for (const name of BLOCK_KINDS) this.kindLift[name].target = name === kind ? 1 : 0;
    this.home.setFocus(kind);
    this.display.refresh();
  }

  /** Singles out one layer: it moves out of the stack a little and the other two go dark. */
  setLayer(layer: Layer | null): void {
    for (const name of ["screen", "components", "core"] as const) {
      this.layerLift[name].target = name === layer ? 1 : 0;
      this.layerLight[name].target = layer === null || name === layer ? 1 : DIMMED;
    }
  }

  /** Brightness of the core piece, which the scene draws itself. */
  get coreLight(): number {
    return this.layerLight.core.value;
  }

  get coreLift(): number {
    return this.layerLift.core.value;
  }

  /** An update from the core arrived: the button changes on the screen and in the components layer. */
  setAccent(hex: string): void {
    this.accent.from.copy(this.baseColor(this.blockMaterials.button));
    this.accent.color.set(hex);
    this.accent.k = 0;
    this.home.setAccent(hex);
    this.press.kick(-5);
  }

  pick(raycaster: Raycaster): Hit | null {
    if (!this.group.visible) return null;
    const targets: Mesh[] = [];
    this.group.traverseVisible((object) => {
      if (object instanceof Mesh) targets.push(object);
    });
    if (this.core.visible) targets.push(this.core);
    const [first] = raycaster.intersectObjects<Mesh>(targets, false);
    if (!first) return null;
    return this.describe(first);
  }

  private describe(first: Intersection<Mesh>): Hit {
    // The display is a hair in front of the glass, so either of them counts as touching the screen.
    const onDisplay = first.object === this.displayMesh && first.uv !== undefined;
    const block = this.blockMeshes.find(({ mesh }) => mesh === first.object);
    return {
      device: this.spec.id,
      part: onDisplay
        ? "display"
        : first.object.parent === this.components
          ? "block"
          : first.object === this.core
            ? "core"
            : "body",
      x: onDisplay && first.uv ? first.uv.x : 0.5,
      y: onDisplay && first.uv ? 1 - first.uv.y : 0.5,
      kind: block?.kind ?? null,
      distance: first.distance,
    };
  }

  private baseColor(material: MeshStandardMaterial): Color {
    const known = this.baseColors.get(material);
    if (known) return known;
    const color = material.color.clone();
    this.baseColors.set(material, color);
    return color;
  }

  private paint(): void {
    const button = this.baseColor(this.blockMaterials.button);
    if (this.accent.k < 1 || !button.equals(this.accent.color)) {
      button.lerpColors(this.accent.from, this.accent.color, this.accent.k);
    }
    for (const layer of ["screen", "components"] as const) {
      const light = this.layerLight[layer].value;
      for (const material of this.dimmable[layer]) {
        material.color.copy(this.baseColor(material)).multiplyScalar(light);
      }
    }
    for (const kind of BLOCK_KINDS) {
      this.blockMaterials[kind].emissiveIntensity = Math.max(0, this.kindLift[kind].value) * 0.75;
    }
  }

  setGlow(intensity: number): void {
    this.displayMaterial.color.setScalar(intensity * this.layerLight.screen.value);
  }

  /** The small amber light that says something is alive in there, before anyone wakes it. */
  setStandby(level: number): void {
    this.standby.visible = level > 0.01;
    this.standby.material.opacity = level;
  }

  /**
   * @param tilt 0 standing, 1 lying flat
   * @param apart 0 closed, 1 fully separated
   * @param gap distance between layers when separated
   */
  pose(tilt: number, apart: number, gap: number): void {
    this.components.visible = apart > 0.002;
    const step = gap * 0.16 * apart;
    this.components.position.z =
      -gap * apart + (this.layerLift.components.value - this.layerLift.screen.value) * step;
    // Until the tray has cleared the shell the blocks stay folded flat, so nothing pokes through the glass.
    const unfold = Math.max(0.02, clamp01((apart - 0.05) / 0.14));
    for (const { mesh, rest, order, kind } of this.blockMeshes) {
      // Blocks leave the tray one after another once there is room for them.
      const rise = clamp01((apart - 0.3 - order * 0.035) / 0.38);
      mesh.scale.z = unfold;
      mesh.position.z =
        rest * unfold +
        0.24 * rise * rise * (3 - 2 * rise) +
        this.kindLift[kind].value * 0.2 * rise;
    }

    if (this.spec.id === "laptop") {
      // The keyboard folds all the way round to the back, the way a 2-in-1 does.
      this.support.rotation.x = Math.PI * 1.5 * tilt;
      this.support.position.z = -this.spec.depth / 2 - LAPTOP_BASE_DEPTH * tilt;
    } else if (this.spec.id === "kiosk") {
      // The stand retracts into the panel as soon as the kiosk leaves the floor.
      const out = Math.max(0.001, 1 - tilt * 2.6);
      this.support.scale.set(Math.sqrt(out), out, out);
      this.support.visible = out > 0.01;
    }
  }

  dispose(): void {
    this.display.dispose();
    this.disposables.forEach((item) => item.dispose());
  }

  private keep<T extends BufferGeometry | Material>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private add(parent: Group, geometry: BufferGeometry, material: Material, shadow = true): Mesh {
    const mesh = new Mesh(this.keep(geometry), material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }

  private buildScreen(): void {
    const { width, height, depth, bezel, radius, id } = this.spec;
    const shell = this.keep(
      new MeshStandardMaterial({
        color: SHELL_COLOR[id],
        roughness: id === "kiosk" ? 0.55 : 0.36,
        metalness: id === "kiosk" ? 0.05 : 0.75,
      }),
    );
    const glass = this.keep(
      new MeshStandardMaterial({ color: "#08080a", roughness: 0.18, metalness: 0.1 }),
    );

    this.dimmable.screen.push(shell);

    this.add(this.group, slab(width, height, depth, radius), shell);
    const face = this.add(
      this.group,
      panel(width - 0.03, height - 0.03, radius - 0.015),
      glass,
      false,
    );
    face.position.z = depth / 2 + 0.001;
    const display = this.add(
      this.group,
      panel(width - bezel * 2, height - bezel * 2, Math.max(0.02, radius - bezel)),
      this.displayMaterial,
      false,
    );
    display.position.z = depth / 2 + 0.003;
    this.displayMesh = display;

    if (id === "laptop") this.buildKeyboard(shell);
    if (id === "kiosk") this.buildStand(shell, glass);
    this.group.add(this.support);
  }

  private buildStandby(): Mesh<CircleGeometry, MeshBasicMaterial> {
    const { height, depth, bezel } = this.spec;
    const mesh = new Mesh(
      this.keep(new CircleGeometry(0.018, 20)),
      this.keep(
        new MeshBasicMaterial({ color: COLORS.amber, transparent: true, toneMapped: false }),
      ),
    );
    mesh.position.set(0, -height / 2 + bezel * 1.6, depth / 2 + 0.005);
    this.group.add(mesh);
    return mesh;
  }

  private buildKeyboard(shell: Material): void {
    const { width, height, depth } = this.spec;
    const dark = this.keep(new MeshStandardMaterial({ color: "#17181a", roughness: 0.7 }));
    // The hinge runs along the bottom edge, just behind the panel.
    this.support.position.set(0, -height / 2, -depth / 2);

    const base = this.add(
      this.support,
      slab(width, LAPTOP_BASE_LENGTH, LAPTOP_BASE_DEPTH, 0.09),
      shell,
    );
    base.rotation.x = -Math.PI / 2;
    base.position.set(0, -LAPTOP_BASE_DEPTH / 2, LAPTOP_BASE_LENGTH / 2);

    const columns = 13;
    const rows = 5;
    const pitch = (width * 0.86) / columns;
    const keys = this.add(
      this.support,
      panel(width * 0.88, pitch * rows + 0.05, 0.03),
      dark,
      false,
    );
    keys.rotation.x = -Math.PI / 2;
    keys.position.set(0, 0.002, 0.2 + (pitch * rows) / 2);

    const pad = this.add(this.support, panel(width * 0.36, 0.52, 0.04), dark, false);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.002, LAPTOP_BASE_LENGTH - 0.36);
  }

  private buildStand(shell: Material, glass: Material): void {
    const { width, height } = this.spec;
    this.support.position.y = -height / 2;
    const post = this.add(this.support, slab(0.44, KIOSK_STAND_HEIGHT, 0.14, 0.03), shell);
    post.position.y = -KIOSK_STAND_HEIGHT / 2;
    const foot = this.add(this.support, slab(1.15, 0.8, 0.06, 0.12), shell);
    foot.rotation.x = -Math.PI / 2;
    foot.position.y = -KIOSK_STAND_HEIGHT + 0.03;
    const reader = this.add(this.support, slab(0.3, 0.2, 0.16, 0.03), glass);
    reader.position.set(width * 0.24, -0.06, 0.1);
    reader.rotation.x = -0.5;
  }

  private buildComponents(): void {
    const { width, height, bezel, ui, radius } = this.spec;
    const w = width - bezel * 2;
    const h = height - bezel * 2;

    const tray = this.keep(
      new MeshStandardMaterial({ color: COLORS.tray, roughness: 0.6, metalness: 0.4 }),
    );
    this.dimmable.components.push(tray);
    for (const kind of BLOCK_KINDS) {
      const material = this.keep(
        new MeshStandardMaterial({
          color: BLOCK_COLOR[kind],
          roughness: kind === "button" ? 0.35 : 0.7,
          emissive: new Color(COLORS.ember),
          emissiveIntensity: 0,
        }),
      );
      this.blockMaterials[kind] = material;
      this.kindLift[kind] = new Spring(0, 210, 17);
      this.dimmable.components.push(material);
    }

    this.add(this.components, slab(width - 0.04, height - 0.04, 0.05, radius), tray);
    ui.forEach((block, order) => {
      const depth = BLOCK_DEPTH[block.kind];
      const inset = block.kind === "bar" ? 0.02 : 0;
      const mesh = this.add(
        this.components,
        slab(block.w * w - inset, block.h * h, depth, 0.035),
        this.blockMaterials[block.kind],
      );
      const rest = 0.025 + depth / 2;
      mesh.position.set((block.x + block.w / 2 - 0.5) * w, (0.5 - block.y - block.h / 2) * h, rest);
      this.blockMeshes.push({ mesh, rest, order, kind: block.kind });
    });
    this.group.add(this.components);
  }
}
