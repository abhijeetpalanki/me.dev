// Sumday's own rules with three tiles: whole numbers only, never negative.
export const PUZZLES = [
  { target: 16, tiles: [3, 5, 2] }, { target: 45, tiles: [12, 3, 5] }, { target: 18, tiles: [9, 4, 2] },
  { target: 21, tiles: [4, 3, 3] }, { target: 14, tiles: [20, 6, 7] }, { target: 32, tiles: [2, 6, 4] },
];
export const SIGNS = ["+", "−", "×", "÷"];
export const combine = (a, sign, b) => sign === "+" ? a + b : sign === "−" ? (a >= b ? a - b : null) : sign === "×" ? a * b : b !== 0 && a % b === 0 ? a / b : null;

export class Sumday {
  constructor(tell) { this.tell = tell; this.deal(0); }
  deal(i) { this.puzzle = i; this.tiles = [...PUZZLES[i].tiles]; this.picked = null; this.sign = null; this.solved = false; this.tell(`Make ${PUZZLES[i].target} from ${PUZZLES[i].tiles.join(", ")}`, "deal"); }
  next() { this.deal((this.puzzle + 1) % PUZZLES.length); }
  get target() { return PUZZLES[this.puzzle].target; }
  get hint() { return this.solved ? "Tap for another" : this.picked === null ? "Pick a tile" : this.sign === null ? "Pick a sign" : "Pick another tile"; }
  /** key 0 to 2 is a tile, 3 to 6 a sign. Returns false when nothing happened. */
  press(key) {
    if (this.solved) { this.next(); return true; }
    if (key > 2) { if (this.picked === null) return false; this.sign = SIGNS[key - 3]; return true; }
    const value = this.tiles[key];
    if (value === null) return false;
    if (this.picked === null || this.sign === null || this.picked === key) { this.picked = this.picked === key && this.sign === null ? null : key; this.sign = null; return true; }
    const result = combine(this.tiles[this.picked], this.sign, value);
    if (result === null) { this.sign = null; this.tell("Whole numbers only, never below zero", "no"); return true; }
    this.tiles[this.picked] = null; this.tiles[key] = result; this.picked = null; this.sign = null;
    if (result === this.target) { this.solved = true; this.tell(`Solved. You made ${result}`, "win"); }
    else if (this.tiles.filter((v) => v !== null).length === 1) { const want = this.target; this.deal(this.puzzle); this.tell(`That made ${result}, not ${want}. Try again`, "no"); }
    return true;
  }
}
