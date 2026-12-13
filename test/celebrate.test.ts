// The real (timed) path: a solving placement plays the day, and the win card waits for 4 pm.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Window } from "happy-dom";

const astro = readFileSync(new URL("../src/pages/index.astro", import.meta.url), "utf8");
const body = astro.slice(astro.indexOf("<body>") + 6, astro.indexOf("<script"));
const window = new Window({ url: "http://localhost/" });
const g = globalThis as Record<string, unknown>;
for (const k of ["document", "localStorage", "HTMLElement", "HTMLButtonElement", "HTMLDialogElement", "navigator"]) {
  Object.defineProperty(g, k, { value: (window as unknown as Record<string, unknown>)[k], configurable: true, writable: true });
}
g.window = window;
window.document.body.innerHTML = body;
const doc = window.document;
for (const d of doc.querySelectorAll("dialog") as unknown as HTMLDialogElement[]) {
  d.showModal ??= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
  d.close ??= function (this: HTMLDialogElement) { this.removeAttribute("open"); };
}
// @ts-expect-error a query string gives this file its own copy of the game module
await import("../src/lib/game.ts?celebrate");
// Close the first-visit help, which also stops its sun preview.
(doc.getElementById("help-dialog") as unknown as HTMLDialogElement).close();
const $ = (s: string) => doc.querySelector(s) as unknown as HTMLElement;
const cells = () => [...doc.querySelectorAll(".cell")] as unknown as HTMLButtonElement[];

test("a solving placement plays the day first; the win card shows at the end", async () => {
  cells()[8].click(); // plot 1's answer
  assert.equal($("#win").hidden, true, "no win card while the day plays");
  assert.equal($("#play-btn").textContent, "Stop");
  assert.equal($("#board").dataset.hour, "0");
  await new Promise((r) => setTimeout(r, 900 * 5 + 400));
  assert.equal($("#win").hidden, false);
  assert.equal($("#board").dataset.hour, "5");
  assert.equal($("#play-btn").textContent, "Play the day");
});

test("undo back to a solved layout does not replay the day", async () => {
  cells()[0].click(); // a wrong extra piece is impossible (1 stake), so pick up and replace
  cells()[8].click(); // pick up the answer
  assert.equal($("#win").hidden, true);
  ($("#undo-btn") as HTMLButtonElement).click(); // back to solved
  assert.equal($("#win").hidden, false, "win card shows at once after undo");
});
