# Not On The Menu!

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/bilhokista/turkey-escape-20261128/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/bilhokista/turkey-escape-20261128/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**A Thanksgiving turkey escape in cel-shaded 3D.** Tom the turkey has one plan this Thanksgiving: don't be dinner. You sneak, flap and sprint him 584 metres across the farmyard, through the big red barn and the farmhouse kitchen, and out to the woods, with Farmer Grubb and his carving knife right behind you.

![Tom hops a sliding carving knife while the oven blasts and Farmer Grubb gives chase](screenshots/1-kitchen-chase.jpg)

| Title | Hiding in the farmyard | Caught! |
| --- | --- | --- |
| ![Title screen](screenshots/2-title.jpg) | ![Tom hides in a hay bale while the farmer searches](screenshots/3-farmyard-hiding.jpg) | ![The dinner-table ending](screenshots/4-caught-dinner.jpg) |

## The escape

- **Four stages that get harder as you go.** In *the farmyard* you deal with mud, runaway pumpkins and nosy hens. *The big red barn* adds rolling barrels, stalls and stacked crates. In *the pantry and kitchen*, ovens blast fire across the floor and giant carving knives skid out of the counters. Last comes *the dash for the woods*, through logs and brambles, with the farmer at his fastest. Each stage widens his view and speeds him up.
- **A farmer who hunts you.** His vision cone shows on the ground and his state shows on the HUD:
  - **PATROL:** he strolls ahead of you. While you stand in his cone, a "?" fills up over his head.
  - **CHASING:** "!" goes up when he spots you, and he runs you down. In the kitchen and the woods he also throws his knife, after a red aim line warns you.
  - **SEARCHING:** he loses you behind cover and goes to look.
  - **CORNERING:** when he gets close he winds up and dives at a red target ring. Sidestep or jump over him and he faceplants, seeing stars.
- **Your tricks:**
  - **Dash** on a stamina bar.
  - **Jump and flutter** over knives, barrels and logs.
  - **Hide** in hay bales, behind flour sacks, under tablecloths and in berry bushes, with your tail feathers sticking out.
  - Running past a hen makes it squawk, which brings the farmer over.
  - If he *sees* you dive into a hiding place, he will check that spot, so get out.
- **Turn his traps on him.** The hazards hurt the farmer too. Lead him through an oven blast, a skidding knife or a runaway barrel and he goes down seeing stars (HIS BEARD'S ON FIRE!, BOWLED HIM OVER!).
- **Three feathers.** A knife, the oven, a barrel or his grab each cost one. Lose the last and you are the main course. Cross the freedom line and you are free.
- **Points for nerve.** You score for distance and corn, and for tricks: CLOSE SHAVE, FEATHER-THIN, KNIFE HOP, LEAPFROG, DODGED, SNUCK PAST, SHOOK HIM OFF, and catching the farmer in a hazard. Tricks build a combo multiplier. Your best score is saved, and each run ends with a rank, from *Giblet Gravy* to *Legend of the Woods*.
- **Sound with no sound files.** Gobbles, footsteps, the alert sting, knife whooshes, the oven roar, a slide-whistle faceplant, a sad trombone and a looping hoedown are all synthesized with WebAudio. The music speeds up during a chase and hushes while you hide.

## Controls

| Key | Action |
| --- | --- |
| W A S D / arrow keys | run |
| Space (hold) | jump, then flutter |
| Shift / left mouse | dash |
| E | hide / come out |
| P / Esc | pause |
| M | sound on / off |
| Enter / click | start, restart |

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. The game is the plain static files in `game/` (ES modules plus a vendored three.js r170 build), with no build step and no network requests.

`?shot=play|stealth|barn|woods|title|caught|escaped&seed=1` stages a moment of the real game for a screenshot. `node tools/take-screenshots.cjs` renders the four screenshots listed in `shots.json` with headless Chromium. `node tools/play-test.cjs` plays a run with simulated keys, and `node tools/soak-test.cjs` lets a simple bot play whole runs on several seeds and reports how each one ended. All three need Playwright; set `PLAYWRIGHT_PATH` if it is not installed locally.

## How it is built

| Path | Job |
| --- | --- |
| `game/src/main.js` | boot, screen flow and the fixed-step loop |
| `game/src/game/escape-run.js` | the rules of a run: feathers, stages, tricks, endings |
| `game/src/actors/farmer-ai.js` | the farmer's patrol / search / chase / corner / stunned brain |
| `game/src/actors/turkey-controller.js` | Tom's running, dashing, fluttering and hiding |
| `game/src/hazards/` | ovens, carving knives, rolling pumpkins and barrels, chickens |
| `game/src/world/` | stages, level layout, lighting, camera, particles, batching, end scenes |
| `game/src/models/` | the toon look and every model, built from primitives in code |
| `game/src/ui/` | HUD, menus and event feedback |
| `game/src/audio/` | synthesized sound effects and music |
| `main.ts` | hands the game in: copies `game/` and `screenshots/` and writes `dossier.json` |

Everything in `game/src` was written for this entry. `game/vendor/three.module.min.js` is three.js r170 (MIT), included unchanged. MIT licensed (see `LICENSE`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=bj37dpr2&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
