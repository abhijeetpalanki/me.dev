import { Group, ShapeGeometry, type Object3D, type Raycaster } from "three";
import { createMarkPiece, createMarkSilhouette, MARK_DEPTH, MARK_HEIGHT } from "../mark";
import { COLORS } from "../palette";
import { slab } from "../shapes";
import { DEVICE_IDS } from "../specs";
import { Spring } from "../spring";
import type { SceneContact } from "../types";
import { Kit } from "./kit";

const PLATE = { width: 4.6, depth: 0.98 } as const;
const MARK_Y = 0.12 + MARK_HEIGHT / 2;

/** Contact: the finished logo standing up, and in front of it one button for each way to reach him. */
export class Desk {
  readonly group = new Group();
  readonly turn = new Spring(0, 60, 9);

  private readonly kit = new Kit();
  private readonly mark = new Group();
  private readonly pieces: { object: Object3D; x: number; y: number; spin: number }[] = [];
  private readonly glow;
  private readonly pull = new Spring(0, 120, 11);
  private readonly buttons: { id: string; cap: Group; press: Spring; lift: Spring }[] = [];
  private release: number | null = null;

  constructor(contacts: readonly SceneContact[], density: number) {
    const { kit } = this;
    const white = kit.material({ color: "#f6f3ec", roughness: 0.42 });
    for (const id of DEVICE_IDS) {
      const { geometry, slot } = createMarkPiece(id);
      const mesh = kit.add(this.mark, geometry, white);
      mesh.scale.z = 1.5;
      this.pieces.push({ object: mesh, x: slot.x, y: slot.y, spin: slot.x > 0 ? 1 : -1 });
    }
    this.glow = kit.material({
      color: COLORS.amber,
      roughness: 0.5,
      emissive: COLORS.ember,
      emissiveIntensity: 0.5,
      side: 2,
    });
    const back = kit.add(this.mark, new ShapeGeometry(createMarkSilhouette()), this.glow, false);
    back.position.z = 0.05;
    this.mark.position.set(0, MARK_Y, -0.45);
    this.group.add(this.mark);

    const plate = kit.add(
      this.group,
      slab(PLATE.width, PLATE.depth, 0.16, 0.12),
      kit.material({ color: "#26272a", roughness: 0.55, metalness: 0.45 }),
    );
    plate.rotation.x = -Math.PI / 2;
    plate.position.set(0, 0.08, 0.75);

    const pitch = (PLATE.width - 0.16) / contacts.length;
    contacts.forEach(({ id, name }, i) => {
      const cap = new Group();
      const main = i === 0;
      const body = kit.add(
        cap,
        slab(pitch - 0.1, PLATE.depth - 0.26, 0.3, 0.1, 0.04),
        kit.material(
          main
            ? {
                color: COLORS.amber,
                roughness: 0.5,
                emissive: COLORS.ember,
                emissiveIntensity: 0.12,
              }
            : { color: "#dedad0", roughness: 0.6 },
        ),
      );
      body.rotation.x = -Math.PI / 2;
      const words = kit.label(
        [{ text: name, align: "center", size: 0.148 }],
        pitch - 0.16,
        0.3,
        COLORS.ink,
        density,
      );
      words.rotation.x = -Math.PI / 2;
      words.position.y = 0.154;
      cap.add(words);
      cap.position.set(-PLATE.width / 2 + 0.08 + pitch * (i + 0.5), 0, 0.75);
      this.group.add(cap);
      this.buttons.push({ id, cap, press: new Spring(0, 420, 22), lift: new Spring(0, 200, 16) });
    });
  }

  /** The pieces jump apart and find each other again. */
  burst(): void {
    this.pull.kick(13);
  }

  /** Holds them apart while a finger pulls. */
  hold(amount: number): void {
    this.pull.target = amount;
  }

  press(id: string | null): void {
    for (const button of this.buttons) if (button.id === id) button.press.target = 1;
    this.release = 0.13;
  }

  point(id: string | null): void {
    for (const button of this.buttons) button.lift.target = button.id === id ? 1 : 0;
  }

  /** `id` is set on a button; without it the ray hit the logo or the plate. */
  pick(raycaster: Raycaster): { id: string | null; mark: boolean } | null {
    const [first] = raycaster.intersectObject(this.group, true);
    if (!first) return null;
    let node: Object3D | null = first.object;
    while (node && node !== this.group) {
      const button = this.buttons.find(({ cap }) => cap === node);
      if (button) return { id: button.id, mark: false };
      if (node === this.mark) return { id: null, mark: true };
      node = node.parent;
    }
    return { id: null, mark: false };
  }

  advance(seconds: number): boolean {
    let moving = this.turn.step(seconds);
    moving = this.pull.step(seconds) || moving;
    this.mark.rotation.y = this.turn.value;
    const pull = this.pull.value;
    for (const { object, x, y, spin } of this.pieces) {
      object.position.set(
        x * (1 + pull * 0.75),
        y * (1 + pull * 0.55) + Math.max(0, pull) * 0.22,
        pull * 0.35 - MARK_DEPTH * 0.2,
      );
      object.rotation.z = -pull * 0.32 * spin;
    }
    this.glow.emissiveIntensity = 0.5 * Math.max(0.12, 1 - Math.abs(pull) * 1.4);

    if (this.release !== null) {
      moving = true;
      this.release -= seconds;
      if (this.release <= 0) {
        this.release = null;
        for (const button of this.buttons) button.press.target = 0;
      }
    }
    for (const button of this.buttons) {
      moving = button.press.step(seconds) || moving;
      moving = button.lift.step(seconds) || moving;
      button.cap.position.y = 0.34 - button.press.value * 0.17 + button.lift.value * 0.06;
    }
    return moving;
  }

  dispose(): void {
    this.kit.dispose();
  }
}
