# pocket-league-night-cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/octaairi3/pocket-league-night-cup/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/octaairi3/pocket-league-night-cup/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Pocket League: Night Cup** — an original 7-a-side soccer game for keyboard and mouse, played under the floodlights. You lead the Crimson Comets against the Azure Waves: shape a move with led passes and through balls (the lane you are opening is drawn on the pitch), press with standing and slide tackles (mind the fouls) while cover defenders cut the passing lane to the most dangerous open man, charge shots that rise toward the corners past diving keepers, and manage your sprint stamina across two halves — pressing and hero runs are stamina-gated, so a spent team has to play it earlier. Goalkeepers track the ball, rush loose balls, stretch at full length and parry heavy shots; the crowd swells as attacks build and erupts at every goal. Real restarts — throw-ins, corners, goal kicks, free kicks — and a golden goal if it is level at full time.

Controls: WASD / arrow keys move, the mouse aims, Space or click passes, L plays a through ball, hold J or the right mouse button to charge a shot, Shift sprints, C switches player, Space tackles and J slides when defending, P pauses, M mutes. Three difficulties (Amateur, Pro, Legend) and 2/3/4-minute matches.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is plain static files under `game/` with no build step and no network requests; any static HTTP server can serve `game/index.html`. `main.ts` (Node 22) hands the entry in by copying `game/` and `screenshots/` to the output directory and writing the dossier with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
