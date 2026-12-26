import type { DeviceId } from "./types";
import { ramp, STEP } from "./timeline";

export interface Placement {
  x: number;
  z: number;
  /** Turn around the vertical axis, in radians. */
  yaw: number;
  scale: number;
}

export interface Layout {
  /** Where each device stands. */
  standing: Record<DeviceId, Placement>;
  /** Where each device floats once it lies flat. */
  flat: Record<DeviceId, Placement>;
  /** How far screens and components rise while the cores meet, to clear the frame. */
  lift: number;
  /** Distance between the three layers. */
  gap: number;
}

const LANDSCAPE: Layout = {
  standing: {
    kiosk: { x: -2.35, z: -0.85, yaw: 0.3, scale: 1 },
    laptop: { x: 0.05, z: 0, yaw: 0.04, scale: 1 },
    phone: { x: 2.2, z: 0.35, yaw: -0.32, scale: 1 },
  },
  flat: {
    kiosk: { x: -2.75, z: 0, yaw: 0, scale: 1 },
    laptop: { x: 0, z: 0, yaw: 0, scale: 1 },
    phone: { x: 2.45, z: 0, yaw: 0, scale: 1 },
  },
  gap: 1.42,
  lift: 2.1,
};

// On a phone the row has to fit a narrow frame, so the devices overlap while standing and move closer
// to one size when flat. There is height to spare, so the layers can sit further apart.
const PORTRAIT: Layout = {
  standing: {
    kiosk: { x: -0.95, z: -1.25, yaw: 0.22, scale: 0.9 },
    laptop: { x: -0.05, z: 0, yaw: 0.06, scale: 0.92 },
    phone: { x: 1.2, z: 0.75, yaw: -0.22, scale: 0.86 },
  },
  flat: {
    kiosk: { x: -1.86, z: 0, yaw: 0, scale: 0.86 },
    laptop: { x: 0, z: 0, yaw: 0, scale: 0.72 },
    phone: { x: 1.72, z: 0, yaw: 0, scale: 1.04 },
  },
  gap: 2,
  lift: 3.6,
};

export const layoutFor = (aspect: number): Layout => (aspect >= 1 ? LANDSCAPE : PORTRAIT);

/** A camera described by what it should see, so one set of shots works at any window shape. */
export interface Shot {
  target: [x: number, y: number, z: number];
  /** Radians around the subject; 0 is straight on. */
  azimuth: number;
  /** Radians above the horizon. */
  elevation: number;
  /** Size of the area that has to stay in frame. */
  width: number;
  height: number;
}

interface Key {
  t: number;
  shot: Shot;
}

const LANDSCAPE_KEYS: readonly Key[] = [
  { t: 0, shot: { target: [0, 1.5, 0], azimuth: 0.16, elevation: 0.1, width: 6.4, height: 3.7 } },
  {
    t: 0.5,
    shot: { target: [0, 1.5, 0], azimuth: 0.02, elevation: 0.14, width: 6.2, height: 3.7 },
  },
  {
    t: 1.2,
    shot: { target: [0.08, 1.75, 0], azimuth: -0.36, elevation: 0.52, width: 8.6, height: 5.1 },
  },
  {
    t: 1.9,
    shot: { target: [0.08, 1.75, 0], azimuth: -0.24, elevation: 0.5, width: 8.6, height: 5.1 },
  },
  { t: 2.18, shot: { target: [0, 0.2, 0], azimuth: -0.1, elevation: 0.86, width: 4.6, height: 3 } },
  {
    t: 2.56,
    shot: { target: [0, 0.15, 0], azimuth: 0.04, elevation: 0.94, width: 3.7, height: 2.7 },
  },
  {
    t: 2.64,
    shot: { target: [0, 0.15, 0], azimuth: 0.05, elevation: 0.94, width: 3.7, height: 2.7 },
  },
  {
    t: 2.84,
    shot: { target: [-0.4, 1.7, 0], azimuth: 0.24, elevation: 0.46, width: 7.3, height: 5.2 },
  },
  {
    t: 2.9,
    shot: { target: [-0.4, 1.7, 0], azimuth: 0.24, elevation: 0.46, width: 7.3, height: 5.2 },
  },
];

const PORTRAIT_KEYS: readonly Key[] = [
  { t: 0, shot: { target: [0, 1.62, 0], azimuth: 0.12, elevation: 0.12, width: 4.1, height: 3.9 } },
  { t: 0.5, shot: { target: [0, 1.6, 0], azimuth: 0.02, elevation: 0.16, width: 4, height: 4 } },
  { t: 1.2, shot: { target: [0, 2.2, 0], azimuth: -0.3, elevation: 0.5, width: 5.6, height: 6.2 } },
  {
    t: 1.9,
    shot: { target: [0, 2.2, 0], azimuth: -0.16, elevation: 0.48, width: 5.6, height: 6.2 },
  },
  {
    t: 2.18,
    shot: { target: [0, 0.2, 0], azimuth: -0.08, elevation: 0.86, width: 3.6, height: 3 },
  },
  {
    t: 2.56,
    shot: { target: [0, 0.15, 0], azimuth: 0.03, elevation: 0.94, width: 3, height: 2.7 },
  },
  {
    t: 2.64,
    shot: { target: [0, 0.15, 0], azimuth: 0.03, elevation: 0.94, width: 3, height: 2.7 },
  },
  {
    t: 2.84,
    shot: { target: [0, 2.2, 0], azimuth: 0.14, elevation: 0.44, width: 5.6, height: 6.2 },
  },
  {
    t: 2.9,
    shot: { target: [0, 2.2, 0], azimuth: 0.14, elevation: 0.44, width: 5.6, height: 6.2 },
  },
];

