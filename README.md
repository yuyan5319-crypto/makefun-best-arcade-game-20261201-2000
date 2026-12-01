# Void Courier

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/yuyan5319-crypto/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/yuyan5319-crypto/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Void Courier** — fly a courier ship through an asteroid field, deliver glowing cargo pods, and blast the rocks apart before they blast you. Chained pod pickups raise a combo multiplier (up to x5); clearing a wave pays a bonus and the next wave comes in thicker. From wave 3, dart drones hunt you and shoot back. Three hulls, shield / rapid-fire / pod-magnet power-ups, synth sound effects and a bass pulse — all drawn and synthesised in code, no assets, no network.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080.

## Controls

- **WASD / arrow keys** — fly
- **Mouse** — aim
- **Click / Space** — fire
- **P / Esc** — pause
- **M** — mute
- **Enter** — launch / play again

## How it plays

- Touch a glowing pod: +25 points, times your combo multiplier. Grab pods within 4 seconds of each other to build the combo; taking a hit resets it.
- Shoot rocks: big rocks split into mediums, mediums into smalls. Small 10, medium 20, big 40 points.
- Clear every rock in a wave for a wave bonus (+100 × wave). Dart drones (wave 3+) are worth 50 and fire back.
- Destroyed rocks sometimes drop a power-up: **S** shield, **R** rapid fire, **M** pod magnet (8 s each).
- Three hulls. Lose them all and the run ends with your final score, wave reached and best score.

## Layout

- `game/` — the game itself: `index.html` plus ES modules under `src/` (simulation, rendering, input, synthesised audio). No build step, no external requests.
- `main.ts` — the make.fun hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — real renders of the game's own code (title, gameplay, game over), staged with `?shot=start|play|end&seed=7`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=silver-puffin-43&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
