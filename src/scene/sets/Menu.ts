import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  OrthographicCamera,
  Scene,
  type Mesh,
  type MeshStandardMaterial,
  type Texture,
  type WebGLRenderer,
} from "three";
import { createMarkPiece } from "../mark";
import { COLORS } from "../palette";
import { slab } from "../shapes";
import { DEVICE_IDS } from "../specs";
import { Spring } from "../spring";
import type { MenuItem } from "../types";
import { Kit } from "./kit";

const THICK = 12;

interface MenuKey {
  id: string;
  mesh: Mesh;
  material: MeshStandardMaterial;
  press: Spring;
  lift: Spring;
  x: number;
  y: number;
}

/**
 * The menu: solid keys drawn over everything else, one behind each link in the header. The links stay
 * ordinary links with ordinary text, so they are still what a keyboard, a screen reader and a finger use.
 * Works in CSS pixels, y down.
 */
export class Menu {
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(0, 1, 0, -1, -200, 200);
  private readonly kit = new Kit();
  private readonly logo = new Group();
  private readonly spin = new Spring(0, 70, 10);
  private keys: MenuKey[] = [];
  private active: string | null = null;

  constructor(environment: Texture | null) {
    this.scene.environment = environment;
    this.scene.environmentIntensity = 0.5;
    const light = new DirectionalLight("#fff7ea", 2.2);
    light.position.set(-0.4, 1, 1.2);
    this.scene.add(light, new AmbientLight("#ffffff", 0.5), this.logo);
    const white = this.kit.material({ color: "#fbf9f4", roughness: 0.4 });
    for (const id of DEVICE_IDS) {
      const { geometry, slot } = createMarkPiece(id);
      const mesh = this.kit.add(this.logo, geometry, white, false);
      mesh.position.set(slot.x, slot.y, 0);
      mesh.scale.z = 2;
    }
  }

  resize(width: number, height: number): void {
    this.camera.right = width;
    this.camera.bottom = -height;
    this.camera.updateProjectionMatrix();
  }

  /** Where the links are. Called again whenever the header is laid out. */
  place(items: readonly MenuItem[], logo: MenuItem | null): void {
    for (const key of this.keys) {
      this.scene.remove(key.mesh);
      key.mesh.geometry.dispose();
    }
    this.keys = items.map(({ id, x, y, width, height }) => {
      const material = this.kit.material({ color: "#33343a", roughness: 0.5, metalness: 0.25 });
      const mesh = this.kit.add(new Group(), slab(width, height, THICK, 10, 2), material, false);
      this.scene.add(mesh);
      return {
        id,
        mesh,
        material,
        press: new Spring(id === this.active ? 1 : 0, 330, 21),
        lift: new Spring(0, 220, 16),
        x: x + width / 2,
        y: y + height / 2,
      };
    });
    this.logo.visible = logo !== null;
    if (logo) {
      this.logo.position.set(logo.x + logo.width / 2, -(logo.y + logo.height / 2), 0);
      this.logo.scale.setScalar(logo.width / 2.6);
    }
  }

  setActive(id: string | null): void {
    this.active = id;
    for (const key of this.keys) key.press.target = key.id === id ? 1 : 0;
  }

  point(id: string | null): void {
    for (const key of this.keys) key.lift.target = key.id === id ? 1 : 0;
  }

  press(id: string): void {
    if (id === "top") this.spin.kick(16);
    for (const key of this.keys) if (key.id === id) key.press.kick(12);
  }

  advance(seconds: number): boolean {
    let moving = this.spin.step(seconds);
    this.logo.rotation.y = this.spin.value + 0.0001;
    for (const key of this.keys) {
      moving = key.press.step(seconds) || moving;
      moving = key.lift.step(seconds) || moving;
      const down = key.press.value;
      key.mesh.position.set(key.x, -key.y - down * 4 + key.lift.value * 1.5, 0);
      // Leaning back shows the front edge, which disappears as the key goes down.
      key.mesh.rotation.x = -0.42 * (1 - down * 0.72);
      key.material.color.copy(IDLE).lerp(CHOSEN, Math.min(1, Math.max(0, down)));
    }
    return moving;
  }

  render(renderer: WebGLRenderer): void {
    if (this.keys.length === 0) return;
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.kit.dispose();
  }
}

const IDLE = new Color("#222327");
const CHOSEN = new Color(COLORS.ember).multiplyScalar(0.36);