/** Project steps in page order: which device each one plays on. */
export const PROJECT_DEVICES: readonly DeviceId[] = ["laptop", "phone", "kiosk", "laptop"];

/**
 * During the projects the devices take turns. The one that is playing stands on the mark, the others wait
 * behind it to the right, so the caption's side of the frame stays empty.
 */
const QUEUE: readonly Placement[] = [
  { x: 0, z: 0, yaw: 0.08, scale: 1 },
  { x: 2.95, z: -1.5, yaw: -0.24, scale: 1 },
  { x: 5.1, z: -2.9, yaw: -0.34, scale: 1 },
];
/** Order of the queue; each project moves it one place. */
const QUEUE_ORDER: readonly DeviceId[] = ["laptop", "phone", "kiosk"];

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

const blendPlacement = (a: Placement, b: Placement, k: number): Placement => ({
  x: mix(a.x, b.x, k),
  z: mix(a.z, b.z, k),
  yaw: mix(a.yaw, b.yaw, k),
  scale: mix(a.scale, b.scale, k),
});

const queuePlacement = (device: DeviceId, t: number): Placement => {
  const step = Math.min(Math.max(0, t - 3), PROJECT_DEVICES.length - 1);
  const turn = Math.floor(step);
  const k = ramp(step - turn, 0.78, 1);
  const slot = (QUEUE_ORDER.indexOf(device) - (turn % 3) + 3) % 3;
  const next = (slot + 2) % 3;
  const place = blendPlacement(QUEUE[slot], QUEUE[next], k);
  // Leaving the front, it swings wide behind the others instead of through them.
  if (slot === 0) place.z -= Math.sin(Math.PI * k) * 2.6;
  return place;
};

/** Where a device stands when it isn't lying flat. */
export const standingAt = (device: DeviceId, t: number, aspect: number): Placement => {
  const start = layoutFor(aspect).standing[device];
  if (t < 2.8) return start;
  return blendPlacement(start, queuePlacement(device, t), ramp(t, 2.86, 3.12));
};

/** The sections after the projects stand further along the same floor, far enough apart to stay out of view. */
export const PLACE_X = { experience: 13, skills: 26, contact: 39 } as const;

const closeUp = (device: DeviceId, aspect: number): Shot => {
  const portrait = aspect < 1;
  const size: Record<DeviceId, { x: number; y: number; width: number; height: number }> = {
    laptop: { x: portrait ? 0.18 : 0.28, y: 1, width: portrait ? 3.55 : 3.9, height: 2.6 },
    phone: { x: 0, y: 0.98, width: 2, height: portrait ? 2.2 : 2.5 },
    kiosk: { x: 0, y: 1.8, width: 2.3, height: 4.1 },
  };
  return {
    target: [size[device].x, size[device].y, 0],
    azimuth: -0.14,
    elevation: 0.13,
    width: size[device].width,
    height: size[device].height,
  };
};

/** Views of the last three sections, and how deep into the step each one holds. */
const sectionKeys = (aspect: number): Key[] => {
  const portrait = aspect < 1;
  const experience: Shot = {
    target: [PLACE_X.experience + 0.1, 1.55, 0.75],
    azimuth: -0.3,
    elevation: 0.54,
    width: 5.1,
    height: portrait ? 4.8 : 4.5,
  };
  const skills: Shot = {
    target: [PLACE_X.skills, 0.2, portrait ? 0.12 : 0],
    azimuth: -0.06,
    elevation: portrait ? 1.08 : 0.92,
    width: portrait ? 5.3 : 7.7,
    height: portrait ? 6.2 : 4.6,
  };
  const contact: Shot = {
    target: [PLACE_X.contact, 1.22, 0.3],
    azimuth: -0.26,
    elevation: portrait ? 0.55 : 0.42,
    width: 5.1,
    height: 3.8,
  };
  return [
    { t: STEP.experience + 0.12, shot: experience },
    { t: STEP.experience + 0.88, shot: experience },
    { t: STEP.skills + 0.12, shot: skills },
    { t: STEP.skills + 0.88, shot: skills },
    { t: STEP.contact + 0.12, shot: contact },
  ];
};

export const blendShots = (a: Shot, b: Shot, k: number): Shot => ({
  target: [
    mix(a.target[0], b.target[0], k),
    mix(a.target[1], b.target[1], k),
    mix(a.target[2], b.target[2], k),
  ],
  azimuth: mix(a.azimuth, b.azimuth, k),
  elevation: mix(a.elevation, b.elevation, k),
  width: mix(a.width, b.width, k),
  height: mix(a.height, b.height, k),
});

export const shotAt = (t: number, aspect: number): Shot => {
  const keys: Key[] = [...(aspect >= 1 ? LANDSCAPE_KEYS : PORTRAIT_KEYS)];
  PROJECT_DEVICES.forEach((device, i) => {
    const shot = closeUp(device, aspect);
    keys.push(
      { t: 3.12 + i, shot },
      { t: (i === PROJECT_DEVICES.length - 1 ? 3.87 : 3.8) + i, shot },
    );
  });
  keys.push(...sectionKeys(aspect));

  const next = keys.findIndex((key) => key.t > t);
  if (next === -1) return keys[keys.length - 1].shot;
  if (next === 0) return keys[0].shot;
  const from = keys[next - 1];
  const to = keys[next];
  return blendShots(from.shot, to.shot, ramp(t, from.t, to.t));
};
