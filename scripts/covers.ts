// Listing images: node scripts/covers.ts [baseUrl]
// docs/cover.png (last plot, all day), docs/shot-morning.png (the shed plot at 8 am),
// docs/shot-phone.png (a phone at 10 am) and public/social.png.
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import { LEVELS } from "../src/lib/levels.ts";
import { parseLevel, solve } from "../src/lib/sun.ts";

const require = createRequire(join(homedir(), ".cache", "page-check", "package.json"));
const { chromium } = require("playwright-core");
const base = process.argv[2] ?? "http://localhost:4401/";
const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const browser = await chromium.launch({ executablePath: process.env.BROWSER ?? (process.platform === "win32" ? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" : "/usr/bin/chromium"), args: ["--mute-audio"] });

async function shoot(file: string, w: number, h: number, plot: number, hour: number, solved: boolean, partial = 0) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript((cur: number) => {
    localStorage.setItem("sunplot:v1", JSON.stringify({ solved: [], current: cur, sound: false, seenHelp: true }));
    (window as any).sunplotInstantWin = true;
  }, plot);
  await page.goto(base);
  await page.waitForTimeout(400);
  const sol = [...solve(parseLevel(LEVELS[plot]))!.placed];
  for (const [c, k] of solved ? sol : sol.slice(0, partial)) {
    await page.click(`.tool[data-kind="${k}"]`).catch(() => {});
    await page.click(`.cell[data-i="${c}"]`);
  }
  await page.click(`.hour[data-h="${hour}"]`);
  await page.waitForTimeout(700);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(root, file) });
  await ctx.close();
}

await shoot("docs/cover.png", 1500, 1000, 13, 5, true);
await shoot("docs/shot-morning.png", 1440, 900, 9, 0, false, 1);
await shoot("docs/shot-phone.png", 390, 1100, 5, 1, false, 1);
await shoot("public/social.png", 1200, 630, 13, 5, true);
await browser.close();
console.log("covers written");
