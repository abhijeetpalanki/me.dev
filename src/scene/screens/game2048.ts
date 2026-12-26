import {
  DISPLAY_FONT,
  easeOut,
  fillRound,
  pop,
  type Direction,
  type ScreenProgram,
} from "./program";

const SIZE = 4;
const MOVE_SECONDS = 0.13;
const POP_SECONDS = 0.2;
const DEMO: readonly Direction[] = [
  "left",
  "down",
  "left",
  "down",
  "right",
  "down",
  "left",
  "down",
];

const COLORS: Record<number, string> = {
  2: "#45cbb9",
  4: "#00b2a2",
  8: "#ef5675",
  16: "#d43d68",
  32: "#b0286a",
  64: "#8f1d63",
  128: "#ffb84d",
  256: "#ff9f1c",
};

interface Tile {
  id: number;
  value: number;
  row: number;
  column: number;
  fromRow: number;
  fromColumn: number;
  /** Another tile is moving on top of this one and will replace it. */
  merging: boolean;
  /** Seconds since it appeared or doubled. */
  age: number;
}

/** Slides one line toward its start. Exported so the rules can be tested without a canvas. */
export const slideLine = (line: readonly number[]): { line: number[]; gained: number } => {
  const values = line.filter((value) => value > 0);
  const result: number[] = [];
  let gained = 0;
  for (let i = 0; i < values.length; i += 1) {
    if (values[i] === values[i + 1]) {
      result.push(values[i] * 2);
      gained += values[i] * 2;
      i += 1;
    } else {
      result.push(values[i]);
    }
  }
  while (result.length < line.length) result.push(0);
  return { line: result, gained };
};

/** A working 2048 on the kiosk. */
export class Game2048Program implements ScreenProgram {
  private readonly onScore: (score: number, over: boolean) => void;
  private readonly random: () => number;
  private tiles: Tile[] = [];
  private nextId = 1;
  private score = 0;
  private over = false;
  private moving = MOVE_SECONDS;
  private demo: { step: number; wait: number } | null = null;

  constructor(onScore: (score: number, over: boolean) => void, random: () => number = Math.random) {
    this.onScore = onScore;
    this.random = random;
    this.reset();
  }

  start(): void {
    this.reset();
    this.demo = { step: 0, wait: 0.9 };
  }

  reset(): void {
    this.tiles = [];
    this.score = 0;
    this.over = false;
    this.demo = null;
    this.spawn();
    this.spawn();
    this.onScore(0, false);
  }

  /** A tap moves toward the side of the board it lands on. */
  tap(x: number, y: number): void {
    const dx = x - 0.5;
    const dy = (y - 0.52) * 1.75;
    this.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  }

  swipe(direction: Direction): void {
    this.demo = null;
    this.move(direction);
  }

  advance(seconds: number): boolean {
    let active = false;
    if (this.demo) {
      active = true;
      this.demo.wait -= seconds;
      if (this.demo.wait <= 0) {
        const { step } = this.demo;
        this.demo = step + 1 < DEMO.length ? { step: step + 1, wait: 0.5 } : null;
        this.move(DEMO[step]);
      }
    }
    if (this.moving < MOVE_SECONDS) {
      this.moving = Math.min(MOVE_SECONDS, this.moving + seconds);
      active = true;
      if (this.moving === MOVE_SECONDS) this.tiles = this.tiles.filter((tile) => !tile.merging);
    } else {
      for (const tile of this.tiles) {
        if (tile.age < POP_SECONDS) {
          tile.age += seconds;
          active = true;
        }
      }
    }
    return active;
  }

