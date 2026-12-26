export type DeviceId = "kiosk" | "laptop" | "phone";

/** "lite" is what phones get: smaller shadow map, fewer pixels, simpler reflections. */
export type Quality = "full" | "lite";

/** One rectangle of a device's interface, in fractions of the screen (0 to 1, y pointing down). */
export interface UiBlock {
  kind: "bar" | "media" | "card" | "panel" | "button";
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DeviceSpec {
  id: DeviceId;
  /** Panel size in scene units. */
  width: number;
  height: number;
  depth: number;
  /** Frame around the screen. */
  bezel: number;
  radius: number;
  /** Drawn on the screen and, block for block, built in 3D in the components layer. */
  ui: readonly UiBlock[];
}

export interface ProjectReel {
  device: DeviceId;
  /** Horizontal strip of equally wide frames. */
  src: string;
  frames: number;
}

export interface LabelPosition {
  x: number;
  y: number;
  visible: boolean;
}

export type LayerLabels = Record<"screen" | "components" | "core", LabelPosition>;
