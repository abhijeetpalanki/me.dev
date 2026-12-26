import { easeOut, type ScreenProgram } from "./program";

const SLIDE_SECONDS = 0.55;
const AUTO_SECONDS = 1.7;

/** Pages of a real site, recorded side by side in one image. It scrolls between them like the site does. */
export class PagesProgram implements ScreenProgram {
  private readonly image: CanvasImageSource & { width: number; height: number };
  private readonly count: number;
  private readonly onPage: (page: number) => void;
  private page = 0;
  private previous = 0;
  private slide = SLIDE_SECONDS;
  /** Seconds until it moves on by itself. Stops at the last page, or at the first touch. */
  private auto: number | null = AUTO_SECONDS;

  constructor(
    image: CanvasImageSource & { width: number; height: number },
    count: number,
    onPage: (page: number) => void,
  ) {
    this.image = image;
    this.count = count;
    this.onPage = onPage;
  }

  start(): void {
    this.auto = AUTO_SECONDS;
    this.show(0);
  }

  goTo(page: number): void {
    this.auto = null;
    this.show(page);
  }

  tap(): void {
    this.goTo((this.page + 1) % this.count);
  }

  advance(seconds: number): boolean {
    if (this.auto !== null) {
      this.auto -= seconds;
      if (this.auto <= 0) {
        const next = this.page + 1;
        this.auto = next < this.count - 1 ? AUTO_SECONDS : null;
        if (next < this.count) this.show(next);
      }
    }
    if (this.slide < SLIDE_SECONDS) {
      this.slide = Math.min(SLIDE_SECONDS, this.slide + seconds);
      return true;
    }
    return this.auto !== null;
  }

  draw(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const k = easeOut(this.slide / SLIDE_SECONDS);
    const direction = this.page >= this.previous ? 1 : -1;
    if (k < 1) this.drawPage(ctx, this.previous, -direction * k * height, width, height);
    this.drawPage(ctx, this.page, direction * (1 - k) * height, width, height);
  }

  private show(page: number): void {
    if (page !== this.page) {
      this.previous = this.page;
      this.page = page;
      this.slide = 0;
    }
    this.onPage(page);
  }

  private drawPage(
    ctx: CanvasRenderingContext2D,
    page: number,
    top: number,
    width: number,
    height: number,
  ): void {
    const w = this.image.width / this.count;
    ctx.drawImage(this.image, page * w, 0, w, this.image.height, 0, top, width, height);
  }
}
