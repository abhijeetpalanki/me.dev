// The line drawings behind "How I built it": one for every step that a project tells, in the same order.
// A drawing is kept as a picture in which red says how much ink is there, green when the pen comes by, and blue whether it is ivory in place of gold.
export const WIDE = 1024, HIGH = 640;
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

/** A pen that notes down what it draws, so that it can all be timed afterwards. */
function pen() {
  const strokes = [], P = {
    ink: 0, wide: 7,
    line(points, { closed = false, wide = P.wide, ink = P.ink, dash = 0 } = {}) { const pts = closed ? [...points, points[0]] : points; let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); strokes.push({ pts, wide, ink, dash, l }); },
    curve(f, n = 40, o) { P.line(Array.from({ length: n + 1 }, (_, i) => f(i / n)), o); },
    ring(x, y, r, o = {}) { const { from = -Math.PI / 2, turn = TAU, ...rest } = o; P.curve((t) => [x + Math.cos(from + turn * t) * r, y + Math.sin(from + turn * t) * r], Math.max(16, Math.round(r / 2)), rest); },
    box(x, y, w, h, r = 12, o) { const pts = []; for (const [cx, cy, a] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]]) for (let i = 0; i <= 6; i++) { const t = ((a + i * 15) * Math.PI) / 180; pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } P.line(pts, { ...o, closed: true }); },
    dot(x, y, r, ink = P.ink) { strokes.push({ dot: [x, y, r], ink, l: r * 2 }); },
    tick(x, y, s, o) { P.line([[x - s, y + s * 0.05], [x - s * 0.25, y + s * 0.75], [x + s, y - s * 0.75]], o); },
    cross(x, y, s, o) { P.line([[x - s, y - s], [x + s, y + s]], o); P.line([[x + s, y - s], [x - s, y + s]], o); },
    arrow(x0, y0, x1, y1, o = {}) { const a = Math.atan2(y1 - y0, x1 - x0), s = o.head ?? 20; P.line([[x0, y0], [x1, y1]], o); P.line([[x1 - Math.cos(a - 0.6) * s, y1 - Math.sin(a - 0.6) * s], [x1, y1], [x1 - Math.cos(a + 0.6) * s, y1 - Math.sin(a + 0.6) * s]], { ...o, dash: 0 }); },
    word(text, x, y, size, ink = P.ink) { strokes.push({ word: [text, x, y, size], ink, l: 60 }); },
    /** Everything drawn in here is drawn at the same time. */
    together(...parts) { const from = strokes.length, group = {}; let most = 0; for (const f of parts) { const a = strokes.length; f(); let l = 0; for (const s of strokes.slice(a)) { s.at = l; l += s.l; } most = Math.max(most, l); } for (const s of strokes.slice(from)) s.group = group; group.l = most; },
  };
  return { P, strokes };
}

