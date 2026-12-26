import { clamp01, STEP } from "./timeline";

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

/**
 * How far into its step each caption starts to leave. Always before the scene moves on, because the next
 * thing to come in, or the last one to go, may cross the place where the words are.
 */
const leaveAt = (index: number): number => {
  // The opening clears out early, so the devices have the stage to themselves when they lift off.
  if (index === STEP.open) return 0.42;
  if (index < STEP.projects) return 0.88;
  return index < STEP.experience ? 0.78 : 0.84;
};

/** How visible step `index` is at time `t`. Captions fade out, the scene moves, and the next one fades in. */
export const captionOpacity = (t: number, index: number, last: number): number => {
  const enter =
    index === 0 ? 1 : clamp01((t - (index + (index < STEP.experience ? 0.05 : 0.07))) / 0.08);
  const leave = index === last ? 1 : 1 - clamp01((t - (index + leaveAt(index))) / 0.08);
  return Math.min(enter, leave);
};
