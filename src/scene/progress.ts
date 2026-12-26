import { clamp01 } from "./timeline";

export interface StepBox {
  top: number;
  height: number;
}

/** Turns a scroll position into story time: the step you are in, plus how far through it you are. */
export const progressAt = (scrollY: number, steps: readonly StepBox[]): number => {
  if (steps.length === 0 || scrollY <= steps[0].top) return 0;
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const { top, height } = steps[i];
    if (scrollY >= top) return i + (height > 0 ? clamp01((scrollY - top) / height) : 0);
  }
  return 0;
};

/** How visible step `index` is at time `t`. Captions cross-fade at each boundary. */
export const captionOpacity = (t: number, index: number, last: number): number => {
  const enter = index === 0 ? 1 : clamp01((t - (index - 0.02)) / 0.09);
  // The opening clears out early, so the devices have the stage to themselves when they lift off.
  const leaveAt = index === 0 ? 0.42 : 0.88;
  const leave = index === last ? 1 : 1 - clamp01((t - (index + leaveAt)) / 0.1);
  return Math.min(enter, leave);
};