const phone = (P, x, y, w = 190, h = 380) => { P.box(x, y, w, h, 26); P.line([[x + w * 0.38, y + 22], [x + w * 0.62, y + 22]], { wide: 6 }); };
/** Five small puzzles in a column, the same wherever they are. */
const MARKS = [3, 5, 4, 2, 6];
const puzzles = (P, x, y, w, gap, done) => { for (let i = 0; i < 5; i++) { const at = y + i * gap; for (let k = 0; k < 3; k++) P.box(x + (k * w) / 3, at, w / 3 - 9, 30, 6, { wide: 4.5, ink: k * 2 < MARKS[i] ? 1 : 0 }); if (done) P.tick(x + w + 14, at + 15, 11, { wide: 6 }); } };
const book = (P, x, y, w, h) => { P.curve((t) => [x - w * t, y - 26 * Math.sin(Math.PI * t) - 4 * t], 24); P.line([[x - w, y - 4], [x - w, y + h - 4]]); P.curve((t) => [x - w * (1 - t), y + h - 4 - 26 * Math.sin(Math.PI * t) + 4 * t], 24); P.line([[x, y + h], [x, y]]); P.curve((t) => [x + w * t, y - 26 * Math.sin(Math.PI * t) - 4 * t], 24); P.line([[x + w, y - 4], [x + w, y + h - 4]]); P.curve((t) => [x + w * (1 - t), y + h - 4 - 26 * Math.sin(Math.PI * t) + 4 * t], 24); };
const hills = (P, x, y, w, o) => P.line([[0, 0], [0.2, -0.3], [0.3, -0.18], [0.52, -0.52], [0.68, -0.24], [0.78, -0.34], [1, 0]].map(([a, b]) => [x + a * w, y + b * w]), o);
const moon = (P, x, y, r, o) => { P.curve((t) => { const a = -2.2 + t * 4.4; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }, 30, o); P.curve((t) => [x + r * (-0.5885 + 0.86 * Math.sin(Math.PI * t)), y + r * 0.8085 * Math.cos(Math.PI * t)], 30, o); };
const sun = (P, x, y, r, o) => { P.ring(x, y, r, o); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; P.line([[x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4], [x + Math.cos(a) * r * 1.85, y + Math.sin(a) * r * 1.85]], o); } };
/** A page of text in four paragraphs. One of them is being read. */
const page = (P, x, y, w, h, read) => { P.box(x, y, w, h, 14); const n = 4, room = (h - 50) / n; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P.line([[x + 34, y + 44 + i * room + k * 22], [x + 34 + (w - 68) * (k === 2 ? 0.6 : 1), y + 44 + i * room + k * 22]], { wide: i === read ? 9 : 4.5, ink: i === read ? 1 : 0 }); return [x + w, y + 66 + read * room]; };
const boards = (P, x, y, cols, rows, gap, size, broken = -1) => P.together(...Array.from({ length: rows }, (_, r) => () => { for (let c = 0; c < cols; c++) { const a = x + c * gap, b = y + r * gap; if (r * cols + c === broken) P.cross(a + size / 2, b + size / 2, size * 0.42, { wide: 7, ink: 1 }); else P.box(a, b, size, size, 5, { wide: 3.5 }); } }));
const sheet = (P, x, y, w, h, lines = 4) => { const f = w * 0.24; P.line([[x + w - f, y], [x, y], [x, y + h], [x + w, y + h], [x + w, y + f], [x + w - f, y], [x + w - f, y + f], [x + w, y + f]]); for (let i = 0; i < lines; i++) P.line([[x + w * 0.18, y + h * 0.36 + i * h * 0.14], [x + w * (i % 2 ? 0.66 : 0.82), y + h * 0.36 + i * h * 0.14]], { wide: 5, ink: 1 }); };
/** Books side by side on a board. One of them can be in the other ink. */
const shelf = (P, x, y, n, gap, h, lit) => { for (let i = 0; i < n; i++) { const t = h - ((i * 7) % 4) * 7; P.box(x + i * gap, y - t, gap - 8, t, 4, { wide: 5, ink: i === lit ? 1 : 0 }); } P.line([[x - 8, y + 8], [x + n * gap, y + 8]], { wide: 7 }); };
/** A bookmark that hangs over the left edge of a page, at a line. */
const ribbon = (P, x, y) => P.line([[x + 12, y - 17], [x - 44, y - 17], [x - 26, y], [x - 44, y + 17], [x + 12, y + 17]], { ink: 1, wide: 9 });

