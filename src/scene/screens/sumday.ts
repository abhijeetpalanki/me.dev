import { DISPLAY_FONT, fillRound, pop, TEXT_FONT, type ScreenProgram } from "./program";

export type Operator = "+" | "−" | "×" | "÷";

export interface Puzzle {
  target: number;
  tiles: readonly [number, number, number];
}

/** Three tiles instead of the app's five, so the tiles stay big enough to tap on a phone inside a phone. */
export const PUZZLES: readonly Puzzle[] = [
  { target: 16, tiles: [3, 5, 2] },
  { target: 45, tiles: [12, 3, 5] },
  { target: 18, tiles: [9, 4, 2] },
  { target: 21, tiles: [4, 3, 3] },
  { target: 14, tiles: [20, 6, 7] },
  { target: 32, tiles: [2, 6, 4] },
];

/** The app's rule: whole numbers only, never negative. Null means the move isn't allowed. */
export const combine = (a: number, operator: Operator, b: number): number | null => {
  switch (operator) {
    case "+":
      return a + b;
    case "−":
      return a - b >= 0 ? a - b : null;
    case "×":
      return a * b;
    case "÷":
      return b !== 0 && a % b === 0 ? a / b : null;
  }
};

const OPERATORS: readonly Operator[] = ["+", "−", "×", "÷"];
const LIME = "#c6f24f";
const GREEN = "#4ade80";

type Spot = { type: "tile"; index: number } | { type: "operator"; operator: Operator };

interface Area {
  spot: Spot;
  x: number;
  y: number;
  w: number;
  h: number;
}

const AREAS: readonly Area[] = [
  ...[0, 1, 2].map((index): Area => ({
    spot: { type: "tile", index },
    x: 0.07 + index * 0.295,
    y: 0.4,
    w: 0.27,
    h: 0.15,
  })),
  ...OPERATORS.map((operator, i): Area => ({
    spot: { type: "operator", operator },
    x: 0.07 + (i % 2) * 0.4425,
    y: 0.6 + Math.floor(i / 2) * 0.125,
    w: 0.4175,
    h: 0.105,
  })),
];

/** What the demo taps, so the rules explain themselves before anyone touches the phone. */
const DEMO: readonly Spot[] = [
  { type: "tile", index: 0 },
  { type: "operator", operator: "+" },
  { type: "tile", index: 1 },
  { type: "tile", index: 1 },
  { type: "operator", operator: "×" },
  { type: "tile", index: 2 },
];

const same = (a: Spot, b: Spot): boolean =>
  a.type === "tile" && b.type === "tile"
    ? a.index === b.index
    : a.type === "operator" && b.type === "operator" && a.operator === b.operator;

/** Sumday's rules, playable on the phone in the scene. */
export class SumdayProgram implements ScreenProgram {
  private readonly onMessage: (message: string) => void;
  private puzzle = 0;
  private tiles: (number | null)[] = [];
  private selected: number | null = null;
  private operator: Operator | null = null;
  private solved = false;
  private age = [1, 1, 1];
  private shake = 1;
  private pressed: { spot: Spot; age: number } | null = null;
  private demo: { step: number; wait: number } | null = null;

  constructor(onMessage: (message: string) => void) {
    this.onMessage = onMessage;
    this.deal(0);
  }

  start(): void {
    this.deal(0);
    this.demo = { step: 0, wait: 0.8 };
  }

  next(): void {
    this.demo = null;
    this.deal((this.puzzle + 1) % PUZZLES.length);
  }

  tap(x: number, y: number): void {
    if (this.demo) {
      // The first touch takes over from the demo, on a fresh puzzle.
      this.next();
      return;
    }
    if (this.solved) {
      this.next();
      return;
    }
    // Take the nearest target, so a fingertip that lands in a gap still counts.
    let best: Area | null = null;
    let distance = 0.09;
    for (const area of AREAS) {
      const dx = Math.max(area.x - x, 0, x - area.x - area.w);
      const dy = Math.max(area.y - y, 0, y - area.y - area.h);
      const d = Math.hypot(dx, dy);
      if (d < distance) {
        best = area;
        distance = d;
      }
    }
    if (best) this.press(best.spot);
  }

  advance(seconds: number): boolean {
    let moving = false;
    if (this.demo) {
      moving = true;
      this.demo.wait -= seconds;
      if (this.demo.wait <= 0) {
        const { step } = this.demo;
        if (step < DEMO.length) {
          this.demo = { step: step + 1, wait: step + 1 === DEMO.length ? 1.1 : 0.5 };
          this.press(DEMO[step]);
        } else {
          this.next();
        }
      }
    }
    this.age = this.age.map((age) => {
      if (age >= 1) return 1;
      moving = true;
      return Math.min(1, age + seconds / 0.32);
    });
    if (this.shake < 1) {
      this.shake = Math.min(1, this.shake + seconds / 0.4);
      moving = true;
    }
    if (this.pressed) {
      this.pressed.age += seconds;
      if (this.pressed.age > 0.25) this.pressed = null;
      moving = true;
    }
    return moving;
  }

