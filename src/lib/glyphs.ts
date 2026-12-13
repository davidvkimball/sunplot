// Board art. A thriving plant is drawn in its own colors; a failing one fades to the
// white silhouette a pressed specimen leaves on a cyanotype (CSS swaps every --g-*
// variable to white). 40x40 boxes, drawn in code, no image assets.
const svg = (body: string) => `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">${body}</svg>`;

const LEAF = "var(--g-leaf, #7fcb7a)";
const LEAF_2 = "var(--g-leaf-2, #4fa86a)";
const BLOOM = "var(--g-bloom, #f6cb3f)";
const SEED = "var(--g-seed, #6b4a24)";
const FRUIT = "var(--g-fruit, #ee4a52)";
const HOSTA = "var(--g-hosta, #8fd5b4)";
const FUR = "var(--g-fur, #f2a24e)";
const FUR_2 = "var(--g-fur-2, #c9772c)";
const WOOD = "var(--g-wood, #d8ad74)";
const WOOD_2 = "var(--g-wood-2, #a87a45)";
const STONE = "var(--g-stone, #c3cdd9)";
const STONE_2 = "var(--g-stone-2, #8e9cb0)";
const PEAR = "var(--g-pear, #cfdc5e)";
const DARK = "var(--g-dark, #0c2a52)";

const ring = (n: number, r: number, rx: number, ry: number, fill: string, op = 1, off = 0) =>
  Array.from({ length: n }, (_, i) => `<ellipse cx="20" cy="${20 - r}" rx="${rx}" ry="${ry}" fill="${fill}" fill-opacity="${op}" transform="rotate(${(360 / n) * i + off} 20 20)"/>`).join("");

// One fern frond: a rachis with paired leaflets that shrink toward the tip.
const frond = (angle: number) =>
  `<g transform="rotate(${angle} 20 21)"><path d="M20 21 V4" stroke="${LEAF_2}" stroke-width="1.3" fill="none"/>` +
  Array.from({ length: 6 }, (_, k) => {
    const y = 18 - k * 2.4;
    const s = 3.8 - k * 0.5;
    return `<ellipse cx="${20 - s * 0.8}" cy="${y}" rx="${s}" ry="1.2" fill="${LEAF}" transform="rotate(-28 ${20 - s * 0.8} ${y})"/><ellipse cx="${20 + s * 0.8}" cy="${y}" rx="${s}" ry="1.2" fill="${LEAF}" transform="rotate(28 ${20 + s * 0.8} ${y})"/>`;
  }).join("") +
  `</g>`;

