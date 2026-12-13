import { LEVELS } from "./levels.ts";
import { GLYPHS } from "./glyphs.ts";
import { ICONS } from "./icons.ts";
import { parseLevel, evaluate, canPlace, heightAt, shadeMap, DIRS, LENGTH_FACTOR, HOUR_LABELS, HOURS, type Level, type Placement, type PieceKind } from "./sun.ts";
import { Sound } from "./sound.ts";
import { loadProgress, saveProgress } from "./progress.ts";
import { setPiece, develop } from "./motion.ts";

const ALL_DAY = 5;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const els = {
  board: $("board"),
  hours: $("hours"),
  skySun: $("sky-sun"),
  levelNum: $("level-num"),
  levelName: $("level-name"),
  levelNote: $("level-note"),
  plants: $("plants"),
  tray: $("tray"),
  hint: $("hint"),
  play: $<HTMLButtonElement>("play-btn"),
  undo: $<HTMLButtonElement>("undo-btn"),
  clear: $<HTMLButtonElement>("clear-btn"),
  win: $("win"),
  winTitle: $("win-title"),
  winText: $("win-text"),
  next: $<HTMLButtonElement>("next-btn"),
  levelsBtn: $<HTMLButtonElement>("levels-btn"),
  helpBtn: $<HTMLButtonElement>("help-btn"),
  soundBtn: $<HTMLButtonElement>("sound-btn"),
  progressCount: $("progress-count"),
  levelsDialog: $<HTMLDialogElement>("levels-dialog"),
  helpDialog: $<HTMLDialogElement>("help-dialog"),
  levelGrid: $("level-grid"),
};

const progress = loadProgress(LEVELS.map((l) => l.id));
const sound = new Sound(progress.sound);

let levelIndex = Math.min(progress.current, LEVELS.length - 1);
let level: Level;
let placed: Placement = new Map();
let history: Placement[] = [];
let tool: PieceKind = "stake";
let hour = 2;
let cursor = 0;
let playing: number | null = null;
let solvedShown = false;
// A fresh solve plays the day once so the player watches it work, then the win card shows.
let celebrate = false;
// The empty bed under the mouse (or the keyboard cursor): show the shadow the selected
// piece would cast there before you place it.
let previewCell: number | null = null;
let previewMap: Placement | null = null;
const instantWin = !!(window as unknown as { sunplotInstantWin?: boolean }).sunplotInstantWin;

function left(kind: PieceKind) {
  const used = [...placed.values()].filter((k) => k === kind).length;
  return (kind === "stake" ? level.def.stakes : level.def.trellises) - used;
}

function loadLevel(i: number) {
  stopPlay();
  previewCell = null;
  levelIndex = i;
  level = parseLevel(LEVELS[i]);
  placed = new Map();
  history = [];
  celebrate = false;
  hour = 2;
  solvedShown = false;
  tool = level.def.stakes > 0 ? "stake" : "trellis";
  cursor = level.cells.findIndex((c) => c.t === "soil");
  progress.current = i;
  saveProgress(progress);
  els.levelNum.textContent = `${i + 1} / ${LEVELS.length}`;
  els.levelName.textContent = level.def.name;
  els.levelNote.textContent = level.def.note;
  els.win.hidden = true;
  els.hint.textContent = "";
  buildBoard();
  render();
}

function buildBoard() {
  els.board.style.setProperty("--cols", String(level.w));
  els.board.style.setProperty("--rows", String(level.h));
  els.board.innerHTML = "";
  const streaks = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  streaks.setAttribute("class", "streaks");
  streaks.setAttribute("viewBox", `0 0 ${level.w} ${level.h}`);
  streaks.setAttribute("preserveAspectRatio", "none");
  streaks.setAttribute("aria-hidden", "true");
  els.board.appendChild(streaks);
  for (let y = 0; y < level.h; y++) {
    const row = document.createElement("div");
    row.setAttribute("role", "row");
    row.className = "row";
    for (let x = 0; x < level.w; x++) {
      const i = y * level.w + x;
      const cell = level.cells[i];
      const b = document.createElement("button");
      b.type = "button";
      b.className = `cell cell-${cell.t}`;
      b.dataset.i = String(i);
      b.setAttribute("role", "gridcell");
      b.innerHTML = `<span class="shade-layer"></span><span class="glyph"></span><span class="ring"></span><span class="count"></span>`;
      b.addEventListener("click", () => {
        cursor = i;
        act(i);
      });
      b.addEventListener("focus", () => {
        cursor = i;
        updateTabStops();
      });
      b.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse" || previewCell === i) return;
        previewCell = i;
        render();
      });
      b.addEventListener("pointerleave", () => {
        if (previewCell !== i) return;
        previewCell = null;
        render();
      });
      row.appendChild(b);
    }
    els.board.appendChild(row);
  }
}

