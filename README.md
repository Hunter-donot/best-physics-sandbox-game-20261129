# Tumbleworks — Physics Sandbox

[![Tumbleworks](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Hunter-donot/makefun-physics-sandbox-01/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Hunter-donot/makefun-physics-sandbox-01/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

**Tumbleworks** is a 2D physics sandbox you play in the browser. Build towers,
bridges, cars and catapults from beams, crates, balls, wheels and ropes, then
smash them with bombs, wrecking balls and gravity — and rebuild them better.

The engine is a from-scratch Verlet simulation: point particles, distance
sticks that snap under strain, circle collisions, friction and bounce, motor
wheels and swinging ropes. No physics library, no network, no build step —
just static files under `game/`, with system fonts and synth sounds made
live with WebAudio.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). Pick a tool from the toolbar, then click or drag on the scene.

| Tool | Key | What it does |
| --- | --- | --- |
| Beam | 1 | Drag to place a wooden beam between two points |
| Box | 2 | Click to drop a crate |
| Ball | 3 | Click to drop a heavy ball |
| Wheel | 4 | Click to drop a motor wheel that drives itself |
| Rope | 5 | Drag to hang a rope from a pinned point |
| Pin | 6 | Click a joint to pin it in place, or free it again |
| Bomb | 7 | Click to plant a bomb with a short fuse |
| Grab | 8 | Drag bodies around with the mouse |
| Eraser | 9 | Click or drag to delete parts |

One-click builds: **Tower**, **Bridge**, **Car**, **Dominoes**, **Catapult**.

Other keys: **Space** pause, **R** rebuild the scene, **C** clear the world.

## Challenges

- **Bridge the Gap** (+500): hold 3 crates on a bridge over the gap for 5 seconds.
- **Knock 'Em Down** (+350): topple all 3 red targets off the ledge.
- **Score a Goal** (+400): drop a ball into the hoop on the right.

Your score and best score show in the toolbar; the challenge panel tracks
each goal with a tick and a progress bar.

## Screenshots

The four screenshots in `screenshots/` are real renders of this game,
captured headless: the cover, a build in progress, a collapse, and play.

## Entry

This game was built for the make.fun bounty
[best-physics-sandbox-game-20261129-0300](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).
