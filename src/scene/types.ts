export type DeviceId = "kiosk" | "laptop" | "phone";

/** "lite" is what phones get: smaller shadow map, fewer pixels, simpler reflections. */
export type Quality = "full" | "lite";

export type BlockKind = "bar" | "media" | "card" | "panel" | "button";

export type Layer = "screen" | "components" | "core";

/** One rectangle of a device's interface, in fractions of the screen (0 to 1, y pointing down). */
export interface UiBlock {
  kind: BlockKind;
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

/** Pictures the project screens are built from. */
export interface SceneImages {
  sponsorRadar: string;
  shirty: string;
}

/** Things that happen in the scene and the page wants to know about. */
export type SceneEvent =
  | { type: "awake" }
  | { type: "kind"; kind: BlockKind | null }
  | { type: "layer"; layer: Layer | null }
  | { type: "updated"; color: string }
  | { type: "page"; page: number }
  | { type: "puzzle"; message: string }
  | { type: "score"; score: number; over: boolean }
  | { type: "shirt"; index: number }
  | { type: "job"; index: number }
  | { type: "skill"; name: string }
  | { type: "contact"; id: string };

export interface LabelPosition {
  x: number;
  y: number;
  visible: boolean;
}

export type LayerLabels = Record<Layer, LabelPosition>;

// The sections after the projects. The page passes its own content in, so the words live in one place.

export interface SceneJob {
  name: string;
  years: string;
  /** In years. It sets the height of the drawer. */
  length: number;
  /** One entry per person; true for the ones shown in amber. */
  team: readonly boolean[];
  savings: readonly { what: string; percent: number }[];
  /** Printed plates, for a drawer with nothing to count. */
  plates: readonly string[];
}

export interface SceneSkill {
  name: string;
  /** Which group it belongs to, as a number. */
  area: number;
}

export interface ScenePlace {
  id: string;
  short: string;
}

export interface SceneContact {
  id: string;
  name: string;
}

export interface SceneContent {
  jobs: readonly SceneJob[];
  skills: readonly SceneSkill[];
  places: readonly ScenePlace[];
  contacts: readonly SceneContact[];
}

/** A box in CSS pixels, from the top left of the window. */
export interface MenuItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The part of the window a step's text leaves free, in CSS pixels. The scene fits itself into it. */
export interface Room {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
