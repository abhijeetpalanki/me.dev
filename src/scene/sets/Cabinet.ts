import {
  CylinderGeometry,
  Group,
  SphereGeometry,
  type MeshStandardMaterial,
  type Object3D,
  type Raycaster,
} from "three";
import { COLORS } from "../palette";
import { slab } from "../shapes";
import { Spring } from "../spring";
import type { SceneJob } from "../types";
import { Kit } from "./kit";

const WIDTH = 3.3;
const DEPTH = 1.7;
const WALL = 0.07;
const GAP = 0.03;
const PLINTH = 0.16;
/** How far an open drawer comes out. */
const REACH = 1.36;

interface Drawer {
  group: Group;
  y: number;
  height: number;
  slide: Spring;
  items: { object: Object3D; rest: number; rise: Spring }[];
  lamp: MeshStandardMaterial;
}

/**
 * Experience: a chest with one drawer per job, newest on top. A drawer is as tall as the job was long.
 * Opening one slides it out, and what the job changed stands up inside: people as pegs, savings as bars.
 */
export class Cabinet {
  readonly group = new Group();
  readonly turn = new Spring(0, 90, 12);
  readonly height: number;

  private readonly kit = new Kit();
  private readonly drawers: Drawer[] = [];
  private readonly hover: Spring[] = [];
  private open = -1;
  private hovered = -1;
  private clock = 0;

  constructor(jobs: readonly SceneJob[], density: number) {
    const { kit } = this;
    const shell = kit.material({ color: "#2f3034", roughness: 0.5, metalness: 0.45 });
    const front = kit.material({ color: COLORS.porcelain, roughness: 0.6, metalness: 0.02 });
    const inside = kit.material({ color: "#4a4742", roughness: 0.85 });
    const amber = kit.material({
      color: COLORS.amber,
      roughness: 0.45,
      emissive: COLORS.ember,
      emissiveIntensity: 0.25,
    });
    const plain = kit.material({ color: "#a8a49b", roughness: 0.6 });

    const heights = jobs.map((job) => 0.26 + job.length * 0.1);
    const inner = heights.reduce((sum, h) => sum + h + GAP, GAP);
    this.height = PLINTH + inner + WALL;

    const side = (x: number): void => {
      const mesh = kit.add(this.group, slab(DEPTH + 0.06, inner, WALL, 0.02), shell);
      mesh.rotation.y = Math.PI / 2;
      mesh.position.set(x, PLINTH + inner / 2, -0.03);
    };
    side(-WIDTH / 2 - WALL / 2 - 0.02);
    side(WIDTH / 2 + WALL / 2 + 0.02);
    const back = kit.add(this.group, slab(WIDTH + 0.1, inner, WALL, 0.02), shell);
    back.position.set(0, PLINTH + inner / 2, -DEPTH / 2 - 0.03);
    const wide = WIDTH + WALL * 2 + 0.06;
    for (const [y, height] of [
      [PLINTH / 2, PLINTH],
      [PLINTH + inner + WALL / 2, WALL],
    ]) {
      const plate = kit.add(this.group, slab(wide, DEPTH + 0.08, height, 0.04), shell);
      plate.rotation.x = -Math.PI / 2;
      plate.position.set(0, y, -0.02);
    }

    let top = PLINTH + inner - GAP;
    jobs.forEach((job, i) => {
      const height = heights[i];
      const group = new Group();
      const y = top - height / 2;
      top -= height + GAP;
      group.position.y = y;

      const face = kit.add(group, slab(WIDTH, height, WALL, 0.035), front);
      face.position.z = DEPTH / 2;
      const floor = kit.add(group, slab(WIDTH - 0.08, DEPTH - 0.1, 0.04, 0.02), inside);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(0, -height / 2 + 0.03, -0.02);
      const rim = height * 0.72;
      for (const x of [-1, 1]) {
        const wall = kit.add(group, slab(DEPTH - 0.1, rim, 0.04, 0.015), inside);
        wall.rotation.y = Math.PI / 2;
        wall.position.set(x * (WIDTH / 2 - 0.06), -height / 2 + rim / 2 + 0.01, -0.02);
      }

      const lamp = kit.material({
        color: "#8d8a82",
        roughness: 0.4,
        emissive: COLORS.amber,
        emissiveIntensity: 0,
      });
      const strip = kit.add(group, slab(0.05, height * 0.5, 0.03, 0.02), lamp, false);
      strip.position.set(-WIDTH / 2 + 0.13, 0, DEPTH / 2 + WALL / 2 + 0.012);
      const words = kit.label(
        [
          { text: job.name, align: "left", size: 0.165 },
          { text: job.years, align: "right", size: 0.125, weight: 500 },
        ],
        WIDTH - 0.5,
        0.28,
        COLORS.ink,
        density,
      );
      words.position.set(0.08, 0, DEPTH / 2 + WALL / 2 + 0.004);
      group.add(words);

      const items: Drawer["items"] = [];
      const stand = (object: Object3D, rest: number, order: number): void => {
        group.add(object);
        items.push({ object, rest, rise: new Spring(0, 130 - Math.min(order, 16) * 3, 13) });
      };
      const base = -height / 2 + 0.05;

      job.team.forEach((lead, n) => {
        const row = n < 9 ? 0 : 1;
        const across = row === 0 ? n : n - 9;
        const peg = new Group();
        kit.add(peg, new CylinderGeometry(0.045, 0.1, 0.26, 20), lead ? amber : plain);
        kit.add(peg, new SphereGeometry(0.078, 20, 14), lead ? amber : plain).position.y = 0.17;
        peg.position.set(-1.28 + across * 0.32 + row * 0.16, 0, 0.12 - row * 0.44);
        stand(peg, base + 0.13, n);
      });

      job.savings.forEach(({ what, percent }, n) => {
        const long = 2.7;
        const deep = 0.27;
        const z = job.savings.length === 1 ? 0.05 : 0.36 - n * 0.7;
        const before = new Group();
        kit.add(before, slab(long, deep, 0.14, 0.03), plain).rotation.x = -Math.PI / 2;
        const text = kit.label(
          [{ text: `${what} before`, align: "left", size: 0.125, weight: 500 }],
          long - 0.2,
          deep,
          COLORS.ink,
          density,
        );
        text.rotation.x = -Math.PI / 2;
        text.position.y = 0.075;
        before.add(text);
        before.position.set(0, 0, z - 0.17);
        stand(before, base + 0.07, n * 2);

        const after = new Group();
        const short = long * (1 - percent / 100);
        kit.add(after, slab(short, deep, 0.14, 0.03), amber).rotation.x = -Math.PI / 2;
        const result = kit.label(
          [{ text: `After: ${percent}% less`, align: "left", size: 0.13 }],
          short - 0.2,
          deep,
          COLORS.ink,
          density,
        );
        result.rotation.x = -Math.PI / 2;
        result.position.y = 0.075;
        after.add(result);
        after.position.set(-(long - short) / 2, 0, z + 0.16);
        stand(after, base + 0.07, n * 2 + 1);
      });

      job.plates.forEach((name, n) => {
        const pitch = 2.9 / job.plates.length;
        const plate = new Group();
        kit.add(plate, slab(pitch - 0.12, 0.62, 0.12, 0.05), n === 0 ? amber : plain).rotation.x =
          -Math.PI / 2;
        const words = kit.label(
          [{ text: name, align: "center", size: 0.15 }],
          pitch - 0.22,
          0.3,
          COLORS.ink,
          density,
        );
        words.rotation.x = -Math.PI / 2;
        words.position.y = 0.064;
        plate.add(words);
        plate.position.set(-1.45 + pitch * (n + 0.5), 0, 0.05);
        stand(plate, base + 0.06, n * 3);
      });

      this.group.add(group);
      this.drawers.push({ group, y, height, slide: new Spring(0, 95, 15), items, lamp });
      this.hover.push(new Spring(0, 170, 18));
    });
  }

