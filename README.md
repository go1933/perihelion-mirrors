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
unique beam solution at par — a gold trail that fills behind you as you
walk, a timed and counted run (time, moves, mirror turns, charts,
score), S/A/B/C chamber grades, a persistent best score, synthesized
chimes, and no network requests: the game is static files under `game/`.

Controls: WASD / arrows walk · SPACE or click rotates a mirror ·
click a floor tile to walk there · keys 1–5 jump to a chamber on the
title screen · R restart · P pause · M mute.

The loop reads in three steps on the title screen: **1 WALK** the maze,
**2 ROTATE MIRRORS** to bend the beam, **3 LIGHT ALL → EXIT**. The maze
is full-bleed under one thin HUD strip that always shows lit progress
(`LIGHT THE RECEIVERS ◆◆◇ 2/3`); unlit receivers are marked LIGHT ME,
and the EXIT dome carries a beacon column so the goal reads at
thumbnail size.

Screenshots are real renders of the game code at staged, deterministic
positions (`?shot=cover|first|grand|win` in `game/src/main.js`):
mirrors already turned, trail already walked, counters already
earned. The cover is mid-action — Grand Perihelion one mirror turn
from solved, 3 of 4 receivers lit.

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
