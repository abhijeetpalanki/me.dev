import type { DeviceId } from "./types";

/**
 * The whole story as a pure function of scroll.
 *
 * `t` counts steps: 0 is the opening, 1 "come apart", 2 "merge", then one step per project, then
 * experience, skills and contact.
 * 2.5 means halfway through the merge step. Nothing here knows about Three.js or the DOM, so
 * the choreography can be read, tuned and unit tested on its own.
 */
export const STEP = {
  open: 0,
  apart: 1,
  merge: 2,
  projects: 3,
  experience: 7,
  skills: 8,
  contact: 9,
  end: 10,
} as const;

export interface CorePose {
  /** 0 inside its device, 1 in its slot in the finished mark. */
  travel: number;
  /** Extra height on the way, 0 to 1. Lets the phone's piece drop in from above. */
  arc: number;
}

export interface StoryPose {
  /** 0 standing up, 1 lying flat with the screen facing up. */
  tilt: number;
  /** 0 assembled, 1 screen, components and core fully separated. */
  apart: number;
  /** 0 to 1: screens and components rise out of the way while the cores meet. */
  lift: number;
  cores: Record<DeviceId, CorePose>;
  /** A short spike at the instant the last piece lands. */
  pulse: number;
  /** 0 to 1: how much the finished core is running. */
  energy: number;
  /** 0 to 1: how far the light has travelled from the core up to the screens. */
  link: number;
  /** 0 to 1: the finished core settles on the floor as the stage the devices stand on. */
  stage: number;
  /** 0 to 1: how much of the room light is on. Low during the merge so the core carries the scene. */
  room: number;
  /** 0 to 1: how lit the screens are, before the wake-up is applied. */
  screens: number;
}

export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Eased 0 to 1 as `t` goes from `start` to `end`. */
export const ramp = (t: number, start: number, end: number): number => {
  const x = clamp01((t - start) / (end - start));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** Like ramp, but arrives fast and stops dead, for parts that click into place. */
const snap = (t: number, start: number, end: number): number => {
  const x = clamp01((t - start) / (end - start));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
};

/** Rises to 1 at `peak` and falls back to 0. */
const spike = (t: number, start: number, peak: number, end: number): number =>
  t <= peak ? ramp(t, start, peak) : 1 - ramp(t, peak, end);

/** During the merge the words wait for the devices to pass: the first line in between, the rest after. */
export const MERGE_WORDS = { first: 2.27, firstEnd: 2.64, rest: 2.79 } as const;

/** The last piece lands here. Everything after it is a consequence. */
export const LOCK = 2.56;

export const poseAt = (t: number): StoryPose => {
  const rejoin = ramp(t, 2.86, 3.08);
  const phoneTravel = snap(t, 2.32, LOCK);

  return {
    tilt: ramp(t, 0.5, 1.12) - ramp(t, 2.9, 3.14),
    apart: ramp(t, 0.72, 1.38) - rejoin,
    lift: ramp(t, 1.94, 2.16) - ramp(t, LOCK + 0.02, 2.74),
    cores: {
      laptop: { travel: snap(t, 2.02, 2.24), arc: 0 },
      kiosk: { travel: snap(t, 2.14, 2.38), arc: 0 },
      phone: { travel: phoneTravel, arc: Math.sin(Math.PI * Math.pow(phoneTravel, 0.75)) },
    },
    pulse: spike(t, LOCK - 0.03, LOCK + 0.015, LOCK + 0.18),
    energy: ramp(t, LOCK - 0.02, LOCK + 0.06),
    link: ramp(t, LOCK + 0.05, 2.76) - ramp(t, 2.86, 2.98),
    stage: ramp(t, 2.86, 3.12),
    room: 1 - 0.72 * (ramp(t, 1.9, 2.1) - ramp(t, 2.62, 2.8)),
    screens: 1 - 0.9 * (ramp(t, 1.9, 2.08) - ramp(t, 2.68, 2.8)),
  };
};

/**
 * Scroll and story don't run at the same speed. Once the core is wired up the story holds still for a
 * quarter of its step, so there is time to press it, then moves on. `raw` and the result both count steps.
 */
export const pace = (raw: number): number => {
  const start: number = STEP.merge;
  const f = raw - start;
  if (f <= 0 || f >= 1) return raw;
  if (f < 0.66) return start + (f / 0.66) * 0.85;
  if (f < 0.9) return start + 0.85;
  return start + 0.85 + ((f - 0.9) / 0.1) * 0.15;
};

/** The part of the experience step in which the drawers take turns. */
const JOBS = { start: 0.1, end: 0.84 } as const;

/** Which job is open at time `t`, or -1 outside the step. */
export const jobAt = (t: number, count: number): number => {
  const f = t - STEP.experience;
  if (f < -0.04 || f > 1) return -1;
  const x = clamp01((f - JOBS.start) / (JOBS.end - JOBS.start));
  return Math.min(count - 1, Math.floor(x * count));
};

/** The middle of a job's share of the scroll, as a fraction of the step. Picking a job goes there. */
export const jobPosition = (index: number, count: number): number =>
  JOBS.start + ((index + 0.5) / count) * (JOBS.end - JOBS.start);