function focusBoard() {
  cellButtons()[cursor]?.focus();
}

function cellButtons() {
  return [...els.board.querySelectorAll<HTMLButtonElement>(".cell")];
}

function updateTabStops() {
  cellButtons().forEach((b, i) => (b.tabIndex = i === cursor ? 0 : -1));
}

function describeCell(i: number, shadedNow: boolean | null) {
  const c = level.cells[i];
  const x = i % level.w;
  const y = Math.floor(i / level.w);
  const where = `row ${y + 1}, column ${x + 1}`;
  const piece = placed.get(i);
  let what: string;
  if (piece) what = piece === "stake" ? "stake (press to remove)" : "trellis (press to remove)";
  else if (c.t === "soil") what = left(tool) > 0 || left(tool === "stake" ? "trellis" : "stake") > 0 ? `open soil (press to place a ${left(tool) > 0 ? tool : tool === "stake" ? "trellis" : "stake"})` : "open soil";
  else if (c.t === "plant") what = SPECIES_NAME(c.species);
  else what = { path: "path", rock: "rock", wall: "shed wall", tree: "pear tree" }[c.t];
  const light = shadedNow === null ? "" : shadedNow ? ", in shade" : ", in sun";
  return `${what}, ${where}${light}`;
}

function SPECIES_NAME(key: string) {
  return { S: "sunflower", F: "fern", L: "lettuce", M: "tomato", B: "strawberry", H: "hosta", C: "Biscuit the cat" }[key] ?? key;
}

function render() {
  const result = evaluate(level, placed);
  const buttons = cellButtons();
  const pc = previewCell;
  previewMap = pc !== null && playing === null && !placed.has(pc) && canPlace(level, pc) && left(tool) > 0 ? new Map(placed).set(pc, tool) : null;
  const pv = previewMap ? shadeMap(level, previewMap) : null;
  buttons.forEach((b, i) => {
    const c = level.cells[i];
    const piece = placed.get(i);
    const glyph = b.querySelector(".glyph")!;
    const key = piece ?? (c.t === "plant" ? c.species : c.t === "soil" || c.t === "path" ? "" : c.t);
    const html = key ? GLYPHS[key] : "";
    if (glyph.innerHTML !== html) glyph.innerHTML = html;
    b.classList.toggle("has-piece", !!piece);
    const layer = b.querySelector<HTMLElement>(".shade-layer")!;
    let shadedNow: boolean | null;
    if (hour === ALL_DAY) {
      const n = result.shade.reduce((a, s) => a + (s[i] ? 1 : 0), 0);
      layer.style.opacity = String(n / 5);
      b.querySelector(".count")!.textContent = n ? `${n}h` : "";
      shadedNow = null;
    } else {
      layer.style.opacity = result.shade[hour][i] ? "1" : "0";
      b.querySelector(".count")!.textContent = "";
      shadedNow = result.shade[hour][i];
    }
    const would = !!pv && (hour === ALL_DAY ? pv.some((s, h) => s[i] && !result.shade[h][i]) : pv[hour][i] && !result.shade[hour][i]);
    b.classList.toggle("would-shade", would);
    const status = result.plants.find((p) => p.cell === i);
    b.classList.toggle("plant-bad", !!status && hour !== ALL_DAY && !status.ok[hour]);
    b.classList.toggle("plant-happy", !!status && status.happy);
    b.classList.toggle("plant-sad", !!status && !status.happy);
    let label = describeCell(i, shadedNow);
    if (status) label += status.happy ? ", happy all day" : `, unhappy at ${status.ok.flatMap((o, h) => (o ? [] : [HOUR_LABELS[h]])).join(", ")}`;
    b.setAttribute("aria-label", label);
  });
  updateTabStops();
  renderStreaks();
  renderHours();
  renderPlants(result.plants);
  renderTray();
  const active = document.activeElement;
  els.undo.disabled = history.length === 0;
  els.clear.disabled = placed.size === 0;
  if ((active === els.undo && els.undo.disabled) || (active === els.clear && els.clear.disabled)) focusBoard();
  els.board.dataset.hour = String(hour);
  if (result.solved && !solvedShown && playing === null) {
    if (celebrate && !instantWin) {
      celebrate = false;
      play();
    } else showWin();
  }
  if (!result.solved) {
    solvedShown = false;
    els.win.hidden = true;
  }
}

