// Drives the real UI in happy-dom: solves every plot by clicking cells, checks the
// win panel, progress, undo, keyboard play, the all-day view and the hint messages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Window } from "happy-dom";
import { LEVELS } from "../src/lib/levels.ts";
import { parseLevel, solve } from "../src/lib/sun.ts";

const astro = readFileSync(new URL("../src/pages/index.astro", import.meta.url), "utf8");
const body = astro.slice(astro.indexOf("<body>") + 6, astro.indexOf("<script"));

const window = new Window({ url: "http://localhost/" });
const g = globalThis as Record<string, unknown>;
for (const k of ["document", "localStorage", "HTMLElement", "HTMLButtonElement", "HTMLDialogElement", "navigator"]) {
  Object.defineProperty(g, k, { value: (window as unknown as Record<string, unknown>)[k], configurable: true, writable: true });
}
g.window = window;
(window as unknown as { sunplotInstantWin: boolean }).sunplotInstantWin = true;
window.document.body.innerHTML = body;
const doc = window.document;
// happy-dom's dialog support varies by version; give it the two methods the game uses.
for (const d of doc.querySelectorAll("dialog") as unknown as HTMLDialogElement[]) {
  d.showModal ??= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
  d.close ??= function (this: HTMLDialogElement) { this.removeAttribute("open"); };
}

await import("../src/lib/game.ts");
const api = (window as unknown as { sunplot: { load(i: number): void; current(): number } }).sunplot;
const $ = (s: string) => doc.querySelector(s) as unknown as HTMLElement;
const cells = () => [...doc.querySelectorAll(".cell")] as unknown as HTMLButtonElement[];
const key = (k: string, target: EventTarget = doc as unknown as EventTarget) =>
  target.dispatchEvent(new window.KeyboardEvent("keydown", { key: k, bubbles: true }) as unknown as Event);

test("first visit opens How to play; Close dismisses it", () => {
  const help = $("#help-dialog");
  assert.equal(help.hasAttribute("open"), true);
  assert.equal(help.classList.contains("preview"), true, "the sun preview runs behind the help");
  (help.querySelector("[data-close]") as HTMLButtonElement).click();
  assert.equal(help.hasAttribute("open"), false);
});

test("opens on plot 1 with its title, plants and tray", () => {
  assert.equal(api.current(), 0);
  assert.equal($("#level-name").textContent, "Nap at two");
  assert.equal(doc.querySelectorAll(".plant:not(.plant-head)").length, 1);
  assert.equal(doc.querySelectorAll(".tool").length, 1);
  assert.equal($("#win").hidden, true);
});

test("pressing a planted bed explains where pieces go", () => {
  cells()[5].click(); // the cat
  assert.match($("#hint").textContent!, /open soil/);
});

test("a wrong spot does not win, undo takes it back", () => {
  cells()[0].click();
  assert.equal($("#win").hidden, true);
  assert.equal(doc.querySelectorAll(".has-piece").length, 1);
  ($("#undo-btn") as HTMLButtonElement).click();
  assert.equal(doc.querySelectorAll(".has-piece").length, 0);
});

test("every plot can be solved through the UI, in order, with Next plot", () => {
  for (let i = 0; i < LEVELS.length; i++) {
    assert.equal(api.current(), i, `on plot ${i + 1}`);
    const sol = solve(parseLevel(LEVELS[i]))!;
    for (const [cell, kind] of sol.placed) {
      const tool = doc.querySelector(`.tool[data-kind="${kind}"]`) as unknown as HTMLButtonElement;
      tool.click();
      cells()[cell].click();
    }
    assert.equal($("#win").hidden, false, `plot ${i + 1} should be won`);
    assert.equal(doc.querySelectorAll(".plant.happy").length, doc.querySelectorAll(".plant:not(.plant-head)").length);
    if (i < LEVELS.length - 1) ($("#next-btn") as HTMLButtonElement).click();
  }
  assert.equal($("#win-title").textContent, "The whole garden grows.");
  assert.equal($("#progress-count").textContent, `${LEVELS.length}/${LEVELS.length}`);
  const saved = JSON.parse(window.localStorage.getItem("sunplot:v1")!);
  assert.equal(saved.solved.length, LEVELS.length);
});

test("picking up a piece un-wins the plot", () => {
  const placedCell = cells().findIndex((b) => b.classList.contains("has-piece"));
  cells()[placedCell].click();
  assert.equal($("#win").hidden, true);
});

