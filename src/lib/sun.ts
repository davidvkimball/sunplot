// Sunplot engine. North is up, x grows east, y grows south.
// The sun crosses the southern sky, so shadows fall west in the morning,
// north at noon and east in the evening.

export const HOURS = [8, 10, 12, 14, 16] as const;
export type HourIndex = 0 | 1 | 2 | 3 | 4;
export const HOUR_LABELS = ["8 am", "10 am", "Noon", "2 pm", "4 pm"];

export const DIRS: Array<[number, number]> = [
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
  [1, 0],
];
export const LENGTH_FACTOR = [2, 1, 1, 1, 2];

export type Need = "sun" | "shade" | "any";

export interface Species {
  key: string;
  name: string;
  needs: Need[];
  blurb: string;
}

export const SPECIES: Record<string, Species> = {
  S: { key: "S", name: "Sunflower", needs: ["sun", "sun", "sun", "sun", "sun"], blurb: "Wants every hour of sun." },
  F: { key: "F", name: "Fern", needs: ["any", "shade", "shade", "shade", "any"], blurb: "Shade from 10 to 2." },
  L: { key: "L", name: "Lettuce", needs: ["any", "any", "shade", "shade", "any"], blurb: "Bolts in midday heat. Shade at noon and 2." },
  M: { key: "M", name: "Tomato", needs: ["sun", "sun", "sun", "sun", "any"], blurb: "Sun from 8 to 2." },
  B: { key: "B", name: "Strawberry", needs: ["sun", "sun", "any", "shade", "shade"], blurb: "Morning sun, afternoon shade." },
  H: { key: "H", name: "Hosta", needs: ["shade", "shade", "shade", "shade", "shade"], blurb: "Shade all day." },
  C: { key: "C", name: "Biscuit the cat", needs: ["any", "any", "any", "shade", "any"], blurb: "Naps at 2. Needs shade for it." },
};

// Things that stand up and cast shadows. Fixed ones come with the plot.
export type PieceKind = "stake" | "trellis";
export const PIECE_HEIGHT: Record<PieceKind, number> = { stake: 1, trellis: 2 };

export type Cell =
  | { t: "soil" }
  | { t: "path" }
  | { t: "rock" }
  | { t: "wall" }
  | { t: "tree" }
  | { t: "plant"; species: string };

export const FIXED_HEIGHT: Partial<Record<Cell["t"], number>> = { wall: 3, tree: 2 };

export interface LevelDef {
  id: string;
  name: string;
  note: string;
  rows: string[];
  stakes: number;
  trellises: number;
}

export interface Level {
  def: LevelDef;
  w: number;
  h: number;
  cells: Cell[];
}

export function parseLevel(def: LevelDef): Level {
  const h = def.rows.length;
  const w = def.rows[0].length;
  const cells: Cell[] = [];
  for (const row of def.rows) {
    if (row.length !== w) throw new Error(`${def.id}: ragged row "${row}"`);
    for (const ch of row) {
      if (ch === ".") cells.push({ t: "soil" });
      else if (ch === "=") cells.push({ t: "path" });
      else if (ch === "o") cells.push({ t: "rock" });
      else if (ch === "#") cells.push({ t: "wall" });
      else if (ch === "T") cells.push({ t: "tree" });
      else if (SPECIES[ch]) cells.push({ t: "plant", species: ch });
      else throw new Error(`${def.id}: unknown cell "${ch}"`);
    }
  }
  return { def, w, h, cells };
}

/** Placed pieces, keyed by cell index. */
export type Placement = Map<number, PieceKind>;

export function canPlace(level: Level, i: number): boolean {
  return level.cells[i]?.t === "soil";
}

export function heightAt(level: Level, placed: Placement, i: number): number {
  const p = placed.get(i);
  if (p) return PIECE_HEIGHT[p];
  return FIXED_HEIGHT[level.cells[i].t] ?? 0;
}

