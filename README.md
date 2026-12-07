# senja-strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/blue-tama/senja-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/blue-tama/senja-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Senja Strikers** is a complete 2D soccer game played in the browser: Senja FC
(sunset orange) host Lawu Utd (forest green) in a dusk derby under the
floodlights. You control the Senja outfielder nearest the ball — pass your way
up the pitch, pick your moment, and shoot before the press closes you down.

What is in the game:

- A full match: kick-off, two 90-second halves, half-time, and a full-time
  screen with the result and a restart.
- Passing, shooting and pressing: teammates make supporting runs, the two
  nearest opponents press the carrier, defenders can poke the ball loose,
  and the keeper tracks the ball and rushes out at shots.
- Stamina: sprinting drains a player's legs and tired players run slower,
  so shaping a move beats chasing the ball.
- Feel: passes travel with a lead, shots rise and dip with a spinning ball
  and a shrinking shadow, and the crowd jumps and roars when the ball
  crosses the line.
- Keyboard and mouse: move with WASD or the arrow keys, pass with Space,
  shoot with K, sprint with Shift, pause with P, mute with M — or click the
  pitch to pass there and click near the goal to shoot.
- Original art, names and sounds: every sound is synthesized with WebAudio,
  every sprite is drawn on canvas, nothing is loaded from the network.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser and press Enter (or
click) to kick off. No build step, no network requests, no install.

## How it is built

The source is split by job, one file per concern:

- `game/src/config.js` — pitch, teams, match and AI constants
- `game/src/physics.js` — ball physics, movement and separation
- `game/src/ai.js` — squads, pressing, passing, shooting and stamina
- `game/src/match.js` — clock, score, phases and restarts
- `game/src/render.js` — pitch, crowd, players, ball and HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `game/src/main.js` — the game loop and wiring

<sub>Entered on [make.fun](https://make.fun/?ref=61rbbv6y&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
