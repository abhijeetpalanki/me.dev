import { Color, Group, type Mesh, type MeshStandardMaterial, type Raycaster } from "three";
import { COLORS } from "../palette";
import { slab } from "../shapes";
import { Spring } from "../spring";
import type { ScenePlace, SceneSkill } from "../types";
import { Kit } from "./kit";

const ROW = 0.52;
const GAP = 0.07;
const CAP = 0.26;
const LETTER = 0.17;
const TONES = ["#e4e0d7", "#c9c5bb"] as const;

interface Key {
  name: string;
  cap: Group;
  material: MeshStandardMaterial;
  base: Color;
  press: Spring;
  light: Spring;
  lift: Spring;
  /** Stands proud of the others because it is part of the answer. */
  raised: boolean;
}

interface Sign {
  id: string;
  group: Group;
  /** How far it comes up. The row at the back stands higher. */
  height: number;
  rise: Spring;
}

/**
 * Breaks a list into rows the way good typesetting breaks a paragraph: it looks at every way to do it and
 * keeps the one with the least unevenness, so no row is left with a single key.
 */
const balance = <T>(items: readonly T[], size: (item: T) => number, width: number): T[][] => {
  const best: { cost: number; from: number }[] = [{ cost: 0, from: 0 }];
  for (let end = 1; end <= items.length; end += 1) {
    let used = 0;
    best[end] = { cost: Infinity, from: end - 1 };
    for (let from = end - 1; from >= 0; from -= 1) {
      used += size(items[from]);
      if (used > width + GAP && from < end - 1) break;
      const cost = best[from].cost + (width - used) ** 2;
      if (cost < best[end].cost) best[end] = { cost, from };
    }
  }
  const rows: T[][] = [];
  for (let end = items.length; end > 0; end = best[end].from) {
    rows.unshift(items.slice(best[end].from, end));
  }
  return rows;
};

/**
 * Skills: one key per skill. Pressing a key holds it down, and a sign comes up out of the back of the
 * board for every job and project that used it. Picking a job works the other way: its keys light up.
 */
export class Keyboard {
  readonly group = new Group();
  readonly turn = new Spring(0, 90, 12);
  readonly size: { width: number; depth: number };

  private readonly kit = new Kit();
  private readonly keys: Key[] = [];
  private readonly signs: Sign[] = [];
  private hovered: string | null = null;

  constructor(
    skills: readonly SceneSkill[],
    places: readonly ScenePlace[],
    portrait: boolean,
    density: number,
  ) {
    const { kit } = this;
    const width = portrait ? 4.5 : 6.5;
    const natural = (name: string): number => name.length * LETTER * 0.56 + 0.34;

    const rows = balance(skills, (skill) => natural(skill.name) + GAP, width);

    // Tall windows get two rows of five signs, so their words stay readable.
    const signRows = portrait ? 2 : 1;
    const signDepth = 0.12 + signRows * 0.4;
    const depth = rows.length * ROW + GAP + signDepth;
    this.size = { width: width + 0.24, depth: depth + 0.2 };
    const plate = kit.add(
      this.group,
      slab(this.size.width, this.size.depth, 0.2, 0.14),
      kit.material({ color: "#26272a", roughness: 0.55, metalness: 0.45 }),
    );
    plate.rotation.x = -Math.PI / 2;
    plate.position.y = 0.1;

    const front = depth / 2;
    rows.forEach((row, r) => {
      const wanted = row.reduce((sum, { name }) => sum + natural(name), 0);
      const room = width - GAP * (row.length - 1);
      const stretch = room / wanted;
      let x = -width / 2;
      row.forEach(({ name, area }) => {
        const w = natural(name) * stretch;
        const cap = new Group();
        const base = new Color(TONES[area % 2]);
        const material = kit.material({
          color: base,
          roughness: 0.62,
          emissive: COLORS.ember,
          emissiveIntensity: 0,
        });
        const body = kit.add(cap, slab(w, ROW - GAP, CAP, 0.07, 0.035), material);
        body.rotation.x = -Math.PI / 2;
        body.userData.key = name;
        const words = kit.label(
          [{ text: name, align: "center", size: LETTER }],
          w - 0.12,
          LETTER * 1.6,
          COLORS.ink,
          density,
        );
        words.rotation.x = -Math.PI / 2;
        words.position.y = CAP / 2 + 0.004;
        cap.add(words);
        const z = -front + signDepth + r * ROW + ROW / 2;
        cap.position.set(x + w / 2, 0, z);
        x += w + GAP;
        this.group.add(cap);
        this.keys.push({
          name,
          cap,
          material,
          base,
          press: new Spring(0, 420, 24),
          light: new Spring(0, 150, 22),
          lift: new Spring(0, 200, 15),
          raised: false,
        });
      });
    });

    const signMaterial = kit.material({
      color: COLORS.amber,
      roughness: 0.5,
      emissive: COLORS.ember,
      emissiveIntensity: 0.18,
    });
    const perRow = Math.ceil(places.length / signRows);
    const pitch = width / perRow;
    places.forEach(({ id, short }, i) => {
      const group = new Group();
      kit.add(group, slab(pitch - 0.05, 0.42, 0.05, 0.05), signMaterial);
      const words = kit.label(
        [{ text: short, align: "center", size: 0.145 }],
        pitch - 0.09,
        0.26,
        COLORS.ink,
        density * 1.3,
      );
      words.position.set(0, 0.04, 0.028);
      group.add(words);
      const row = Math.floor(i / perRow);
      group.position.set(-width / 2 + pitch * ((i % perRow) + 0.5), 0, -front + 0.2 + row * 0.4);
      group.rotation.x = -0.42;
      this.group.add(group);
      this.signs.push({
        id,
        group,
        height: 0.5 + (signRows - 1 - row) * 0.1,
        rise: new Spring(0, 140, 13),
      });
    });
  }