const DRAW = {
  // Sumday: the same five for everyone / a date becomes five, and each is solved first / only a phone, nothing behind it
  0: [
    (P) => { P.together(() => { phone(P, 210, 130); puzzles(P, 238, 196, 110, 57, true); }, () => { phone(P, 624, 130); puzzles(P, 652, 196, 110, 57, true); }); P.line([[482, 300], [542, 300]], { wide: 10, ink: 1 }); P.line([[482, 334], [542, 334]], { wide: 10, ink: 1 }); },
    (P) => { P.box(110, 180, 250, 270, 20); P.line([[110, 252], [360, 252]]); P.line([[175, 150], [175, 208]], { wide: 9 }); P.line([[295, 150], [295, 208]], { wide: 9 }); P.word("28", 235, 358, 128, 1); P.arrow(410, 320, 530, 320); puzzles(P, 590, 168, 150, 66, false); P.ring(830, 290, 66, { ink: 1, wide: 9 }); P.line([[877, 338], [936, 400]], { ink: 1, wide: 14 }); P.tick(830, 290, 30, { ink: 1, wide: 9 }); },
    (P) => { phone(P, 220, 120, 200, 400); puzzles(P, 252, 190, 118, 60, false); P.together(() => { for (let i = 0; i < 3; i++) { P.box(640, 170 + i * 104, 210, 84, 14); P.dot(674, 212 + i * 104, 8); P.line([[706, 212 + i * 104], [812, 212 + i * 104]], { wide: 5 }); } }); P.line([[590, 510], [900, 130]], { ink: 1, wide: 13 }); },
  ],
  // Sponsor Radar: which of these companies / 56 job boards become one file / the page stands apart from the boards
  1: [
    (P) => { const house = (x, y, w, h, n) => { P.line([[x, 510], [x, y], [x + w, y], [x + w, 510]]); for (let r = 0; r < n; r++) for (let c = 0; c < 3; c++) P.box(x + 24 + (c * (w - 48)) / 3, y + 28 + r * 56, (w - 48) / 3 - 14, 30, 4, { wide: 4.5 }); }; P.together(() => house(130, 280, 170, 230, 3), () => house(350, 200, 180, 310, 4), () => house(580, 320, 160, 190, 2)); P.line([[90, 510], [934, 510]]); P.curve((t) => { const a = -2.7 + t * 3.7; return [830 + Math.cos(a) * 62, 230 + Math.sin(a) * 62]; }, 30, { ink: 1, wide: 14 }); P.curve((t) => [862 - 32 * t, 284 + 60 * t - 14 * Math.sin(Math.PI * t)], 12, { ink: 1, wide: 14 }); P.dot(830, 398, 11, 1); },
    (P) => { boards(P, 100, 116, 8, 7, 56, 36); P.together(...[0, 1, 2, 3, 4].map((i) => () => P.curve((t) => [570 + 140 * t, 170 + i * 75 + (320 - 170 - i * 75) * (t * t * (3 - 2 * t))], 24, { wide: 5, ink: 1 }))); sheet(P, 740, 190, 190, 260); },
    (P) => { P.box(110, 160, 400, 320, 18); P.line([[110, 218], [510, 218]]); for (let i = 0; i < 3; i++) P.dot(142 + i * 28, 189, 7); for (let i = 0; i < 4; i++) P.line([[150, 268 + i * 46], [i % 2 ? 380 : 450, 268 + i * 46]], { wide: 6 }); P.tick(424, 420, 34, { ink: 1, wide: 12 }); P.line([[588, 130], [588, 510]], { ink: 1, wide: 12, dash: 26 }); boards(P, 660, 182, 5, 5, 58, 38, 12); },
  ],
  // AbhiYourPal Originals, the app: a book with no signal / the whole shelf inside the phone, and a new copy goes in beside the open one / the ribbon stays with its line
  // and the website: a book with a world in it / the scene next to the paragraph / the scene follows, the eye stays on the text
  3: [
    (P) => { phone(P, 250, 120, 220, 400); book(P, 360, 290, 78, 92); for (let i = 0; i < 2; i++) P.line([[282, 430 + i * 30], [i ? 390 : 438, 430 + i * 30]], { wide: 5 }); const x = 720, y = 400; P.dot(x, y, 13); for (const r of [62, 116, 170]) P.ring(x, y, r, { from: -2.3, turn: 1.46, wide: 9 }); P.line([[590, 440], [850, 180]], { ink: 1, wide: 14 }); },
    (P) => { phone(P, 560, 90, 290, 460); P.together(() => shelf(P, 592, 248, 7, 33, 92, 2), () => shelf(P, 592, 374, 7, 33, 92, -1)); book(P, 705, 458, 66, 54); sheet(P, 150, 200, 150, 200); P.arrow(330, 300, 530, 236, { ink: 1, dash: 16 }); P.tick(225, 470, 30, { ink: 1, wide: 11 }); },
    (P) => { const [, y] = page(P, 120, 110, 320, 420, 1), [, z] = page(P, 600, 110, 320, 420, 2); ribbon(P, 120, y); P.arrow(462, y, 538, z - 12, { ink: 1, dash: 16 }); ribbon(P, 600, z); },
    (P) => { book(P, 512, 400, 270, 130); hills(P, 300, 372, 420, { ink: 1, wide: 8 }); moon(P, 720, 170, 46, { ink: 1, wide: 8 }); for (const [x, y] of [[330, 180], [420, 118], [560, 90], [838, 120], [250, 270]]) { P.line([[x - 11, y], [x + 11, y]], { wide: 5 }); P.line([[x, y - 11], [x, y + 11]], { wide: 5 }); } },
    (P) => { const [x, y] = page(P, 110, 110, 330, 420, 1); P.box(580, 150, 340, 340, 18, { ink: 1 }); P.arrow(x + 20, y, 556, 300, { ink: 1, dash: 16 }); hills(P, 600, 450, 300, { wide: 8 }); moon(P, 830, 240, 40, { wide: 8 }); },
    (P) => { const [x, y] = page(P, 110, 110, 330, 420, 3); P.box(580, 150, 340, 340, 18, { ink: 1 }); P.arrow(x + 20, y, 556, 370, { ink: 1, dash: 16 }); P.curve((t) => [600 + 300 * t, 410 + 14 * Math.sin(t * TAU * 1.5)], 40, { wide: 8 }); P.curve((t) => [600 + 300 * t, 448 + 12 * Math.sin(t * TAU * 1.5 + 1)], 40, { wide: 8 }); sun(P, 750, 266, 44, { wide: 8 }); P.arrow(62, 170, 62, 480, { ink: 1 }); },
  ],
};
/** Which rooms have drawings. */
export const DRAWN = Object.keys(DRAW).map(Number);

