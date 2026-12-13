import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../src/lib/levels.ts";
import { parseLevel, solve, evaluate, shadeMap, type Placement } from "../src/lib/sun.ts";

test("level ids are unique", () => {
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length);
});

for (const [n, def] of LEVELS.entries()) {
  test(`level ${n + 1} "${def.name}": unsolved at start, solvable, and every piece is needed`, () => {
    const lv = parseLevel(def);
    assert.equal(evaluate(lv, new Map()).solved, false);
    const sol = solve(lv);
    assert.ok(sol, "no solution");
    assert.equal(sol.pieces, def.stakes + def.trellises);
    assert.equal(evaluate(lv, sol.placed).solved, true);
  });
}

test("shadows: a stake shades west at 8, north at noon and northeast at 2", () => {
  const lv = parseLevel({ id: "t", name: "t", note: "", rows: [".....", ".....", ".....", ".....", "....."], stakes: 1, trellises: 0 });
  const placed: Placement = new Map([[12, "stake"]]); // centre (2,2)
  const s = shadeMap(lv, placed);
  const at = (hi: number) => s[hi].flatMap((v, i) => (v ? [i] : []));
  assert.deepEqual(at(0), [10, 11]); // 8 am: two cells west
  assert.deepEqual(at(1), [6]); // 10 am: one cell northwest
  assert.deepEqual(at(2), [7]); // noon: one cell north
  assert.deepEqual(at(3), [8]); // 2 pm: one cell northeast
  assert.deepEqual(at(4), [13, 14]); // 4 pm: two cells east
});

test("shadows: a trellis casts twice as far and stops at the edge", () => {
  const lv = parseLevel({ id: "t", name: "t", note: "", rows: ["...", "...", "..."], stakes: 0, trellises: 1 });
  const s = shadeMap(lv, new Map([[4, "trellis"]]));
  assert.deepEqual(s[2].flatMap((v, i) => (v ? [i] : [])), [1]); // noon: only one row left above
  assert.deepEqual(s[0].flatMap((v, i) => (v ? [i] : [])), [3]);
});

test("level notes about fixed shade are true", () => {
  const hosta = parseLevel(LEVELS.find((l) => l.id === "hosta")!);
  const h = evaluate(hosta, new Map()).plants.find((p) => p.species.key === "H")!;
  assert.deepEqual(h.ok, [false, true, true, false, false]); // shaded at 10 and noon only
});

test("the cat in level 1 has exactly one spot", () => {
  const lv = parseLevel(LEVELS[0]);
  const sol = solve(lv)!;
  assert.deepEqual([...sol.placed.keys()], [8]); // southwest of the cat at (1,1)
});

test("plot 2: the near trellis spot would shade the sunflower at 4, so only the far one works", () => {
  const lv = parseLevel(LEVELS[1]);
  assert.deepEqual([...solve(lv)!.placed.keys()], [15]);
  const near = evaluate(lv, new Map([[11, "trellis"]]));
  assert.equal(near.plants.find((p) => p.species.key === "C")!.happy, true);
  assert.equal(near.plants.find((p) => p.species.key === "S")!.ok[4], false);
});
