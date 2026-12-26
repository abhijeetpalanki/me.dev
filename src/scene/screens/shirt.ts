import { SHIRT_COLORS } from "../palette";
import type { ScreenProgram } from "./program";

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * Shirty's shirt, recolored live. The recording is split once into the page and the shirt's own shading,
 * then every frame the shading is tinted with a color that eases toward the chosen one, as in the app.
 */
export class ShirtProgram implements ScreenProgram {
  private readonly page: HTMLCanvasElement;
  private readonly shading: HTMLCanvasElement;
  private readonly tinted: HTMLCanvasElement;
  private readonly onColor: (index: number) => void;
  private index = 0;
  private color = channels(SHIRT_COLORS[0].hex);
  private wait: number | null = null;

  constructor(
    image: CanvasImageSource & { width: number; height: number },
    onColor: (index: number) => void,
  ) {
    this.onColor = onColor;
    const { width, height } = image;
    const make = (): HTMLCanvasElement => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      return canvas;
    };
    this.page = make();
    this.shading = make();
    this.tinted = make();

    const page = this.page.getContext("2d", { willReadFrequently: true });
    const shading = this.shading.getContext("2d");
    if (!page || !shading) throw new Error("This browser can't draw to a 2D canvas.");
    page.drawImage(image, 0, 0);
    const source = page.getImageData(0, 0, width, height);
    const cut = shading.createImageData(width, height);
    for (let i = 0; i < source.data.length; i += 4) {
      const [r, g, b] = [source.data[i], source.data[i + 1], source.data[i + 2]];
      const x = (i / 4) % width;
      // The shirt is the only strongly yellow thing on the right half of the page.
      const yellow = x > width * 0.5 ? Math.min(1, Math.max(0, (Math.min(r, g) - b - 14) / 34)) : 0;
      if (yellow === 0) continue;
      const light = Math.min(255, (r / 216) * 255);
      cut.data[i] = light;
      cut.data[i + 1] = light;
      cut.data[i + 2] = light;
      cut.data[i + 3] = yellow * 255;
    }
    shading.putImageData(cut, 0, 0);
  }

  start(): void {
    this.wait = 1.2;
  }

  choose(index: number): void {
    this.wait = null;
    this.index = index;
    this.onColor(index);
  }

  tap(): void {
    this.choose((this.index + 1) % SHIRT_COLORS.length);
  }

  advance(seconds: number): boolean {
    if (this.wait !== null) {
      this.wait -= seconds;
      if (this.wait <= 0) this.choose((this.index + 1) % SHIRT_COLORS.length);
    }
    const target = channels(SHIRT_COLORS[this.index].hex);
    const k = 1 - Math.exp(-seconds / 0.18);
    const far = target.some((value, i) => Math.abs(value - this.color[i]) > 0.6);
    this.color = far ? this.color.map((value, i) => value + (target[i] - value) * k) : target;
    return far || this.wait !== null;
  }

  draw(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const tint = this.tinted.getContext("2d");
    if (tint) {
      const { width: w, height: h } = this.tinted;
      tint.globalCompositeOperation = "copy";
      tint.drawImage(this.shading, 0, 0);
      tint.globalCompositeOperation = "multiply";
      tint.fillStyle = `rgb(${this.color.map(Math.round).join(",")})`;
      tint.fillRect(0, 0, w, h);
      // Multiply also fills the empty area, so cut the shirt's outline back out.
      tint.globalCompositeOperation = "destination-in";
      tint.drawImage(this.shading, 0, 0);
    }
    ctx.drawImage(this.page, 0, 0, width, height);
    ctx.drawImage(this.tinted, 0, 0, width, height);
  }
}
