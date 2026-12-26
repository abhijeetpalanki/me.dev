import { CanvasTexture, SRGBColorSpace } from "three";
import type { DeviceSpec } from "../types";
import type { ScreenProgram } from "./program";

/** A device's display: a canvas texture that whichever program is running draws to. */
export class DeviceScreen {
  readonly texture: CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private program: ScreenProgram;
  private dirty = true;

  constructor(spec: DeviceSpec, longEdge: number, program: ScreenProgram) {
    const w = spec.width - spec.bezel * 2;
    const h = spec.height - spec.bezel * 2;
    const scale = longEdge / Math.max(w, h);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser can't draw to a 2D canvas.");

    this.ctx = ctx;
    this.program = program;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 8;
  }

  get running(): ScreenProgram {
    return this.program;
  }

  run(program: ScreenProgram): void {
    if (program === this.program) return;
    this.program = program;
    this.dirty = true;
    program.start?.();
  }

  /** Something outside changed what the program would draw. */
  refresh(): void {
    this.dirty = true;
  }

  /** Returns true while the screen is still changing. */
  advance(seconds: number): boolean {
    const moving = this.program.advance(seconds);
    if (moving || this.dirty) {
      const { width, height } = this.ctx.canvas;
      this.ctx.save();
      this.program.draw(this.ctx, width, height);
      this.ctx.restore();
      this.texture.needsUpdate = true;
      this.dirty = false;
    }
    return moving;
  }

  dispose(): void {
    this.texture.dispose();
  }
}
