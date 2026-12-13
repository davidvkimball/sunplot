// Small hand-drawn style SVG glyphs, 40x40, drawn in code (no image assets).
const svg = (body: string) => `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">${body}</svg>`;

const petals = (n: number, r: number, rx: number, ry: number, fill: string) =>
  Array.from({ length: n }, (_, i) => `<ellipse cx="20" cy="${20 - r}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${(360 / n) * i} 20 20)"/>`).join("");

export const GLYPHS: Record<string, string> = {
  S: svg(`${petals(12, 9, 3.2, 6, "#f2b632")}<circle cx="20" cy="20" r="7" fill="#6b4226" stroke="#4d2e19" stroke-width="1"/>`),
  F: svg(
    `<g stroke="#2f7a46" stroke-width="2.2" stroke-linecap="round" fill="none">` +
      [-55, -20, 20, 55, 180].map((a) => `<path d="M20 22 q 3 -9 0 -16" transform="rotate(${a} 20 22)"/>`).join("") +
      `</g><g fill="#3f9a5a">` +
      [-55, -20, 20, 55].map((a) => `<path d="M20 8 l3 4 l-3 -1 l-3 1 z M20 13 l3 4 l-3 -1 l-3 1 z" transform="rotate(${a} 20 22)"/>`).join("") +
      `</g>`,
  ),
  L: svg(`${petals(7, 6, 6, 8, "#9ccf5d")}${petals(5, 3, 4.5, 6, "#bfe27f")}<circle cx="20" cy="20" r="3.5" fill="#e3f2b5"/>`),
  M: svg(`<circle cx="20" cy="22" r="11" fill="#d8452f"/><circle cx="16" cy="18" r="3" fill="#ec7a5f" opacity=".7"/><path d="M20 11 l3 -4 l1 5 l5 -1 l-4 4 l-5 -1 l-5 1 l-4 -4 l5 1 l1 -5 z" fill="#3c8a3e"/>`),
  B: svg(`<path d="M20 33 C 9 26 9 14 14 12 C 17 11 19 13 20 14 C 21 13 23 11 26 12 C 31 14 31 26 20 33 z" fill="#d93a4a"/><g fill="#f7d77a">${[[16, 18], [24, 18], [20, 22], [17, 26], [23, 26], [20, 29]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.9"/>`).join("")}</g><path d="M14 12 l6 -5 l6 5 l-6 -1 z" fill="#3c8a3e"/>`),
  H: svg(`${petals(6, 8, 5, 9, "#4f8f86")}${petals(6, 6, 2.2, 7, "#7fb8ad")}<circle cx="20" cy="20" r="3" fill="#2f5f58"/>`),
  C: svg(`<ellipse cx="21" cy="24" rx="12" ry="8" fill="#e8913f"/><circle cx="11" cy="19" r="6" fill="#e8913f"/><path d="M6.5 15 l1 -5 l3.5 4 z M12.5 13.5 l3 -4 l1 5 z" fill="#e8913f"/><path d="M8.5 19 q1.2 1 2.4 0 M12.5 19 q1.2 1 2.4 0" stroke="#5b3416" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M32 26 q 5 -2 2 -8" stroke="#e8913f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M18 20 q3 3 0 7 M24 19 q3 3 0 8" stroke="#c46f25" stroke-width="1.3" fill="none"/>`),
  stake: svg(`<circle cx="20" cy="20" r="9" fill="#a8743f" stroke="#6e4823" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="#6e4823"/>`),
  trellis: svg(`<rect x="7" y="7" width="26" height="26" rx="2" fill="none" stroke="#6e4823" stroke-width="2.6"/><path d="M7 16 H33 M7 24 H33 M16 7 V33 M24 7 V33" stroke="#a8743f" stroke-width="2"/>`),
  wall: svg(`<rect x="3" y="6" width="34" height="28" rx="2" fill="#8d8a84"/><path d="M3 15 H37 M3 24 H37 M14 6 V15 M26 15 V24 M14 24 V34" stroke="#6c6964" stroke-width="1.6"/>`),
  tree: svg(`<circle cx="20" cy="20" r="15" fill="#3d6b3a"/><circle cx="15" cy="15" r="7" fill="#4f8248"/><circle cx="25" cy="23" r="5" fill="#355f33"/><circle cx="24" cy="13" r="2" fill="#d8c25a"/><circle cx="13" cy="25" r="2" fill="#d8c25a"/>`),
  rock: svg(`<path d="M8 27 C 6 18 13 10 21 11 C 30 12 34 19 32 26 C 30 31 12 32 8 27 z" fill="#a9a49a"/><path d="M14 16 q5 -3 10 -1" stroke="#cfcac0" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  sun: svg(`<circle cx="20" cy="20" r="8" fill="#f2a541"/>${Array.from({ length: 8 }, (_, i) => `<path d="M20 4 v5" stroke="#f2a541" stroke-width="2.4" stroke-linecap="round" transform="rotate(${i * 45} 20 20)"/>`).join("")}`),
  shade: svg(`<circle cx="20" cy="20" r="9" fill="#4a5a8c"/><path d="M20 11 a9 9 0 0 1 0 18 z" fill="#7d8bb8"/>`),
};