export const GLYPHS: Record<string, string> = {
  S: svg(`${ring(14, 10, 2.7, 6.3, BLOOM)}<circle cx="20" cy="20" r="7.4" fill="${SEED}"/><circle cx="20" cy="20" r="7.4" fill="none" stroke="${BLOOM}" stroke-opacity=".5" stroke-width="1"/>`),
  F: svg([-62, -24, 14, 52].map(frond).join("") + `<circle cx="20" cy="21" r="1.6" fill="${LEAF_2}"/>`),
  L: svg(`${ring(8, 7, 6, 8.5, LEAF_2, 0.9)}${ring(6, 3.5, 4.2, 6, LEAF, 1, 30)}<circle cx="20" cy="20" r="3" fill="var(--g-bloom-2, #dff3a8)"/>`),
  M: svg(`<circle cx="20" cy="23" r="10.5" fill="${FRUIT}"/><circle cx="16" cy="19.5" r="2.6" fill="#fff" fill-opacity=".28"/><path d="M20 12.5 l2.4 -5 l0.6 5.2 l5 -1.6 l-3.6 4.2 l-4.4 -1 l-4.4 1 l-3.6 -4.2 l5 1.6 l0.6 -5.2 z" fill="${LEAF_2}"/>`),
  B: svg(`<path d="M20 34 C 9 27 9 15 14 12.5 C 17 11 19 13 20 14 C 21 13 23 11 26 12.5 C 31 15 31 27 20 34 z" fill="${FRUIT}"/>${[[16, 18], [24, 18], [20, 22], [17, 26], [23, 26], [20, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.95" fill="${BLOOM}"/>`).join("")}<path d="M13 12.5 l7 -6 l7 6 l-7 -1.4 z" fill="${LEAF_2}"/>`),
  H: svg(`${ring(6, 8.5, 5, 9.5, HOSTA, 0.95)}${ring(6, 8.5, 0.6, 8.5, LEAF_2)}<circle cx="20" cy="20" r="2.6" fill="${LEAF_2}"/>`),
  // Biscuit the cat, a ginger tabby, curled asleep, seen from above.
  C: svg(`<path d="M8 22 C 8 14 16 10 23 11 C 31 12 35 18 33 25 C 31 31 22 33 15 31 C 10 30 8 26 8 22 z" fill="${FUR}"/><path d="M9 16 l-1.5 -5 l4.5 3 z M15 12.5 l1 -5 l3 4.5 z" fill="${FUR}"/><path d="M31 27 C 36 26 37 20 33 17" stroke="${FUR}" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M20 15 q3 4 0 9 M25 15 q3 5 0 11 M30 19 q2 3 0 6" stroke="${FUR_2}" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M11 19 q1.2 1 2.4 0 M15 18 q1.2 1 2.4 0" stroke="${DARK}" stroke-opacity=".7" stroke-width="1" fill="none" stroke-linecap="round"/>`),
  stake: svg(`<circle cx="20" cy="20" r="8.5" fill="${WOOD}"/><circle cx="20" cy="20" r="5.5" fill="none" stroke="${WOOD_2}" stroke-width="1"/><circle cx="20" cy="20" r="2.2" fill="${WOOD_2}"/>`),
  trellis: svg(`<g fill="none" stroke-linecap="round"><path d="M7.5 7.5 L32.5 32.5 M32.5 7.5 L7.5 32.5 M20 7.5 V32.5 M7.5 20 H32.5" stroke="${WOOD_2}" stroke-width="1.8"/><rect x="7.5" y="7.5" width="25" height="25" rx="1" stroke="${WOOD}" stroke-width="2.8"/></g>`),
  wall: svg(`<rect x="3" y="6" width="34" height="28" rx="1" fill="${STONE}"/><path d="M3 15 H37 M3 24 H37 M14 6 V15 M26 15 V24 M14 24 V34" stroke="${STONE_2}" stroke-width="1.4"/>`),
  // Pear tree: one pear on its twig, two leaves. Big enough to fill the cell, as a tree should.
  tree: svg(`<path d="M20 12 C 16 12 15.5 16 15.5 19 C 15.5 21.5 11 23.5 11 28.5 C 11 33.5 15 36 20 36 C 25 36 29 33.5 29 28.5 C 29 23.5 24.5 21.5 24.5 19 C 24.5 16 24 12 20 12 z" fill="${PEAR}"/><path d="M24 22 C 27 25 27 31 24 33" stroke="var(--g-blush, #e9a24a)" stroke-opacity=".55" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M20 12.5 C 20.5 9 21.5 6.5 23.5 4" stroke="${WOOD_2}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M22 8 C 26 3 33 3 36 6 C 32 10 26 11 22 8 z" fill="${LEAF}"/><path d="M21 9 C 17 4 10 4 6 7.5 C 10 11.5 17 12 21 9 z" fill="${LEAF_2}"/>`),
  rock: svg(`<path d="M8 27 C 6 18 13 10 21 11 C 30 12 34 19 32 26 C 30 31 12 32 8 27 z" fill="${STONE_2}"/><path d="M14 16 q5 -3 10 -1" stroke="${STONE}" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  // The sun on the dial: a warm white disc with a soft halo.
  sun: svg(`<circle cx="20" cy="20" r="15" fill="#fff4c9" fill-opacity=".16"/><circle cx="20" cy="20" r="9" fill="#fff4c9"/>`),
};