// Soft shadow streaks from every standing thing, drawn in cell units. In the all-day
// view each hour's streak is drawn faintly, so the plot reads like a sundial.
function renderStreaks() {
  const svgEl = els.board.querySelector(".streaks");
  if (!svgEl) return;
  const hoursToDraw = hour === ALL_DAY ? [0, 1, 2, 3, 4] : [hour];
  let out = "";
  for (let i = 0; i < level.cells.length; i++) {
    const ht = heightAt(level, placed, i);
    if (!ht) continue;
    const cx = (i % level.w) + 0.5;
    const cy = Math.floor(i / level.w) + 0.5;
    for (const h of hoursToDraw) {
      const [dx, dy] = DIRS[h];
      const len = ht * LENGTH_FACTOR[h];
      const ex = Math.min(level.w - 0.3, Math.max(0.3, cx + dx * len));
      const ey = Math.min(level.h - 0.3, Math.max(0.3, cy + dy * len));
      out += `<line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" class="streak${hour === ALL_DAY ? " faint" : ""}"/>`;
    }
  }
  if (previewMap && previewCell !== null) {
    const i = previewCell;
    const ht = heightAt(level, previewMap, i);
    const cx = (i % level.w) + 0.5;
    const cy = Math.floor(i / level.w) + 0.5;
    for (const h of hoursToDraw) {
      const [dx, dy] = DIRS[h];
      const len = ht * LENGTH_FACTOR[h];
      const ex = Math.min(level.w - 0.3, Math.max(0.3, cx + dx * len));
      const ey = Math.min(level.h - 0.3, Math.max(0.3, cy + dy * len));
      out += `<line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" class="streak preview"/>`;
    }
  }
  svgEl.innerHTML = out;
}

function renderHours() {
  if (!els.hours.childElementCount) {
    // Built in on-screen order, west to east: All day, 4 pm ... 8 am (east is on the right).
    [...HOUR_LABELS, "All day"].map((label, h) => [label, h] as const).reverse().forEach(([label, h]) => {
      const b = document.createElement("button");
      b.dataset.h = String(h);
      b.type = "button";
      b.className = "hour";
      b.setAttribute("role", "radio");
      b.textContent = label;
      b.addEventListener("click", () => setHour(h));
      els.hours.appendChild(b);
    });
  }
  for (const b of els.hours.querySelectorAll<HTMLButtonElement>(".hour")) {
    const h = Number(b.dataset.h);
    b.setAttribute("aria-checked", String(h === hour));
    b.tabIndex = h === hour ? 0 : -1;
  }
  // East is on the right: the sun starts right, dips to the south, ends left.
  // The sun rides the dashed arc (a quadratic curve in a 400x90 box, drawn 90px tall).
  // East is on the right: 8 am sits at the right end, noon at the bottom, 4 pm at the left.
  const t = hour === ALL_DAY ? 0.5 : 1 - hour / 4;
  const x = (1 - t) ** 2 * 30 + 2 * (1 - t) * t * 200 + t ** 2 * 370;
  const y = (1 - t) ** 2 * 10 + 2 * (1 - t) * t * 150 + t ** 2 * 10;
  els.skySun.style.left = `${(x / 400) * 100}%`;
  els.skySun.style.top = `${y}px`;
  els.skySun.style.opacity = hour === ALL_DAY ? "0.35" : "1";
  els.skySun.innerHTML = GLYPHS.sun;
}

function renderPlants(plants: ReturnType<typeof evaluate>["plants"]) {
  els.plants.innerHTML = `<li class="plant-head" aria-hidden="true"><span></span><span></span><span class="dots">${["8", "10", "12", "2", "4"].map((t, h) => `<span class="dot-label${h === hour ? " now" : ""}">${t}</span>`).join("")}</span></li>`;
  const seen = new Map<string, number>();
  for (const p of plants) {
    const li = document.createElement("li");
    li.className = `plant ${p.happy ? "happy" : ""}`;
    const n = (seen.get(p.species.key) ?? 0) + 1;
    seen.set(p.species.key, n);
    const dots = p.species.needs
      .map((need, h) => {
        const cls = ["dot", `need-${need}`, p.ok[h] ? "ok" : "bad", h === hour ? "now" : ""].join(" ");
        const words = need === "any" ? "either" : need;
        return `<span class="${cls}" title="${HOUR_LABELS[h]}: ${words}${need === "any" ? "" : p.ok[h] ? ", met" : ", not met"}"></span>`;
      })
      .join("");
    const unmet = p.ok.flatMap((o, h) => (o ? [] : [HOUR_LABELS[h]]));
    li.title = p.species.blurb;
    li.innerHTML = `<span class="plant-glyph">${GLYPHS[p.species.key]}</span>
      <span class="plant-name">${p.species.name}</span>
      <span class="dots" role="img" aria-label="${p.happy ? "Happy all day" : `Not yet: ${unmet.join(", ")}`}">${dots}</span>`;
    els.plants.appendChild(li);
  }
}

