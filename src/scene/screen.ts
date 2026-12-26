import { CanvasTexture, SRGBColorSpace } from "three";
import { drawMark } from "./mark";
import { COLORS } from "./palette";
import type { DeviceSpec, UiBlock } from "./types";

const FRAME_SECONDS = 0.95;
const FADE_SECONDS = 0.22;

const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  ctx.fill();
};

const drawBlock = (
  ctx: CanvasRenderingContext2D,
  block: UiBlock,
  width: number,
  height: number,
): void => {
  const x = block.x * width;
  const y = block.y * height;
  const w = block.w * width;
  const h = block.h * height;
  const unit = Math.min(width, height) / 100;

  switch (block.kind) {
    case "bar":
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = COLORS.card;
      drawMark(ctx, x + unit * 5, y + h * 0.26, h * 0.48);
      break;
    case "media":
      ctx.fillStyle = COLORS.media;
      roundRect(ctx, x, y, w, h, unit * 3);
      ctx.fillStyle = COLORS.paper;
      roundRect(ctx, x + unit * 5, y + h - unit * 14, w * 0.46, unit * 4, unit * 2);
      roundRect(ctx, x + unit * 5, y + h - unit * 8, w * 0.3, unit * 3, unit * 2);
      break;
    case "card":
      ctx.fillStyle = COLORS.card;
      roundRect(ctx, x, y, w, h, unit * 3);
      ctx.fillStyle = COLORS.line;
      roundRect(ctx, x + unit * 3, y + unit * 3, w - unit * 6, h * 0.5, unit * 2);
      roundRect(ctx, x + unit * 3, y + h * 0.72, w * 0.6, unit * 2.6, unit * 1.3);
      break;
    case "panel": {
      ctx.fillStyle = COLORS.card;
      roundRect(ctx, x, y, w, h, unit * 3);
      ctx.fillStyle = COLORS.line;
      const rows = Math.max(1, Math.floor(h / (unit * 9)));
      for (let row = 0; row < rows; row += 1) {
        const top = y + unit * 4.5 + row * unit * 9;
        roundRect(ctx, x + unit * 4, top, w * 0.55, unit * 2.6, unit * 1.3);
        roundRect(ctx, x + w - unit * 13, top, unit * 9, unit * 2.6, unit * 1.3);
      }
      break;
    }
    case "button":
      ctx.fillStyle = COLORS.ink;
      roundRect(ctx, x, y, w, h, unit * 4);
      ctx.fillStyle = COLORS.card;
      roundRect(ctx, x + w * 0.3, y + h / 2 - unit * 1.3, w * 0.4, unit * 2.6, unit * 1.3);
      break;
  }
};

export interface Reel {
  image: HTMLImageElement;
  frames: number;
}

/** What a device shows: its own interface, or a few seconds of one of the projects. */
export class DeviceScreen {
  readonly texture: CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly spec: DeviceSpec;
  private reel: Reel | null = null;
  private clock = 0;
  private drawnKey = "";

  constructor(spec: DeviceSpec, longEdge: number) {
    const w = spec.width - spec.bezel * 2;
    const h = spec.height - spec.bezel * 2;
    const scale = longEdge / Math.max(w, h);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser can't draw to a 2D canvas.");

    this.spec = spec;
    this.ctx = ctx;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.drawInterface();
  }

  /** Plays once and holds the last frame, so nothing on the page moves for more than five seconds. */
  play(reel: Reel | null): void {
    if (reel === this.reel) return;
    this.reel = reel;
    this.clock = 0;
    this.drawnKey = "";
    if (!reel) this.drawInterface();
  }

  /** Returns true while there is more to show. */
  advance(seconds: number): boolean {
    if (!this.reel) return false;
    const { frames } = this.reel;
    this.clock = Math.min(this.clock + seconds, frames * FRAME_SECONDS);
    const position = Math.min(this.clock / FRAME_SECONDS, frames - 1);
    const frame = Math.floor(position);
    const fade = Math.min(1, ((position - frame) * FRAME_SECONDS) / FADE_SECONDS);
    // The incoming frame fades over the previous one, then holds.
    const key = `${frame}:${fade.toFixed(2)}`;
    if (key !== this.drawnKey) {
      this.drawnKey = key;
      this.drawFrame(Math.max(0, frame - 1), 1);
      this.drawFrame(frame, frame === 0 ? 1 : fade);
      this.texture.needsUpdate = true;
    }
    return position < frames - 1 || fade < 1;
  }

  dispose(): void {
    this.texture.dispose();
  }

  private drawFrame(index: number, alpha: number): void {
    if (!this.reel) return;
    const { image, frames } = this.reel;
    const { width, height } = this.ctx.canvas;
    const frameWidth = image.width / frames;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(image, index * frameWidth, 0, frameWidth, image.height, 0, 0, width, height);
    this.ctx.globalAlpha = 1;
  }

  private drawInterface(): void {
    const { width, height } = this.ctx.canvas;
    this.ctx.fillStyle = COLORS.paper;
    this.ctx.fillRect(0, 0, width, height);
    for (const block of this.spec.ui) drawBlock(this.ctx, block, width, height);
    this.texture.needsUpdate = true;
  }
}
