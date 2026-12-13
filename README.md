# Sunplot

**A garden puzzle played across one summer day.** You place a few stakes and trellises in a small plot. The sun crosses the sky from 8 to 4, the shadows swing around, and every plant needs its own share of light.

**Play it:** https://sunplot-game.netlify.app

![Sunplot: the all-day view of the last plot, where every hour's shadow fans out like a sundial](docs/cover.png)

## How it plays

- The plot is seen from above with north at the top. The sun rises in the east, swings through the south and sets in the west, so shadows fall west at 8, north at noon and east at 4. Early and late shadows are long.
- Every plant shows five dots, one per hour. A sunflower wants sun at every hour, a fern wants shade from 10 to 2, lettuce wants shade at noon and 2, strawberries want morning sun and a cool afternoon, a hosta wants shade all day, and Biscuit the cat needs shade for a 2 pm nap.
- A trellis is twice as tall as a stake and casts a shadow twice as long. The shed wall and the pear tree cast shadows too.
- Every piece you're given is needed. 14 plots, each checked by a solver.
- Point at an empty bed (or move the keyboard cursor onto it) and a ghost shadow shows where your selected piece would cast, so you can try ideas before placing anything. On a first visit, the sun sweeps across the first plot behind How to play.
- Drag the sun along its arc (or scroll over the sky, or pick an hour) to see any time of day. Press **Play the day** and every plant answers hour by hour: happy beds glow, unhappy ones flash yellow. When a plan works, the day plays by itself so you watch the shadows arrive. Pick **All day** to see every hour's shadow at once, like a sundial.

Keys: arrows move around the plot, Enter or Space places or removes, 1 and 2 pick stake or trellis, Q and E step through the day, A shows all day, P plays the day, U undoes.

![Morning on the shed plot: long shadows fall west](docs/shot-morning.png)

<img src="docs/shot-phone.png" alt="Sunplot on a phone at 10 am" width="300">

## Run it

```sh
pnpm install
pnpm dev        # local dev server
pnpm test       # engine, all 14 plots, and a scripted run through the real UI (30 tests)
pnpm build      # static site in dist/, works from any subpath or sandboxed iframe
```

## How it's built

- Astro and plain TypeScript. The one runtime dependency is Motion's 2.5 KB mini animate, for the piece settling and the win. Every picture is an SVG drawn in code and every sound is synthesized with Web Audio. Borrowed pieces and their licenses are in [CREDITS.md](CREDITS.md).
- `src/lib/sun.ts` is the whole game: shadow casting on a grid, plant needs per hour, and a solver that finds the fewest pieces.
- `scripts/gen.ts` searched thousands of random plots for ones where every piece is needed and the minimal answers are few. The tests check each plot is unsolved at the start, solvable, and needs its full allowance.
- `test/play.test.ts` plays every plot through the real interface in happy-dom, in order, and checks undo, keyboard play, the all-day view and saved progress.

Made by David V. Kimball with Claude Code (AI coding assistant). Design, level choice and direction by David.

## License

MIT