function renderTray() {
  const kinds = (["stake", "trellis"] as PieceKind[]).filter((kind) => (kind === "stake" ? level.def.stakes : level.def.trellises) > 0);
  if (els.tray.dataset.level !== level.def.id) {
    els.tray.dataset.level = level.def.id;
    els.tray.innerHTML = "";
    for (const kind of kinds) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tool";
      b.dataset.kind = kind;
      b.title = kind === "stake" ? "Stake: 1 tall (key 1)" : "Trellis: 2 tall (key 2)";
      b.innerHTML = `<span class="tool-glyph">${GLYPHS[kind]}</span><span class="tool-name">${kind === "stake" ? "Stake" : "Trellis"}</span><span class="tool-count"></span>`;
      b.addEventListener("click", () => {
        tool = kind;
        render();
      });
      els.tray.appendChild(b);
    }
  }
  for (const b of els.tray.querySelectorAll<HTMLButtonElement>(".tool")) {
    const kind = b.dataset.kind as PieceKind;
    b.setAttribute("aria-pressed", String(tool === kind));
    b.querySelector(".tool-count")!.textContent = String(left(kind));
    b.setAttribute("aria-label", `${kind === "stake" ? "Stake" : "Trellis"}, ${left(kind)} left`);
  }
}

function act(i: number) {
  if (playing !== null) stopPlay();
  if (placed.has(i)) {
    history.push(new Map(placed));
    placed.delete(i);
    sound.pick();
    els.hint.textContent = "";
    render();
    return;
  }
  if (!canPlace(level, i)) {
    const c = level.cells[i];
    els.hint.textContent = c.t === "plant" ? "That bed is planted. Pieces go on open soil." : c.t === "path" ? "Keep the path clear. Pieces go on open soil." : "Pieces go on open soil.";
    sound.bump();
    return;
  }
  let kind = tool;
  els.hint.textContent = "";
  if (left(kind) <= 0) {
    const other: PieceKind = kind === "stake" ? "trellis" : "stake";
    if (left(other) > 0) {
      els.hint.textContent = `No ${kind === "stake" ? "stakes" : "trellises"} left, so that's a ${other}.`;
      kind = other;
      tool = other;
    } else {
      els.hint.textContent = "No pieces left. Press a placed piece to pick it up.";
      sound.bump();
      return;
    }
  }
  history.push(new Map(placed));
  placed.set(i, kind);
  celebrate = evaluate(level, placed).solved;
  sound.place(kind);
  render();
  setPiece(cellButtons()[i]);
}

function setHour(h: number) {
  if (playing !== null) stopPlay();
  hour = h;
  if (h !== ALL_DAY) sound.hour(h);
  render();
}

// Play the day: each hour, every plant answers. Happy beds glow, unhappy ones flash
// red with a low knock, so a failed plan tells you exactly when it fails.
function pulseHour(h: number) {
  const result = evaluate(level, placed);
  const buttons = cellButtons();
  let allOk = true;
  for (const p of result.plants) {
    const b = buttons[p.cell];
    const ok = p.ok[h];
    if (!ok) allOk = false;
    b.classList.remove("pulse-ok", "pulse-bad");
    void b.offsetWidth;
    b.classList.add(ok ? "pulse-ok" : "pulse-bad");
  }
  sound.hour(h);
  if (!allOk) sound.bump();
}

function play() {
  if (playing !== null) {
    stopPlay();
    render();
    return;
  }
  let h = 0;
  hour = 0;
  setPlayLabel(true);
  // Set the timer before the first render, so render() knows the day is playing
  // and holds the win card until the last hour.
  playing = window.setInterval(() => {
    h++;
    if (h > 4) {
      stopPlay();
      hour = ALL_DAY;
      render();
      return;
    }
    hour = h;
    render();
    pulseHour(h);
  }, 900);
  render();
  pulseHour(0);
}

