# perihelion-mirrors

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/go1933/perihelion-mirrors/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/go1933/perihelion-mirrors/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Perihelion Mirrors** — a laser-mirror maze inside a star observatory.
Walk the brass corridors, rotate the mirrors to bend the star-lamp beam
onto every receiver (a prism splits it in the later chambers), open the
brass gates, collect star charts, and reach the telescope-dome EXIT.
Five chambers of rising depth — from one mirror in First Light to five
mirrors and four receivers in the Grand Perihelion, every chamber with a
unique beam solution at par — a star-map that fills gold as you walk, a
timed and counted run (time, moves, mirror turns, charts, score),
S/A/B/C chamber grades, a persistent best score, synthesized chimes,
and no network requests: the game is static files under `game/`.

Controls: WASD / arrows walk · SPACE or click rotates a mirror ·
click a floor tile to walk there · keys 1–5 jump to a chamber on the
title screen · R restart · P pause · M mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080/
```

Hand-in check (writes `game/`, `screenshots/` and `dossier.json` to `out/`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
