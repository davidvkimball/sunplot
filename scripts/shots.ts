// Screenshot helper: node scripts/shots.ts <outDir> [baseUrl] [--reduce]
// Shoots the first screen, a plot mid-play and a solved plot at 390 and 1440 wide.
// Uses playwright-core from the page-check deps and the installed Edge.
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { LEVELS } from "../src/lib/levels.ts";
import { parseLevel, solve } from "../src/lib/sun.ts";

const require = createRequire(join(homedir(), ".cache", "page-check", "package.json"));
const { chromium } = require("playwright-core");
const [out, base = "http://localhost:4401/"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const reduce = process.argv.includes("--reduce");
mkdirSync(out, { recursive: true });
const PLAY = 4;
const sol = [...solve(parseLevel(LEVELS[PLAY]))!.placed];

const browser = await chromium.launch({ executablePath: process.env.BROWSER ?? (process.platform === "win32" ? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" : "/usr/bin/chromium"), args: ["--mute-audio"] });
for (const vp of [{ w: 390, h: 844, m: true }, { w: 1440, h: 900, m: false }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: vp.m, hasTouch: vp.m, deviceScaleFactor: vp.m ? 2 : 1, reducedMotion: reduce ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const sfx = reduce ? "-reduced" : "";
  await page.goto(base);
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(out, `title-${vp.w}${sfx}.png`) });
  await page.evaluate((cur) => {
    localStorage.setItem("sunplot:v1", JSON.stringify({ solved: [], current: cur, sound: false, seenHelp: true }));
    (window as any).sunplotInstantWin = true;
  }, PLAY);
  await page.addInitScript(() => ((window as any).sunplotInstantWin = true));
  await page.reload();
  await page.waitForTimeout(400);
  const [c0, k0] = sol[0];
  await page.click(`.tool[data-kind="${k0}"]`).catch(() => {});
  await page.click(`.cell[data-i="${c0}"]`);
  await page.click(`.hour[data-h="3"]`);
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(out, `play-${vp.w}${sfx}.png`) });
  await page.click("#levels-btn");
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, `plots-${vp.w}${sfx}.png`) });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  for (const [c, k] of sol.slice(1)) {
    await page.click(`.tool[data-kind="${k}"]`).catch(() => {});
    await page.click(`.cell[data-i="${c}"]`);
  }
  await page.click(`.hour[data-h="5"]`);
  await page.waitForTimeout(700);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(out, `end-${vp.w}${sfx}.png`) });
  if (!vp.m) await page.screenshot({ path: join(out, `end-${vp.w}${sfx}-full.png`), fullPage: true });
  else await page.screenshot({ path: join(out, `end-${vp.w}${sfx}-full.png`), fullPage: true });
  await ctx.close();
}
await browser.close();
console.log("shots in", out);
