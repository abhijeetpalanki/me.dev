const paint = (k, test, to) => { for (const b of k.out) { const n = Object.keys(k.BONES)[b.bone]; if (test(n, b)) b.color = typeof to === "function" ? to(b, n) : to; } };
const P0 = 9, P1 = 10, isPaint = (b) => b.color < 2;
const contact = (black, only) => (k) => {
  const { plate, box, both, tube, chest, COLOR: C, V } = k, G = C.brass;
  if (only) black = null;
  if (black) { paint(k, (n, b) => isPaint(b) && (/^(arm|fore|door|thigh|shin|pelvis)/.test(n) || (n === "chest")), P0); } else if (!only) paint(k, (n, b) => isPaint(b) && /^(thigh|shin|pelvis)/.test(n), P0);
  const inner = (y) => (y > 0.33 ? 0.272 : 0.272 * Math.max(0, (y - 0.05) / 0.28)), wide = (y) => { const T = [[1.02, 0.05], [0.86, 0.17], [0.74, 0.27], [0.34, 0.15], [0.05, 0.035]]; for (let i = 1; i < 5; i++) if (y >= T[i][0]) { const f = (y - T[i][0]) / (T[i - 1][0] - T[i][0]); return T[i][1] + (T[i - 1][1] - T[i][1]) * f; } return 0.03; };
  // shirt front: everything between the lapels stays white
  paint(k, (n, b) => { const x = Math.abs(b.p[0] + (n === "doorL" ? -0.5 : n === "doorR" ? 0.5 : 0)); return (n === "chest" || n.startsWith("door")) && b.color === P0 && b.p[2] > -0.1 && x < inner(b.p[1]) + 0.05; }, C.green);
  both((K, s) => {
    const zAt = (x, y) => { const vv = (1.02 - y) / 0.99; let lo = 0, hi = 0.25; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; chest(m, vv).x < x ? (lo = m) : (hi = m); } return chest(lo, vv).z; };
    const lap = (e0, e1, lift) => (u, v) => { const y = 1.0 - 0.94 * v, x = inner(y) + (u < 0.5 ? e0 : 0) * 0 + wide(y) * (e0 + (e1 - e0) * u); return V(s * x, y, zAt(Math.min(x, 0.6), y) + lift); };
    const cuts = [0, 0.15, 0.275, 0.49, 0.71, 0.86, 1]; for (let i = 0; i < (only ? 0 : 6); i++) { plate("chest", lap(0, 0.9, 0.07), 0, 1, cuts[i], cuts[i + 1], { t: 0.035, color: P1, gap: 0.004, heart: [0, 0.4, -2] }); plate("chest", lap(0.9, 1.06, 0.078), 0, 1, cuts[i], cuts[i + 1], { t: 0.045, color: G, gap: 0.002, heart: [0, 0.4, -2] }); }
    const wing = (u, v) => { const x = 0.05 + 0.33 * u, h = 0.055 + 0.125 * u ** 0.8, y = 1.115 + (0.5 - v) * 2 * h; return V(s * x, y, 0.33 + 0.05 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * (1 - (2 * v - 1) ** 2 * 0.6) - 0.05 * u); };
    for (const [a, b] of [[0, 0.36], [0.36, 0.7], [0.7, 1]]) for (const [c, d] of [[0, 0.5], [0.5, 1]]) plate("chest", wing, a, b, c, d, { t: 0.07, color: G, gap: 0.006, heart: [0, 1.13, -2] });
    if (!only) paint(k, (n, b) => /^thigh|^shin/.test(n) && b.plate && Math.abs(b.p[0]) > 0.17 && Math.abs(b.p[2]) < 0.05, G);
    const cuff = tube(-0.72, -0.85, [[0.12, 0.12, 0.12], [0.115, 0.115, 0.115]]); for (let i = 0; i < 7; i++) plate("fore" + K, cuff, i / 7, (i + 1) / 7, 0, 1, { t: 0.05, color: C.green, gap: 0.005 });
  });
  box("chest", 0, 1.115, 0.345, 0.12, 0.15, 0.1, G);
};

export const jacket = contact(true);