  draw(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.fillStyle = "#07090d";
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#7c8494";
    ctx.font = `600 ${width * 0.06}px ${TEXT_FONT}`;
    ctx.fillText(this.solved ? "Solved" : "Make", width / 2, height * 0.1);
    const glow = this.solved ? GREEN : LIME;
    ctx.fillStyle = this.solved ? "#173a26" : "#252c12";
    fillRound(ctx, width * 0.2, height * 0.145, width * 0.6, height * 0.16, height * 0.08);
    ctx.fillStyle = glow;
    ctx.font = `600 ${width * 0.27}px ${DISPLAY_FONT}`;
    ctx.fillText(String(PUZZLES[this.puzzle].target), width / 2, height * 0.229);

    const jitter = this.shake < 1 ? Math.sin(this.shake * Math.PI * 6) * (1 - this.shake) : 0;
    ctx.save();
    ctx.translate(jitter * width * 0.03, 0);
    for (const area of AREAS) this.drawArea(ctx, area, width, height);
    ctx.restore();

    ctx.fillStyle = glow;
    ctx.font = `500 ${width * 0.062}px ${TEXT_FONT}`;
    ctx.fillText(this.hint(), width / 2, height * 0.905);
  }

  private drawArea(ctx: CanvasRenderingContext2D, area: Area, width: number, height: number): void {
    const { spot } = area;
    const pressed = this.pressed && same(this.pressed.spot, spot) ? 1 - this.pressed.age / 0.25 : 0;
    const age = spot.type === "tile" ? pop(this.age[spot.index]) : 1;
    const scale = (0.7 + 0.3 * age) * (1 - pressed * 0.08);
    const x = area.x * width;
    const y = area.y * height;
    const w = area.w * width;
    const h = area.h * height;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(scale, scale);

    if (spot.type === "tile") {
      const value = this.tiles[spot.index];
      if (value === null) {
        ctx.strokeStyle = "#1d222c";
        ctx.lineWidth = width * 0.008;
        ctx.setLineDash([width * 0.03, width * 0.025]);
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.24);
        ctx.stroke();
      } else {
        const active = this.selected === spot.index;
        ctx.fillStyle = active ? "#2d3443" : "#1e2430";
        fillRound(ctx, -w / 2, -h / 2, w, h, w * 0.24);
        if (active) {
          ctx.strokeStyle = LIME;
          ctx.lineWidth = width * 0.012;
          ctx.stroke();
        }
        ctx.fillStyle = active ? LIME : "#ffffff";
        ctx.font = `600 ${w * (value > 99 ? 0.4 : 0.52)}px ${DISPLAY_FONT}`;
        ctx.fillText(String(value), 0, h * 0.03);
      }
    } else {
      const active = this.operator === spot.operator;
      const enabled = this.selected !== null && !this.solved;
      ctx.fillStyle = active ? LIME : "#171b24";
      fillRound(ctx, -w / 2, -h / 2, w, h, h * 0.3);
      ctx.fillStyle = active ? "#07090d" : enabled ? "#ffffff" : "#4b5263";
      ctx.font = `600 ${h * 0.6}px ${TEXT_FONT}`;
      ctx.fillText(spot.operator, 0, h * 0.02);
    }
    ctx.restore();
  }

  private hint(): string {
    if (this.solved) return "Tap for another";
    if (this.selected === null) return "Pick a tile";
    if (this.operator === null) return "Pick a sign";
    return "Pick another tile";
  }

  private deal(index: number): void {
    this.puzzle = index;
    this.tiles = [...PUZZLES[index].tiles];
    this.selected = null;
    this.operator = null;
    this.solved = false;
    this.age = [0, -0.25, -0.5];
    this.onMessage(`Make ${PUZZLES[index].target} from ${PUZZLES[index].tiles.join(", ")}`);
  }

  private press(spot: Spot): void {
    this.pressed = { spot, age: 0 };
    if (spot.type === "operator") {
      if (this.selected !== null) this.operator = spot.operator;
      return;
    }
    const value = this.tiles[spot.index];
    if (value === null) return;
    if (this.selected === null || this.operator === null || this.selected === spot.index) {
      this.selected = this.selected === spot.index && this.operator === null ? null : spot.index;
      this.operator = null;
      return;
    }
    const first = this.tiles[this.selected];
    const result = first === null ? null : combine(first, this.operator, value);
    if (result === null) {
      this.shake = 0;
      this.operator = null;
      return;
    }
    this.tiles[this.selected] = null;
    this.tiles[spot.index] = result;
    this.age[spot.index] = 0;
    this.selected = null;
    this.operator = null;
    if (result === PUZZLES[this.puzzle].target) {
      this.solved = true;
      this.onMessage(`Solved. You made ${result}`);
    } else if (this.tiles.filter((tile) => tile !== null).length === 1) {
      // Out of moves: say so, then deal the same tiles again.
      const { target } = PUZZLES[this.puzzle];
      this.deal(this.puzzle);
      this.shake = 0;
      this.onMessage(`That made ${result}, not ${target}. Try again`);
    }
  }
}
