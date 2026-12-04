[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200&ref=e9k2541y)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/farcasteralpha/makefun-best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/farcasteralpha/makefun-best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# VELA DRIFT — Survey of the Vela System

A complete, original space exploration game that runs in the browser.
Pure canvas and vanilla JavaScript, no libraries, no build step, no
network requests: serve `game/` with any static server and open
`game/index.html` in desktop Chrome to play.

You are the survey pilot of the SS Lumen, alone in the Vela system.
Chart six sites — five worlds and the Shattered Belt — scan what each
one is hiding, haul the cargo home to Port Meridian, and file the
report. Fuel is finite, the sun is hot, the Belt is full of rocks, and
solar flares knock your scanners offline. Plan every leg.

## How to play

- **WASD / arrows** — thrust (the ship drifts: thrust is a decision)
- **Mouse** — hover a world for its hint, click it to set your course
- **E** — scan a world in range / dock at Port Meridian (refuel, file the report)
- **P / Esc** — pause, **M** — mute, **R** — instant restart, **Enter** — start

## What is in the system

- **Six sites worth reaching** — Thalos the lava world (Xenocrystal),
  Mirell the ocean world (Water Ice), Kessar the gas giant (Helium-3),
  Veyne the relic desert (Ancient Relics), Ostral the glacier moon
  (Cryo Samples), and the Shattered Belt (Ferric Ore).
- **A resource figure that matters** — every discovery pays credits and
  fills the cargo hold, shown in the side panel with the running total.
- **A log of what was found** — the Survey Log records each discovery
  with its Sol timestamp, plus the mission clock and objectives.
- **Fuel and time as route decisions** — thrust burns fuel, Port
  Meridian is the only refuelling point, and drifting fuel canisters
  are the only help in deep space. Run dry far from home and you are
  stranded.
- **Hazards with teeth** — asteroid impacts cost hull, flying too close
  to Vela Prime cooks it, and solar flares shut scanning down until
  they pass.
- **Feel** — engine flame and drift, a scan ring that answers, a
  discovery burst with a chime, floating credit popups, and a full
  WebAudio synth soundtrack. No audio files, no downloads.
- **A real ending** — survey all six sites, dock, file the report, and
  take your grade: S for a flawless survey, down to C for limping home.

## Running it

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are staged renders of the game itself (`shots.json`):
`1-start.jpg` the briefing, `2-play.jpg` a flight with a course set,
`3-survey.jpg` a scan landing on Mirell, `4-complete.jpg` the filed
report. Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts`.
