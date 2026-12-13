// Choreography for the two moments that matter: a piece being set into the soil, and
// the print developing when a plan works. Motion's mini animate (motion.dev, MIT) runs
// these on the Web Animations API, so every move is transform and opacity only.
// Under prefers-reduced-motion nothing here runs: the end state is already the CSS
// state, and the win card keeps its short CSS fade.
import { animate } from "motion/mini";

const OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

function calm() {
  return typeof matchMedia !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function run(el: Element | null | undefined, keyframes: Record<string, (string | number)[]>, options: Record<string, unknown>) {
  if (!el || typeof (el as HTMLElement).animate !== "function") return;
  try {
    animate(el, keyframes as never, options as never);
  } catch {
    /* The finished state is the static state, so a failed animation changes nothing. */
  }
}

/** A stake or trellis drops onto the bed and settles, its shadow following a beat later. */
export function setPiece(cell: Element | undefined) {
  if (calm() || !cell) return;
  run(cell.querySelector(".glyph"), { transform: ["translateY(-14%)", "translateY(0)"], opacity: [0, 1] }, { duration: 0.28, ease: OUT });
}

/** The day ends on a working plan: each happy bed's ring develops in turn, west to east,
 *  then the caption lines rise in after it, like a print coming up in the wash. */
export function develop(board: Element, win: Element) {
  if (calm()) return;
  const rings = [...board.querySelectorAll(".plant-happy .ring")];
  rings.forEach((ring, i) =>
    run(ring, { opacity: [0, 1], transform: ["scale(0.82)", "scale(1)"] }, { duration: 0.42, delay: i * 0.07, ease: OUT }),
  );
  const lines = [...win.children];
  const start = Math.min(rings.length, 6) * 0.07;
  lines.forEach((line, i) =>
    run(line, { opacity: [0, 1], transform: ["translateY(8px)", "translateY(0)"] }, { duration: 0.36, delay: start + i * 0.07, ease: OUT }),
  );
}
