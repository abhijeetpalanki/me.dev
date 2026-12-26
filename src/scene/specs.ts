import type { DeviceId, DeviceSpec, UiBlock } from "./types";

const cards = (
  columns: number,
  rows: number,
  area: { x: number; y: number; w: number; h: number; gap: number },
): UiBlock[] => {
  const w = (area.w - area.gap * (columns - 1)) / columns;
  const h = (area.h - area.gap * (rows - 1)) / rows;
  return Array.from({ length: columns * rows }, (_, i) => ({
    kind: "card" as const,
    x: area.x + (i % columns) * (w + area.gap),
    y: area.y + Math.floor(i / columns) * (h + area.gap),
    w,
    h,
  }));
};

// The same five kinds of block on every device, arranged for its shape. That is the point of the story:
// the parts repeat, only the layout changes.
export const DEVICES: Record<DeviceId, DeviceSpec> = {
  kiosk: {
    id: "kiosk",
    width: 1.55,
    height: 2.7,
    depth: 0.16,
    bezel: 0.09,
    radius: 0.1,
    ui: [
      { kind: "bar", x: 0, y: 0, w: 1, h: 0.075 },
      { kind: "media", x: 0.06, y: 0.11, w: 0.88, h: 0.27 },
      ...cards(2, 2, { x: 0.06, y: 0.41, w: 0.88, h: 0.36, gap: 0.035 }),
      { kind: "panel", x: 0.06, y: 0.805, w: 0.52, h: 0.135 },
      { kind: "button", x: 0.62, y: 0.805, w: 0.32, h: 0.135 },
    ],
  },
  laptop: {
    id: "laptop",
    width: 2.9,
    height: 1.86,
    depth: 0.08,
    bezel: 0.07,
    radius: 0.09,
    ui: [
      { kind: "bar", x: 0, y: 0, w: 1, h: 0.1 },
      { kind: "media", x: 0.04, y: 0.16, w: 0.58, h: 0.4 },
      ...cards(3, 1, { x: 0.04, y: 0.62, w: 0.58, h: 0.31, gap: 0.025 }),
      { kind: "panel", x: 0.66, y: 0.16, w: 0.3, h: 0.6 },
      { kind: "button", x: 0.66, y: 0.81, w: 0.3, h: 0.12 },
    ],
  },
  phone: {
    id: "phone",
    width: 0.9,
    height: 1.82,
    depth: 0.1,
    bezel: 0.045,
    radius: 0.15,
    ui: [
      { kind: "bar", x: 0, y: 0, w: 1, h: 0.085 },
      { kind: "media", x: 0.07, y: 0.12, w: 0.86, h: 0.25 },
      ...cards(2, 2, { x: 0.07, y: 0.4, w: 0.86, h: 0.42, gap: 0.04 }),
      { kind: "button", x: 0.07, y: 0.865, w: 0.86, h: 0.085 },
    ],
  },
};

export const DEVICE_IDS: readonly DeviceId[] = ["kiosk", "laptop", "phone"];
