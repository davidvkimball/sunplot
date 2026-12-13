// Level search helper: node scripts/gen.ts W H plants fixed stakes trellises [tries] [seed]
// plants: species letters, e.g. "FSC"; fixed: letters from "#To=", e.g. "T="
// Prints candidates where every piece is needed and the minimal solutions are few.
import { parseLevel, solve, countSolutions, evaluate, type LevelDef } from "../src/lib/sun.ts";

const [W, H, plants, fixed, st, tr, triesArg, seedArg] = process.argv.slice(2);
const w = +W, h = +H, stakes = +st, trellises = +tr;
const tries = +(triesArg ?? 4000);
let seed = +(seedArg ?? 1);
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

const seen = new Set<string>();
const results: Array<{ rows: string[]; n: number; par: number }> = [];
for (let t = 0; t < tries && results.length < 6; t++) {
  const g = Array.from({ length: h }, () => Array(w).fill("."));
  const put = (ch: string) => {
    for (;;) {
      const x = Math.floor(rnd() * w), y = Math.floor(rnd() * h);
      if (g[y][x] === ".") { g[y][x] = ch; return; }
    }
  };
  for (const ch of fixed === "-" ? "" : fixed) put(ch);
  for (const ch of plants) put(ch);
  const rows = g.map((r) => r.join(""));
  const key = rows.join("/");
  if (seen.has(key)) continue;
  seen.add(key);
  const def: LevelDef = { id: "x", name: "x", note: "", rows, stakes, trellises };
  const lv = parseLevel(def);
  const start = evaluate(lv, new Map());
  if (start.plants.filter((p) => !p.happy).length < 1) continue;
  const sol = solve(lv);
  if (!sol || sol.pieces !== stakes + trellises) continue;
  const n = countSolutions(lv, sol.pieces);
  if (n > 3) continue;
  results.push({ rows, n, par: sol.pieces });
  console.log(JSON.stringify(rows), "solutions:", n, "par:", sol.pieces);
}
if (!results.length) console.log("none");