  /** `held` stays down, `lit` keys glow, `signs` come up. */
  show(held: string | null, lit: ReadonlySet<string>, signs: ReadonlySet<string>): void {
    for (const key of this.keys) {
      key.press.target = key.name === held ? 1 : 0;
      key.light.target = lit.has(key.name) ? 1 : lit.size > 0 ? -0.55 : 0;
      key.raised = lit.has(key.name) && key.name !== held;
    }
    for (const sign of this.signs) sign.rise.target = signs.has(sign.id) ? 1 : 0;
  }

  /** The dip under a finger, before anything is chosen. */
  touch(name: string | null): void {
    for (const key of this.keys) if (key.name === name) key.press.kick(9);
  }

  point(name: string | null): void {
    this.hovered = name;
  }

  pick(raycaster: Raycaster): { name: string | null } | null {
    const [first] = raycaster.intersectObject(this.group, true);
    if (!first) return null;
    let node = first.object as Mesh | Group | null;
    while (node && typeof node.userData.key !== "string") {
      const inside: Key | undefined = this.keys.find(({ cap }) => cap === node);
      if (inside) return { name: inside.name };
      node = node.parent as Group | null;
    }
    const name: unknown = node?.userData.key;
    return { name: typeof name === "string" ? name : null };
  }

  advance(seconds: number): boolean {
    let moving = this.turn.step(seconds);
    this.group.rotation.y = this.turn.value;
    for (const key of this.keys) {
      key.lift.target = key.raised
        ? 1
        : key.name === this.hovered && key.press.target === 0
          ? 0.5
          : 0;
      for (const spring of [key.press, key.light, key.lift])
        moving = spring.step(seconds) || moving;
      key.cap.position.y = 0.2 + CAP / 2 + 0.03 - key.press.value * 0.15 + key.lift.value * 0.1;
      const lit = Math.max(0, key.light.value);
      key.material.color
        .copy(key.base)
        .lerp(LIT, lit)
        .multiplyScalar(1 + Math.min(0, key.light.value));
      key.material.emissiveIntensity = lit * 0.22;
    }
    for (const sign of this.signs) {
      moving = sign.rise.step(seconds) || moving;
      sign.group.position.y = -0.12 + sign.rise.value * sign.height;
      sign.group.visible = sign.rise.value > 0.02;
    }
    return moving;
  }

  dispose(): void {
    this.kit.dispose();
  }
}

const LIT = new Color(COLORS.amber);
