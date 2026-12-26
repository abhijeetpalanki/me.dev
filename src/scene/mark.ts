import { ExtrudeGeometry, Path, Shape } from "three";
import type { DeviceId } from "./types";

/**
 * The AP logo, traced from ap-mark-watermark.webp (982 by 900 px, y pointing down).
 *
 * It is three separate white pieces with an A and a P running between them, and there are three
 * devices. Each device carries one piece, so when the cores meet they make the logo.
 */
const LOGO = { width: 982, height: 900 } as const;

/** Width of the finished mark in scene units. */
export const MARK_WIDTH = 2.6;
export const MARK_DEPTH = 0.22;
const UNIT = MARK_WIDTH / LOGO.width;
export const MARK_HEIGHT = LOGO.height * UNIT;

const px = (x: number): number => (x - LOGO.width / 2) * UNIT;
const py = (y: number): number => (LOGO.height / 2 - y) * UNIT;

const BOWL = { x: px(508), y: py(496), outer: 160 * UNIT, inner: 80 * UNIT } as const;

/** Apex, right side and the band around the P. */
const laptopPiece = (): Shape => {
  const s = new Shape();
  s.moveTo(px(418), py(576));
  s.lineTo(px(150), py(576));
  s.lineTo(px(452), py(26));
  s.quadraticCurveTo(px(466), py(1), px(491), py(1));
  s.quadraticCurveTo(px(517), py(1), px(531), py(26));
  s.lineTo(px(976), py(838));
  s.bezierCurveTo(px(990), py(868), px(972), py(899), px(938), py(899));
  s.lineTo(px(498), py(899));
  s.lineTo(px(498), py(656));
  s.lineTo(BOWL.x, py(656));
  s.absarc(BOWL.x, BOWL.y, BOWL.outer, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(px(418), py(336));
  s.closePath();
  return s;
};

/** The foot of the A, bottom left. */
const kioskPiece = (): Shape => {
  const s = new Shape();
  s.moveTo(px(105), py(658));
  s.lineTo(px(418), py(658));
  s.lineTo(px(418), py(899));
  s.lineTo(px(42), py(899));
  s.bezierCurveTo(px(8), py(899), px(-9), py(868), px(7), py(834));
  s.closePath();
  return s;
};

/** The inside of the P. */
const phonePiece = (): Shape => {
  const s = new Shape();
  s.moveTo(px(498), py(576));
  s.lineTo(BOWL.x, py(576));
  s.absarc(BOWL.x, BOWL.y, BOWL.inner, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(px(498), py(416));
  s.closePath();
  return s;
};

const OUTLINES: Record<DeviceId, () => Shape> = {
  kiosk: kioskPiece,
  laptop: laptopPiece,
  phone: phonePiece,
};

export interface MarkPiece {
  /** Centered on its own middle, so it can sit in a device and spin around itself. */
  geometry: ExtrudeGeometry;
  /** Where that middle belongs in the finished mark. */
  slot: { x: number; y: number };
}

export const createMarkPiece = (id: DeviceId): MarkPiece => {
  const bevel = 0.018;
  const geometry = new ExtrudeGeometry(OUTLINES[id](), {
    depth: MARK_DEPTH - bevel * 2,
    curveSegments: 20,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
  });
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const slot = box
    ? { x: (box.min.x + box.max.x) / 2, y: (box.min.y + box.max.y) / 2 }
    : { x: 0, y: 0 };
  // Base at z = 0, so a piece lying flat rests on the floor.
  geometry.translate(-slot.x, -slot.y, bevel);
  return { geometry, slot };
};

/** The full triangle, slightly inset. It lights up underneath and shows through the A and the P. */
export const createMarkSilhouette = (): Shape => {
  const s = new Shape();
  s.moveTo(px(491), py(24));
  s.lineTo(px(952), py(886));
  s.lineTo(px(30), py(886));
  s.closePath();
  return s;
};

/** A thin outline of the mark for canvas drawing, in logo pixels. */
export const drawMark = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
): void => {
  const scale = height / LOGO.height / UNIT;
  ctx.save();
  ctx.translate(x + (LOGO.width / LOGO.height) * height * 0.5, y + height / 2);
  ctx.scale(scale, -scale);
  for (const outline of Object.values(OUTLINES)) {
    const points: Path = outline();
    ctx.beginPath();
    points.getPoints(12).forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
};