  /** Height of the open drawer above the floor, so the camera can follow it. */
  get openHeight(): number {
    return this.open < 0 ? this.height / 2 : this.drawers[this.open].y;
  }

  select(index: number): void {
    if (index === this.open) return;
    this.open = index;
    this.clock = 0;
    this.drawers.forEach((drawer, i) => {
      drawer.slide.target = i === index ? 1 : 0;
    });
  }

  point(index: number): void {
    this.hovered = index;
    this.hover.forEach((spring, i) => {
      spring.target = i === index && i !== this.open ? 1 : 0;
    });
  }

  get pointed(): number {
    return this.hovered;
  }

  /** Index of the drawer under the ray, or null when it misses or hits the frame. */
  pick(raycaster: Raycaster): { index: number } | null {
    const [first] = raycaster.intersectObject(this.group, true);
    if (!first) return null;
    const index = this.drawers.findIndex(({ group }) => {
      let node: Object3D | null = first.object;
      while (node && node !== group) node = node.parent;
      return node === group;
    });
    return { index };
  }

  advance(seconds: number): boolean {
    this.clock += seconds;
    let moving = this.turn.step(seconds);
    this.group.rotation.y = this.turn.value;
    this.drawers.forEach((drawer, i) => {
      moving = drawer.slide.step(seconds) || moving;
      moving = this.hover[i].step(seconds) || moving;
      const out = drawer.slide.value;
      drawer.group.position.z = out * REACH + this.hover[i].value * 0.14;
      drawer.lamp.emissiveIntensity = Math.max(0, out) * 1.1 + this.hover[i].value * 0.3;
      drawer.items.forEach((item, n) => {
        // They stand up one after another, and lie down at once when the drawer closes.
        const ready = i === this.open && this.clock > 0.16 + n * 0.028;
        item.rise.target = ready ? 1 : 0;
        moving = item.rise.step(seconds) || moving || (i === this.open && !ready);
        item.object.position.y = item.rest + item.rise.value * drawer.height * 0.62;
        item.object.visible = out > 0.03;
      });
    });
    return moving;
  }

  dispose(): void {
    this.kit.dispose();
  }
}
