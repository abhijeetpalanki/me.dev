import { drawMark } from "../mark";
import { COLORS } from "../palette";
import type { BlockKind, DeviceSpec, UiBlock } from "../types";
import { easeOut, fillRound, pop, type ScreenProgram } from "./program";

const BOOT_SECONDS = 1.1;
const RIPPLE_SECONDS = 0.6;
const ACCENT_SECONDS = 0.45;

const parts = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

export const mixHex = (from: string, to: string, k: number): string => {
  const a = parts(from);
  const b = parts(to);
  const channel = (i: 0 | 1 | 2): number => Math.round(a[i] + (b[i] - a[i]) * k);
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
};

/** The devices' own interface: the same five kinds of block, laid out for each shape. */
export class InterfaceProgram implements ScreenProgram {
  private readonly spec: DeviceSpec;
  private boot = 0;
  private booting = false;
  private ripple: { x: number; y: number; age: number; block: UiBlock | null } | null = null;
  private accent = { from: COLORS.ink as string, to: COLORS.ink as string, age: ACCENT_SECONDS };
  private focus: BlockKind | null = null;

  constructor(spec: DeviceSpec) {
    this.spec = spec;
  }

  /** Blocks arrive one after another, the way a page fills in. */
  bootUp(): void {
    this.booting = true;
    this.boot = 0;
  }

  finishBoot(): void {
    this.booting = false;
    this.boot = BOOT_SECONDS;
  }

  setAccent(color: string): void {
    this.accent = { from: this.accent.to, to: color, age: 0 };
  }

  setFocus(kind: BlockKind | null): void {
    this.focus = kind;
  }

  tap(x: number, y: number): void {
    const block =
      this.spec.ui.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) ?? null;
    this.ripple = { x, y, age: 0, block };
  }

  advance(seconds: number): boolean {
    let moving = false;
    if (this.booting) {
      this.boot = Math.min(BOOT_SECONDS, this.boot + seconds);
      this.booting = this.boot < BOOT_SECONDS;
      moving = true;
    }
    if (this.accent.age < ACCENT_SECONDS) {
      this.accent.age = Math.min(ACCENT_SECONDS, this.accent.age + seconds);
      moving = true;
    }
    if (this.ripple) {
      this.ripple.age += seconds;
      if (this.ripple.age > RIPPLE_SECONDS) this.ripple = null;
      moving = true;
    }
    return moving;
  }

  draw(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, width, height);
    const { ui } = this.spec;
    const each = 0.42;
    ui.forEach((block, i) => {
      const start = (i / ui.length) * (BOOT_SECONDS - each);
      const shown = pop((this.boot - start) / each);
      if (shown <= 0.01) return;
      const pressed =
        this.ripple?.block === block ? Math.sin(Math.min(1, this.ripple.age / 0.32) * Math.PI) : 0;
      const scale = (block.kind === "bar" ? 1 : 0.86 + 0.14 * shown) * (1 - pressed * 0.05);
      const cx = (block.x + block.w / 2) * width;
      const cy = (block.y + block.h / 2) * height;
      ctx.save();
      ctx.globalAlpha = Math.min(1, shown);
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
      this.drawBlock(ctx, block, width, height);
      ctx.restore();
    });
    this.drawRipple(ctx, width, height);
  }

  private drawRipple(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.ripple) return;
    const k = this.ripple.age / RIPPLE_SECONDS;
    ctx.globalAlpha = (1 - k) * 0.55;
    ctx.fillStyle = COLORS.amber;
    ctx.beginPath();
    const reach = Math.max(width, height) * 0.22 * easeOut(k);
    ctx.arc(this.ripple.x * width, this.ripple.y * height, reach, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private drawBlock(
    ctx: CanvasRenderingContext2D,
    block: UiBlock,
    width: number,
    height: number,
  ): void {
    const x = block.x * width;
    const y = block.y * height;
    const w = block.w * width;
    const h = block.h * height;
    const unit = Math.min(width, height) / 100;
    const accent = mixHex(this.accent.from, this.accent.to, this.accent.age / ACCENT_SECONDS);

    switch (block.kind) {
      case "bar":
        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = COLORS.card;
        drawMark(ctx, x + unit * 5, y + h * 0.26, h * 0.48);
        break;
      case "media":
        ctx.fillStyle = COLORS.media;
        fillRound(ctx, x, y, w, h, unit * 3);
        ctx.fillStyle = COLORS.paper;
        fillRound(ctx, x + unit * 5, y + h - unit * 14, w * 0.46, unit * 4, unit * 2);
        fillRound(ctx, x + unit * 5, y + h - unit * 8, w * 0.3, unit * 3, unit * 2);
        break;
      case "card":
        ctx.fillStyle = COLORS.card;
        fillRound(ctx, x, y, w, h, unit * 3);
        ctx.fillStyle = COLORS.line;
        fillRound(ctx, x + unit * 3, y + unit * 3, w - unit * 6, h * 0.5, unit * 2);
        fillRound(ctx, x + unit * 3, y + h * 0.72, w * 0.6, unit * 2.6, unit * 1.3);
        break;
      case "panel": {
        ctx.fillStyle = COLORS.card;
        fillRound(ctx, x, y, w, h, unit * 3);
        ctx.fillStyle = COLORS.line;
        const rows = Math.max(1, Math.floor(h / (unit * 9)));
        for (let row = 0; row < rows; row += 1) {
          const top = y + unit * 4.5 + row * unit * 9;
          fillRound(ctx, x + unit * 4, top, w * 0.55, unit * 2.6, unit * 1.3);
          fillRound(ctx, x + w - unit * 13, top, unit * 9, unit * 2.6, unit * 1.3);
        }
        break;
      }
      case "button":
        ctx.fillStyle = accent;
        fillRound(ctx, x, y, w, h, unit * 4);
        ctx.fillStyle = COLORS.card;
        fillRound(ctx, x + w * 0.3, y + h / 2 - unit * 1.3, w * 0.4, unit * 2.6, unit * 1.3);
        break;
    }

    if (this.focus === block.kind) {
      ctx.strokeStyle = COLORS.ember;
      ctx.lineWidth = unit * 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, block.kind === "bar" ? 0 : unit * 3);
      ctx.stroke();
    }
  }
}