/** shade[hour][cell] is true when that cell sits in a shadow at that hour. */
export function shadeMap(level: Level, placed: Placement): boolean[][] {
  const out: boolean[][] = [];
  for (let hi = 0; hi < HOURS.length; hi++) {
    const s = new Array<boolean>(level.cells.length).fill(false);
    const [dx, dy] = DIRS[hi];
    for (let i = 0; i < level.cells.length; i++) {
      const ht = heightAt(level, placed, i);
      if (!ht) continue;
      const len = ht * LENGTH_FACTOR[hi];
      const x0 = i % level.w;
      const y0 = Math.floor(i / level.w);
      for (let k = 1; k <= len; k++) {
        const x = x0 + dx * k;
        const y = y0 + dy * k;
        if (x < 0 || y < 0 || x >= level.w || y >= level.h) break;
        s[y * level.w + x] = true;
      }
    }
    out.push(s);
  }
  return out;
}

export interface PlantStatus {
  cell: number;
  species: Species;
  /** per hour: true when the need is met */
  ok: boolean[];
  happy: boolean;
}

export function evaluate(level: Level, placed: Placement): { plants: PlantStatus[]; solved: boolean; shade: boolean[][] } {
  const shade = shadeMap(level, placed);
  const plants: PlantStatus[] = [];
  level.cells.forEach((c, i) => {
    if (c.t !== "plant") return;
    const species = SPECIES[c.species];
    const ok = species.needs.map((n, hi) => n === "any" || (n === "shade") === shade[hi][i]);
    plants.push({ cell: i, species, ok, happy: ok.every(Boolean) });
  });
  return { plants, shade, solved: plants.every((p) => p.happy) };
}

export interface Solution {
  pieces: number;
  placed: Placement;
}

/** Finds a solution using the fewest pieces within the level's allowance, or null. */
export function solve(level: Level, limit = Infinity): Solution | null {
  const soil: number[] = [];
  level.cells.forEach((c, i) => c.t === "soil" && soil.push(i));
  const maxPieces = Math.min(level.def.stakes + level.def.trellises, limit);
  for (let k = 0; k <= maxPieces; k++) {
    const found = searchK(level, soil, k);
    if (found) return { pieces: k, placed: found };
  }
  return null;
}

function searchK(level: Level, soil: number[], k: number): Placement | null {
  const placed: Placement = new Map();
  const { stakes, trellises } = level.def;
  const rec = (start: number, left: number, s: number, t: number): boolean => {
    if (left === 0) return evaluate(level, placed).solved;
    for (let j = start; j <= soil.length - left; j++) {
      const cell = soil[j];
      if (s > 0) {
        placed.set(cell, "stake");
        if (rec(j + 1, left - 1, s - 1, t)) return true;
      }
      if (t > 0) {
        placed.set(cell, "trellis");
        if (rec(j + 1, left - 1, s, t - 1)) return true;
      }
      placed.delete(cell);
    }
    return false;
  };
  return rec(0, k, stakes, trellises) ? new Map(placed) : null;
}

/** Counts every solution that uses at most `pieces` pieces (to judge how open a level is). */
export function countSolutions(level: Level, pieces: number): number {
  const soil: number[] = [];
  level.cells.forEach((c, i) => c.t === "soil" && soil.push(i));
  const placed: Placement = new Map();
  let n = 0;
  const rec = (start: number, left: number, s: number, t: number) => {
    if (left === 0) {
      if (evaluate(level, placed).solved) n++;
      return;
    }
    for (let j = start; j <= soil.length - left; j++) {
      const cell = soil[j];
      if (s > 0) {
        placed.set(cell, "stake");
        rec(j + 1, left - 1, s - 1, t);
      }
      if (t > 0) {
        placed.set(cell, "trellis");
        rec(j + 1, left - 1, s, t - 1);
      }
      placed.delete(cell);
    }
  };
  rec(0, pieces, level.def.stakes, level.def.trellises);
  return n;
}
