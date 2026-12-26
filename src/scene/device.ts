import {
  Color,
  Group,
  Mesh,
  CircleGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type BufferGeometry,
  type Material,
} from "three";
import { createMarkPiece } from "./mark";
import { COLORS } from "./palette";
import { panel, slab } from "./shapes";
import { DeviceScreen, type Reel } from "./screen";
import { clamp01 } from "./timeline";
import type { DeviceId, DeviceSpec, UiBlock } from "./types";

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

const LAPTOP_BASE_DEPTH = 0.1;
const LAPTOP_BASE_LENGTH = 1.92;
const KIOSK_STAND_HEIGHT = 0.86;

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

  private readonly display: DeviceScreen;
  private readonly displayMaterial: MeshStandardMaterial;
  private readonly standby: Mesh<CircleGeometry, MeshBasicMaterial>;
  private readonly blockMeshes: { mesh: Mesh; rest: number; order: number }[] = [];
  private readonly support = new Group();
  private readonly disposables: (BufferGeometry | Material)[] = [];

  constructor(spec: DeviceSpec, textureSize: number) {
    this.spec = spec;
    this.coreFit = CORE_FIT[spec.id];
    this.display = new DeviceScreen(spec, textureSize);
    this.displayMaterial = this.keep(
      new MeshStandardMaterial({
        color: "#000000",
        roughness: 0.35,
        metalness: 0,
        emissive: new Color("#ffffff"),
        emissiveMap: this.display.texture,
        emissiveIntensity: 0,
        envMapIntensity: 0.12,
        toneMapped: false,
      }),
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

  play(reel: Reel | null): void {
    this.display.play(reel);
  }

  /** Returns true while the screen still has frames to show. */
  advance(seconds: number): boolean {
    return this.display.advance(seconds);
  }

  setGlow(intensity: number): void {
    this.displayMaterial.emissiveIntensity = intensity;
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
    this.components.position.z = -gap * apart;
    // Until the tray has cleared the shell the blocks stay folded flat, so nothing pokes through the glass.
    const unfold = Math.max(0.02, clamp01((apart - 0.05) / 0.14));
    for (const { mesh, rest, order } of this.blockMeshes) {
      // Blocks leave the tray one after another once there is room for them.
      const rise = clamp01((apart - 0.3 - order * 0.035) / 0.38);
      mesh.scale.z = unfold;
      mesh.position.z = rest * unfold + 0.24 * rise * rise * (3 - 2 * rise);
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
    const materials: Record<UiBlock["kind"], MeshStandardMaterial> = {
      bar: this.keep(new MeshStandardMaterial({ color: "#5b5d62", roughness: 0.6 })),
      media: this.keep(new MeshStandardMaterial({ color: "#9a9790", roughness: 0.7 })),
      card: this.keep(new MeshStandardMaterial({ color: "#f1eee7", roughness: 0.7 })),
      panel: this.keep(new MeshStandardMaterial({ color: "#d4d1c9", roughness: 0.7 })),
      button: this.keep(new MeshStandardMaterial({ color: "#2c2d31", roughness: 0.35 })),
    };

    this.add(this.components, slab(width - 0.04, height - 0.04, 0.05, radius), tray);
    ui.forEach((block, order) => {
      const depth = BLOCK_DEPTH[block.kind];
      const inset = block.kind === "bar" ? 0.02 : 0;
      const mesh = this.add(
        this.components,
        slab(block.w * w - inset, block.h * h, depth, 0.035),
        materials[block.kind],
      );
      const rest = 0.025 + depth / 2;
      mesh.position.set(
        (block.x + block.w / 2 - 0.5) * w,
        (0.5 - block.y - block.h / 2) * h,
        rest,
      );
      this.blockMeshes.push({ mesh, rest, order });
    });
    this.group.add(this.components);
  }
}
