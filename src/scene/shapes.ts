import { BufferAttribute, ExtrudeGeometry, Shape, ShapeGeometry } from "three";

const roundedRect = (width: number, height: number, radius: number): Shape => {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w, h);
  const s = new Shape();
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false);
  s.lineTo(w, h - r);
  s.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
  s.lineTo(-w + r, h);
  s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-w, -h + r);
  s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};

/** A box with rounded corners and a fine chamfer that catches the light. Centered on the origin. */
export const slab = (
  width: number,
  height: number,
  depth: number,
  radius: number,
  chamfer = Math.min(0.014, depth / 4),
): ExtrudeGeometry => {
  const geometry = new ExtrudeGeometry(roundedRect(width, height, radius), {
    depth: depth - chamfer * 2,
    curveSegments: 6,
    bevelEnabled: true,
    bevelThickness: chamfer,
    bevelSize: chamfer,
    bevelOffset: -chamfer,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -depth / 2 + chamfer);
  return geometry;
};

/** A flat rounded rectangle whose texture coordinates run 0 to 1 across it. */
export const panel = (width: number, height: number, radius: number): ShapeGeometry => {
  const geometry = new ShapeGeometry(roundedRect(width, height, radius), 8);
  const position = geometry.getAttribute("position");
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    uv[i * 2] = position.getX(i) / width + 0.5;
    uv[i * 2 + 1] = position.getY(i) / height + 0.5;
  }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  return geometry;
};