test("keyboard: arrows move, Enter places, Q/E/A change the hour", () => {
  api.load(0);
  const board = $("#board");
  cells()[0].focus();
  key("ArrowDown", board);
  key("ArrowDown", board);
  assert.equal((doc.activeElement as unknown as HTMLElement).dataset.i, "8");
  (doc.activeElement as unknown as HTMLButtonElement).click(); // Enter on a button clicks it
  assert.equal($("#win").hidden, false);
  key("q");
  assert.equal($("#board").dataset.hour, "1");
  key("e");
  key("e");
  assert.equal($("#board").dataset.hour, "3");
  key("a");
  assert.equal($("#board").dataset.hour, "5");
  assert.ok(cells().some((b) => /^\dh$/.test(b.querySelector(".count")!.textContent!)), "all-day view shows hour counts");
  const shaded = cells().filter((b) => (b.querySelector(".shade-layer") as HTMLElement).style.opacity !== "0");
  assert.ok(shaded.length > 0, "all-day view shows shade");
});

test("out of pieces gives a clear message", () => {
  api.load(0);
  cells()[0].click();
  cells()[1].click();
  assert.match($("#hint").textContent!, /No pieces left/);
});

test("the plots dialog lists every plot and jumps to one", () => {
  ($("#levels-btn") as HTMLButtonElement).click();
  const buttons = [...doc.querySelectorAll(".level-btn")] as unknown as HTMLButtonElement[];
  assert.equal(buttons.length, LEVELS.length);
  buttons[6].click();
  assert.equal(api.current(), 6);
  assert.equal($("#level-name").textContent, LEVELS[6].name);
});

test("Play the day starts at 8, flags unhappy plants and can be stopped", () => {
  api.load(2); // Lunch shade, nothing placed: lettuce is fine at 8, unhappy at noon
  const play = $("#play-btn") as HTMLButtonElement;
  play.click();
  assert.equal(play.textContent, "Stop");
  assert.equal($("#board").dataset.hour, "0");
  assert.equal(doc.querySelectorAll(".pulse-ok").length, 2); // at 8 both plants are fine
  play.click();
  assert.equal(play.textContent, "Play the day");
});

test("auto-switch hint names the piece that ran out, and Undo or Clear clears hints", () => {
  api.load(3); // Under the pear: one stake, one trellis
  const soil = cells().map((b, i) => [b, i] as const).filter(([b]) => b.classList.contains("cell-soil")).map(([, i]) => i);
  (doc.querySelector('.tool[data-kind="stake"]') as unknown as HTMLButtonElement).click();
  cells()[soil[0]].click();
  cells()[soil[1]].click();
  assert.equal($("#hint").textContent, "No stakes left, so that's a trellis.");
  assert.equal(doc.querySelector('.tool[data-kind="trellis"]')!.getAttribute("aria-pressed"), "true");
  ($("#undo-btn") as HTMLButtonElement).click();
  assert.equal($("#hint").textContent, "");
  cells()[soil[1]].click();
  cells()[soil[2]].click();
  assert.match($("#hint").textContent!, /No pieces left/);
  ($("#clear-btn") as HTMLButtonElement).click();
  assert.equal($("#hint").textContent, "");
});

test("hovering an empty bed previews the shadow the selected piece would cast", () => {
  api.load(0); // Nap at two: a stake at bed 8 shades the cat (bed 5) at 2 pm
  ($('.hour[data-h="3"]') as HTMLButtonElement).click();
  const enter = (i: number) => cells()[i].dispatchEvent(new window.PointerEvent("pointerenter", { pointerType: "mouse" }) as unknown as Event);
  const leave = (i: number) => cells()[i].dispatchEvent(new window.PointerEvent("pointerleave", { pointerType: "mouse" }) as unknown as Event);
  enter(8);
  assert.equal(cells()[5].classList.contains("would-shade"), true, "the cat's bed would be shaded");
  assert.ok(doc.querySelector(".streak.preview"), "a ghost streak is drawn");
  assert.equal(cells()[8].classList.contains("has-piece"), false, "nothing is placed by hovering");
  leave(8);
  assert.equal(cells()[5].classList.contains("would-shade"), false);
  assert.equal(doc.querySelector(".streak.preview"), null);
});
