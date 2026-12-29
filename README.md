# Frostbite Rink — a curling game

[![Make the best curling game](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
![Rank](https://make.fun/badge/best-curling-game-20261228-2125/masaji129980-crypto/best-curling-game-20261228-2125-entry/rank.svg)
![Reward](https://make.fun/badge/best-curling-game-20261228-2125/masaji129980-crypto/best-curling-game-20261228-2125-entry/reward.svg)

[Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete curling game that runs from plain static files in a desktop
browser — no build step, no network requests, no libraries. You are the
Frost Foxes (red) against the Polar Bears (yellow) across 4 ends at the
fictional Frostbite Rink.

## How to play

- **Aim** with the mouse — a dotted guide shows the stone's path — or
  with the Left/Right arrow keys.
- **Set the weight** with the mouse wheel or the Up/Down keys: a light
  guard, a draw to the button, or a full take-out.
- **Pick the turn** with `1` (in-turn, curls left) or `2` (out-turn,
  curls right).
- **Throw** with a click or the Space bar.
- **Sweep** while the stone slides by holding the mouse button or `S`:
  sweeping carries the stone further, straighter, and paints a brush
  trail on the ice.
- The team with the **hammer** throws the last stone of the end. Score
  one point per stone closer to the button than the opponent's closest
  stone; the team that scores gives the hammer away. After 4 ends the
  higher score wins — press `R` to play again.

## What is in the game

- A top-down sheet with the house (12/8/4-foot rings and button), hog
  line, tee line, back line and hacks, plus boards, benches and banners
  around the rink.
- Real curling physics: stones slide with friction, curl with the turn,
  collide and take each other out, and are removed when they stop short
  of the hog line, leave the sheet, or pass the back line.
- An AI skip that draws to the button, throws guards, and takes out a
  red stone sitting shot.
- A live scoreboard showing the end, the score, the hammer and the
  stones left, plus a shot-stone readout and a weight bar.
- Synthesised sound (WebAudio only): throw whoosh, collision knocks,
  brush swish and a scoring chime — no audio files.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page, canvas and styles.
- `game/src/config.js` — sheet, house, physics and match constants.
- `game/src/physics.js` — sliding, curling, sweeping, collisions, scoring.
- `game/src/state.js` — ends, hammer, throws and match flow.
- `game/src/ai.js` — the Polar Bears skip: draws, guards, take-outs.
- `game/src/input.js` — mouse and keyboard aiming, weight and sweeping.
- `game/src/render.js` — all canvas drawing: rink, sheet, stones, HUD.
- `game/src/audio.js` — WebAudio sound effects, no audio files.
- `game/src/main.js` — bootstrap, game loop and screenshot scenes.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.

## License

MIT — see `LICENSE`.
