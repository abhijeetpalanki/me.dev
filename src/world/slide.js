// 2048: four by four, slide, and equal numbers become one. Tiles keep an id, so each one can be followed across the board.
export class Slide {
  constructor(seed = 7) { this.r = seed; this.best = 0; this.deal(); }
  rnd() { return (this.r = (this.r * 16807) % 2147483647) / 2147483647; }
  deal() { this.id = 0; this.score = 0; this.over = false; this.tiles = []; this.moves = []; this.grow(); this.grow(); }
  /** A new tile in an empty place. */
  grow() { const free = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!this.tiles.some((t) => t.r === r && t.c === c)) free.push([r, c]); if (!free.length) return; const [r, c] = free[Math.floor(this.rnd() * free.length)]; this.tiles.push({ id: this.id++, r, c, v: this.rnd() < 0.9 ? 2 : 4, fresh: true }); }
  /** dir: left, right, up or down. moves says where each tile goes and which one it joins. Returns false when nothing can move. */
  slide(dir) {
    const flat = dir === "left" || dir === "right", back = dir === "right" || dir === "down", moves = []; let any = false, gained = 0;
    for (let line = 0; line < 4; line++) {
      const row = this.tiles.filter((t) => (flat ? t.r : t.c) === line).sort((a, b) => (flat ? a.c - b.c : a.r - b.r) * (back ? -1 : 1)); let at = 0, last = null;
      for (const t of row) { const from = flat ? t.c : t.r, join = last && last.v === t.v && !last.joined; const to = join ? last.to : at++, place = back ? 3 - to : to; if (join) { last.joined = t; gained += t.v * 2; } else last = { t, v: t.v, to, joined: null }; if (place !== from) any = true; moves.push({ id: t.id, v: t.v, from: [t.r, t.c], to: flat ? [line, place] : [place, line], into: join ? last.t.id : null }); }
    }
    if (!any) return false; for (const m of moves) { const t = this.tiles.find((x) => x.id === m.id); [t.r, t.c] = m.to; t.fresh = false; } for (const m of moves) if (m.into !== null) { this.tiles.find((t) => t.id === m.into).v *= 2; this.tiles = this.tiles.filter((t) => t.id !== m.id); }
    this.moves = moves; this.score += gained; this.best = Math.max(this.best, ...this.tiles.map((t) => t.v)); this.grow(); this.over = !this.free; return true;
  }
  get free() { if (this.tiles.length < 16) return true; const at = (r, c) => this.tiles.find((t) => t.r === r && t.c === c)?.v; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (at(r, c) === at(r, c + 1) || at(r, c) === at(r + 1, c)) return true; return false; }
}