function stopPlay() {
  if (playing !== null) window.clearInterval(playing);
  playing = null;
  setPlayLabel(false);
}

// The label is the button's only text, so textContent stays "Play the day" or "Stop".
function setPlayLabel(stop: boolean) {
  els.play.innerHTML = `${stop ? ICONS.stop : ICONS.play}${stop ? "Stop" : "Play the day"}`;
}

function showWin() {
  solvedShown = true;
  const firstTime = !progress.solved.includes(level.def.id);
  if (firstTime) progress.solved.push(level.def.id);
  saveProgress(progress);
  const last = levelIndex === LEVELS.length - 1;
  const allDone = progress.solved.length >= LEVELS.length;
  els.winTitle.textContent = last && allDone ? "The whole garden grows." : "Everything grows.";
  els.winText.textContent = last
    ? allDone
      ? "Every plot is planned. Thanks for gardening."
      : "That's the last plot. Some earlier plots are still waiting."
    : (() => {
        const toGo = LEVELS.length - progress.solved.length;
        return toGo === 0 ? "Every plot is grown." : toGo === 1 ? "1 plot to go." : `${toGo} plots to go.`;
      })();
  els.next.innerHTML = `${last ? "See all plots" : "Next plot"}${ICONS.next}`;
  els.win.hidden = false;
  develop(els.board, els.win);
  els.win.scrollIntoView?.({ block: "nearest", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  sound.win();
  updateProgressCount();
}

function updateProgressCount() {
  els.progressCount.textContent = `${progress.solved.length}/${LEVELS.length}`;
}

function openLevels() {
  els.levelGrid.innerHTML = "";
  LEVELS.forEach((def, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    const done = progress.solved.includes(def.id);
    b.className = `level-btn ${done ? "done" : ""} ${i === levelIndex ? "current" : ""}`;
    b.innerHTML = `<span class="level-n">${i + 1}</span><span class="level-t">${def.name}</span><span class="level-s">${done ? "Grown" : ""}</span>`;
    b.setAttribute("aria-label", `Plot ${i + 1}, ${def.name}${done ? ", solved" : ""}${i === levelIndex ? ", current" : ""}`);
    b.addEventListener("click", () => {
      els.levelsDialog.close();
      loadLevel(i);
    });
    li.appendChild(b);
    els.levelGrid.appendChild(li);
  });
  els.levelsDialog.showModal();
}

function moveCursor(dx: number, dy: number) {
  const x = Math.min(level.w - 1, Math.max(0, (cursor % level.w) + dx));
  const y = Math.min(level.h - 1, Math.max(0, Math.floor(cursor / level.w) + dy));
  cursor = y * level.w + x;
  previewCell = cursor;
  render();
  cellButtons()[cursor].focus();
}

els.board.addEventListener("keydown", (e) => {
  const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const m = moves[e.key];
  if (m) {
    e.preventDefault();
    moveCursor(m[0], m[1]);
  } else if (e.key === "Backspace" || e.key === "Delete") {
    if (placed.has(cursor)) act(cursor);
  }
});

els.hours.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    // The buttons run east to west (8 am on the right), so Left is later.
    const h = (hour + (e.key === "ArrowLeft" ? 1 : 5)) % 6;
    setHour(h);
    els.hours.querySelector<HTMLElement>(`[data-h="${h}"]`)?.focus();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !document.querySelector("dialog[open]")) {
      e.preventDefault();
      undo();
    }
    return;
  }
  if (document.querySelector("dialog[open]")) return;
  const k = e.key.toLowerCase();
  if (k === "1" && level.def.stakes) tool = "stake";
  else if (k === "2" && level.def.trellises) tool = "trellis";
  else if (k === "q") setHour(hour === ALL_DAY ? 4 : Math.max(0, hour - 1));
  else if (k === "e") setHour(hour === ALL_DAY ? 4 : Math.min(4, hour + 1));
  else if (k === "a") setHour(ALL_DAY);
  else if (k === "p") play();
  else if (k === "u") undo();
  else return;
  render();
});

function undo() {
  const prev = history.pop();
  if (!prev) return;
  stopPlay();
  placed = prev;
  celebrate = false;
  els.hint.textContent = "";
  sound.pick();
  render();
}