/** Draws one step on a canvas and gives back its pixels. */
export function sketch(makeCanvas, room, step, family = "sans-serif") {
  const { P, strokes } = pen(), canvas = makeCanvas(WIDE, HIGH), c = canvas.getContext("2d", { willReadFrequently: true }); DRAW[room][step](P);
  let total = 0; const seen = new Set(); for (const s of strokes) { const g = s.group; if (!g) { s.from = total; total += s.l; } else { if (!seen.has(g)) { seen.add(g); g.from = total; total += g.l; } s.from = g.from + s.at; } }
  c.fillStyle = "#000"; c.fillRect(0, 0, WIDE, HIGH); c.lineCap = "round"; c.lineJoin = "round"; const color = (t, ink) => `rgb(255,${Math.round(clamp(t / total) * 255)},${ink ? 255 : 0})`;
  for (const s of strokes) {
    if (s.dot) { c.fillStyle = color(s.from + s.l, s.ink); c.beginPath(); c.arc(...s.dot, 0, TAU); c.fill(); continue; }
    if (s.word) { const [t, x, y, size] = s.word; c.font = `700 ${size}px ${family}, system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = color(s.from + s.l, s.ink); c.fillText(t, x, y); continue; }
    c.lineWidth = s.wide; let at = 0; for (let i = 1; i < s.pts.length; i++) { const [ax, ay] = s.pts[i - 1], [bx, by] = s.pts[i], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(l / 14)); for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, t = at + l * a; if (s.dash && Math.floor(t / s.dash) % 2) continue; c.strokeStyle = color(s.from + t, s.ink); c.beginPath(); c.moveTo(ax + (bx - ax) * a, ay + (by - ay) * a); c.lineTo(ax + (bx - ax) * b, ay + (by - ay) * b); c.stroke(); } at += l; }
  }
  return c.getImageData(0, 0, WIDE, HIGH).data;
}