  draw(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.fillStyle = "#593f7c";
    ctx.fillRect(0, 0, width, height);
    const margin = width * 0.07;
    const gap = width * 0.025;
    const cell = (width - margin * 2 - gap * (SIZE - 1)) / SIZE;
    const top = height * 0.52 - (cell * SIZE + gap * (SIZE - 1)) / 2;

    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.font = `600 ${width * 0.15}px ${DISPLAY_FONT}`;
    ctx.fillText("2048", margin, top - width * 0.15);
    ctx.textAlign = "right";
    ctx.font = `600 ${width * 0.09}px ${DISPLAY_FONT}`;
    ctx.fillText(String(this.score), width - margin, top - width * 0.145);

    ctx.textAlign = "center";
    const at = (index: number): number => index * (cell + gap);
    ctx.fillStyle = "#3c2862";
    for (let i = 0; i < SIZE * SIZE; i += 1) {
      fillRound(ctx, margin + at(i % SIZE), top + at(Math.floor(i / SIZE)), cell, cell, cell * 0.1);
    }

    const k = easeOut(this.moving / MOVE_SECONDS);
    const sliding = this.moving < MOVE_SECONDS;
    // Tiles about to be replaced go underneath.
    const order = [...this.tiles].sort((a, b) => Number(b.merging) - Number(a.merging));
    for (const tile of order) {
      if (sliding && tile.age === 0 && !tile.merging && tile.fromRow === -1) continue;
      const row = tile.fromRow === -1 ? tile.row : tile.fromRow + (tile.row - tile.fromRow) * k;
      const column =
        tile.fromColumn === -1
          ? tile.column
          : tile.fromColumn + (tile.column - tile.fromColumn) * k;
      const scale =
        tile.age < POP_SECONDS && !sliding ? 0.5 + 0.5 * pop(tile.age / POP_SECONDS) : 1;
      ctx.save();
      ctx.translate(margin + at(column) + cell / 2, top + at(row) + cell / 2);
      ctx.scale(scale, scale);
      ctx.fillStyle = COLORS[tile.value] ?? "#ff7b00";
      fillRound(ctx, -cell / 2, -cell / 2, cell, cell, cell * 0.1);
      ctx.fillStyle = "#ffffff";
      ctx.font = `600 ${cell * (tile.value > 99 ? 0.4 : 0.56)}px ${DISPLAY_FONT}`;
      ctx.fillText(String(tile.value), 0, cell * 0.03);
      ctx.restore();
    }

    if (this.over) {
      ctx.fillStyle = "rgba(33, 20, 58, 0.82)";
      ctx.fillRect(0, top - gap, width, cell * SIZE + gap * 5);
      ctx.fillStyle = "#ffffff";
      ctx.font = `600 ${width * 0.1}px ${DISPLAY_FONT}`;
      ctx.fillText("No moves left", width / 2, height * 0.5);
      ctx.font = `500 ${width * 0.055}px ${DISPLAY_FONT}`;
      ctx.fillText("Tap for a new game", width / 2, height * 0.57);
    }
  }

  private spawn(): void {
    const free: [number, number][] = [];
    for (let row = 0; row < SIZE; row += 1) {
      for (let column = 0; column < SIZE; column += 1) {
        if (!this.tiles.some((t) => !t.merging && t.row === row && t.column === column)) {
          free.push([row, column]);
        }
      }
    }
    const spot = free[Math.floor(this.random() * free.length)];
    if (!spot) return;
    this.tiles.push({
      id: this.nextId,
      value: this.random() < 0.9 ? 2 : 4,
      row: spot[0],
      column: spot[1],
      fromRow: -1,
      fromColumn: -1,
      merging: false,
      age: 0,
    });
    this.nextId += 1;
  }

  private move(direction: Direction): void {
    if (this.over) {
      this.reset();
      return;
    }
    // Finish a move that is still playing before starting the next.
    this.tiles = this.tiles.filter((tile) => !tile.merging);
    const horizontal = direction === "left" || direction === "right";
    const reverse = direction === "right" || direction === "down";
    let changed = false;

    for (const tile of this.tiles) {
      tile.fromRow = tile.row;
      tile.fromColumn = tile.column;
    }
    for (let lane = 0; lane < SIZE; lane += 1) {
      const line = this.tiles
        .filter((tile) => (horizontal ? tile.row : tile.column) === lane)
        .sort((a, b) => (horizontal ? a.column - b.column : a.row - b.row) * (reverse ? -1 : 1));
      let position = 0;
      let last: Tile | null = null;
      for (const tile of line) {
        let place = reverse ? SIZE - 1 - position : position;
        if (last && last.value === tile.value) {
          place = horizontal ? last.column : last.row;
          last.merging = true;
          tile.value *= 2;
          tile.age = 0;
          this.score += tile.value;
          last = null;
        } else {
          last = tile;
          position += 1;
        }
        if ((horizontal ? tile.column : tile.row) !== place) changed = true;
        if (horizontal) tile.column = place;
        else tile.row = place;
      }
    }
    if (!changed) return;
    this.moving = 0;
    this.spawn();
    this.over = !this.canMove();
    this.onScore(this.score, this.over);
  }

  private canMove(): boolean {
    const live = this.tiles.filter((tile) => !tile.merging);
    if (live.length < SIZE * SIZE) return true;
    const at = (row: number, column: number): number | undefined =>
      live.find((t) => t.row === row && t.column === column)?.value;
    return live.some(
      (t) => at(t.row, t.column + 1) === t.value || at(t.row + 1, t.column) === t.value,
    );
  }
}