// The sun itself is a control: drag along the arc (or scroll over the sky) to move
// through the day. It snaps to the five hours. The hour buttons do the same by keyboard.
const sky = document.getElementById("sky")!;
const arc = sky.querySelector(".sky-arc") as Element;
let dragging = false;
function hourFromX(clientX: number) {
  const r = arc.getBoundingClientRect();
  const t = (((clientX - r.left) / r.width) * 400 - 30) / 340;
  return Math.min(4, Math.max(0, Math.round(4 * (1 - t))));
}
sky.addEventListener("pointerdown", (e) => {
  if ((e.target as Element).closest(".hours") || e.button !== 0) return;
  if (e.pointerType !== "mouse") {
    // On touch, only a press on (or right by) the sun starts a drag, so swipes still scroll.
    const r = els.skySun.getBoundingClientRect();
    const near = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < 44;
    if (!near) return;
  }
  dragging = true;
  sky.setPointerCapture?.(e.pointerId);
  sky.classList.add("dragging");
  const h = hourFromX(e.clientX);
  if (h !== hour) setHour(h);
});
sky.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const h = hourFromX(e.clientX);
  if (h !== hour) setHour(h);
});
const endDrag = () => {
  dragging = false;
  sky.classList.remove("dragging");
};
sky.addEventListener("pointerup", endDrag);
sky.addEventListener("pointercancel", endDrag);
let wheelAt = 0;
sky.addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const next = hour === ALL_DAY ? 2 : Math.min(4, Math.max(0, hour + (e.deltaY > 0 ? 1 : -1)));
    if (next === hour) return; // at either end of the day, let the page scroll
    e.preventDefault();
    const now = Date.now();
    if (now - wheelAt < 180) return;
    wheelAt = now;
    setHour(next);
  },
  { passive: false },
);

els.play.addEventListener("click", () => play());
els.undo.addEventListener("click", undo);
els.clear.addEventListener("click", () => {
  if (!placed.size) return;
  stopPlay();
  history.push(new Map(placed));
  placed = new Map();
  els.hint.textContent = "";
  render();
});
els.next.addEventListener("click", () => {
  if (levelIndex < LEVELS.length - 1) {
    loadLevel(levelIndex + 1);
    focusBoard();
  } else openLevels();
});
els.levelsBtn.addEventListener("click", openLevels);
els.helpBtn.addEventListener("click", () => els.helpDialog.showModal());
for (const d of [els.levelsDialog, els.helpDialog]) {
  d.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => d.close()));
  d.addEventListener("click", (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) d.close();
  });
}
const syncSound = () => {
  els.soundBtn.innerHTML = sound.enabled ? ICONS.soundOn : ICONS.soundOff;
  els.soundBtn.setAttribute("aria-label", sound.enabled ? "Sound on" : "Sound off");
  els.soundBtn.setAttribute("aria-pressed", String(sound.enabled));
};
els.soundBtn.addEventListener("click", () => {
  sound.enabled = !sound.enabled;
  progress.sound = sound.enabled;
  saveProgress(progress);
  syncSound();
});
for (const slot of document.querySelectorAll<HTMLElement>("[data-icon]")) {
  slot.outerHTML = ICONS[slot.dataset.icon as keyof typeof ICONS] ?? "";
}
const pieces = document.querySelector(".rule-pieces");
if (pieces) pieces.innerHTML = GLYPHS.stake + GLYPHS.trellis;
setPlayLabel(false);
syncSound();
updateProgressCount();
loadLevel(levelIndex);
if (!progress.seenHelp) {
  progress.seenHelp = true;
  saveProgress(progress);
  els.helpDialog.showModal?.();
  previewDay();
}

// First visit: while the help is open, the sun sweeps silently across the first plot,
// so the moving shadows are the first thing a new player sees. Closing the help puts
// the board back on the hour it showed before.
function previewDay() {
  const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!els.helpDialog.open || reduce) return;
  const before = hour;
  let h = 0;
  els.helpDialog.classList.add("preview");
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    window.clearInterval(timer);
    els.helpDialog.classList.remove("preview");
    if (playing === null) {
      hour = before;
      render();
    }
  };
  const tick = () => {
    if (!els.helpDialog.open) return stop();
    if (playing !== null) return;
    hour = h;
    render();
    h = (h + 1) % HOURS.length;
  };
  const timer = window.setInterval(tick, 1100);
  tick();
  els.helpDialog.addEventListener("close", stop, { once: true });
}

// Exposed for the scripted playthrough test.
(window as unknown as { sunplot: unknown }).sunplot = {
  levels: LEVELS.length,
  hours: HOURS.length,
  load: loadLevel,
  current: () => levelIndex,
};
