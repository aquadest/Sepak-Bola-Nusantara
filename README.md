# Liga Nusantara — Road to Glory

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/aquadest/Sepak-Bola-Nusantara/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/aquadest/Sepak-Bola-Nusantara/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A full 11-vs-11 broadcast-angle Indonesian football game built with pure HTML5 Canvas 2D, ES modules, and WebAudio synthesis. Zero external assets, zero dependencies, 100% offline.

Created by **Aquadest**.

## Game Modes

- **Pertandingan Cepat (Quick Match):** Pick any two of the 8 fictional Indonesian clubs, choose Day/Night and Clear/Rain conditions, and take the pitch.
- **Turnamen Piala Nusantara (8-Team Knockout Tournament):** Battle through Perempat Final, Semifinal, and Final with live bracket progression, simulated parallel fixtures, extra time + penalty shootouts on draws, and a golden trophy ceremony.
- **Latihan Penalti (Penalty Practice):** 10-kick shootout challenge against a reactive AI goalkeeper with aim reticle and shot power meter.
- **Tonton AI vs AI (Watch Mode):** Sit back and watch full tactical 11-vs-11 AI matches at 1x, 2x, or 4x speed with live Bahasa Indonesia broadcast commentary.

## Features

- **11-vs-11 Tactical Match Engine:** Formations (`4-3-3`, `4-4-2`, `3-5-2`, `4-2-3-1`), dynamic team shape shifting with the ball, pressing, marking, stamina drain & recovery, and smart goalkeeper positioning and diving saves.
- **3D-Lite Ball Physics & Full Rules:** Turf friction, ball height (`z`) with shadow, slight curve/spin, post/crossbar bounces, rippling goal nets, throw-ins, corners, goal kicks, fouls, yellow/red cards, direct/indirect free kicks, offsides, penalties, extra time, and penalty shootouts.
- **8 Fictional Indonesian Clubs:** Complete 11-player squads with custom kits (stripes, hoops, sash), individual stats (pace, shooting, passing, defending), and team formations.
- **Broadcast Presentation:** Scoreboard bug, possession & goal lower-thirds, Bahasa Indonesia live commentary ticker, tactical minimap/radar, animated stadium crowd, sponsor boards, floodlights, rain effects, goal celebrations, skippable instant goal replays, and full match statistics.
- **Procedural WebAudio:** Synthesized pea-whistle, kick thumps, post clangs, crowd ambience loop, goal roar, and UI feedback with instant mute toggle.

## How to Play (Controls)

| Input | Action |
| --- | --- |
| `W A S D` / `Arrow Keys` | Move active player & aim passes / shots |
| `Shift` | Sprint (drains stamina) |
| `J` / `Z` / `Mouse Click` | Short Pass (attack) · Stand Tackle (defense) |
| `K` / `X` | Through Pass |
| `L` / `C` | Hold to charge Shot, release to shoot (attack) · Slide Tackle (defense) |
| `Space` / `Q` | Switch active player · Skip goal replay |
| `P` / `Esc` | Pause / Match Stats & Controls |
| `+` / `-` / `F` | Cycle match speed (`1x` / `2x` / `4x`) |
| `M` | Toggle audio mute |

## Running Locally

```bash
node serve.ts
```

Then open `http://localhost:8080` in desktop Chrome.

To build the submission package:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT License — Copyright (c) 2026 Aquadest. See [LICENSE](LICENSE).
