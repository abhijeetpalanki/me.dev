export type Direction = "left" | "right" | "up" | "down";

/**
 * Something that runs on a device's screen. It draws to a plain 2D canvas, so each one can be read, and
 * tested, without knowing about the 3D around it. Coordinates are fractions of the screen, y down.
 */
export interface ScreenProgram {
  /** Moves time on. Returns true while something is still changing. */
  advance(seconds: number): boolean;
  draw(ctx: CanvasRenderingContext2D, width: number, height: number): void;
  tap?(x: number, y: number): void;
  swipe?(direction: Direction): void;
  /** Called when the device comes to the front, so a demo can start from the top. */
  start?(): void;
}

export const DISPLAY_FONT = '"Space Grotesk", "Inter", sans-serif';
export const TEXT_FONT = '"Inter", sans-serif';

export const fillRound = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  ctx.fill();
};

/** Fast out, soft landing, with a small overshoot. For things that pop into place. */
export const pop = (x: number): number => {
  const k = Math.min(1, Math.max(0, x)) - 1;
  return 1 + 2.2 * k * k * k + 1.2 * k * k;
};

export const easeOut = (x: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
