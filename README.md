# pocket-league-night-cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/octaairi3/pocket-league-night-cup/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/octaairi3/pocket-league-night-cup/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Pocket League: Night Cup** — an original 7-a-side soccer game for keyboard and mouse, played under the floodlights. You lead the Crimson Comets against the Azure Waves through a three-round cup run — quarter-final, semi-final, final — and lose and the run ends. Shape a move with led passes and through balls (the lane you are opening is drawn on the pitch), overlap down the wing, and break at pace when the press is beaten. Defend with a formation that breathes with the ball: pressing hunts in pairs on the trigger while cover defenders cut the passing lane to the most dangerous open man, and standing and slide tackles carry real foul risk — a foul in the box is a penalty, taken from the spot against a keeper who reads your pick. Charge shots that rise toward the corners past diving keepers, swing corners onto near-post and far-post runs, and manage sprint stamina across two halves — pressing and hero runs are stamina-gated, so a spent team has to play it earlier. A broadcast scoreboard carries crests, possession, shots and a momentum meter, live commentary narrates the match, and the crowd swells as attacks build and erupts at every goal. Real restarts — throw-ins, corners, goal kicks, free kicks with a wall, penalties — and a golden goal if it is level at full time.

Controls: WASD / arrow keys move, the mouse aims, Space or click passes, L plays a through ball, hold J or the right mouse button to charge a shot, Shift sprints, C switches player, Space tackles and J slides when defending, J or click strikes a penalty, P pauses, M mutes. Three difficulties (Amateur, Pro, Legend) and 2/3/4-minute matches.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is plain static files under `game/` with no build step and no network requests; any static HTTP server can serve `game/index.html`. `main.ts` (Node 22) hands the entry in by copying `game/` and `screenshots/` to the output directory and writing the dossier with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
