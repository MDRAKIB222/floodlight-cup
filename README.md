# floodlight-cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/MDRAKIB222/floodlight-cup/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/MDRAKIB222/floodlight-cup/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**FLOODLIGHT CUP** — chain passes to wake the crowd: noise is your extra man.

A 7v7 floodlit soccer cup in plain canvas. Eight fictional clubs, three
weathers, and one loud idea: every pass you chain raises the crowd meter,
and a roaring crowd pays you pace and shot power. Lose the ball and the
ground goes quiet. Shape the move, don't chase it.

- 8 invented clubs with kits, styles (pressing / possession / counter /
  direct), scout reports and mottos; quarter-final → semi → final
- Complete match: two 90-second halves, scorebug, clock, half-time card,
  full-time stats, throw-ins, corners, goal kicks, fouls and free kicks
- Passing with weight, through balls into space, hold-and-release shooting
  that rises off its shadow, keepers who dive and parry, posts that clang
- Stamina and pressing: sprint on a bar, lunge to tackle, get beaten and
  you stumble; AI teams press, contain, counter and keep the ball by style
- Weather per tie: clear, rain (the ball skids, grip −18%), fog (short
  sight, late keepers), announced on the HUD like a racing board
- Drawn cup ties go to golden goal, then a penalty shootout where corners
  score and the keeper reads a telegraphed aim
- Synthesized sound only: whistle, kicks, post, and a crowd bed whose
  volume follows the meter — noise you can hear is the man you earned

## Play

```sh
node serve.ts
```

Then open http://localhost:8080. Pick a club (click or 1–8), kick off with
Enter. **WASD** move, **mouse** aim, **click** pass, **Q** through ball,
hold **right mouse** to charge a shot and release to strike, **Shift**
sprint, **Space** press/tackle, **E** switch player. No network, no
account, just the lights.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

SPDX-License-Identifier: MIT
