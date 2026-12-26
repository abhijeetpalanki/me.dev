// The site's own colors: near-black, warm whites, and the amber from the link preview.
// Amber means "core" everywhere in the scene and is used for nothing else.
export const COLORS = {
  ground: "#111111",
  paper: "#eceae4",
  card: "#ffffff",
  ink: "#1b1b1d",
  line: "#c9c6bd",
  media: "#b9b6ae",
  amber: "#ffc24a",
  ember: "#ff9a1f",
  aluminium: "#a3a6ab",
  graphite: "#3a3c40",
  porcelain: "#cfccc4",
  tray: "#26272a",
} as const;

/** What a change in the core can turn the buttons. */
export const UPDATE_COLORS = [
  { name: "coral", hex: "#f2604c" },
  { name: "teal", hex: "#12a594" },
  { name: "violet", hex: "#7c5ce0" },
  { name: "blue", hex: "#2f7bf0" },
] as const;

/** Shirty's colors. The first one is how the shirt was recorded. */
export const SHIRT_COLORS = [
  { name: "Mustard", hex: "#d8b04a" },
  { name: "Coral", hex: "#ef6a5a" },
  { name: "Teal", hex: "#2fb5a6" },
  { name: "Violet", hex: "#8d6ae0" },
  { name: "Chalk", hex: "#e9e6de" },
] as const;
