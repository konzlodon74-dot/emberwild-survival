# Emberwild

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/konzlodon74-dot/emberwild-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/konzlodon74-dot/emberwild-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Bounty: https://make.fun/bounty/best-survival-game-20261130-2200

**Emberwild** is an original 2D top-down survival game that runs entirely in the browser — no build step, no network, no external assets. Every sprite is drawn on a canvas.

## The game

You wake in a wildwood with empty hands. By day you gather: chop pines for wood, mine grey rocks for stone, and pick purple berry bushes to eat. Spend what you gather on a stone axe (gather twice as fast), a torch, wooden walls, and — most importantly — a campfire. When the sun sets, emberwolves with glowing eyes close in from the treeline. Firelight repels them; darkness does not. Watch your health and hunger bars, eat berries before you starve, and see how many days you can survive.

Features:

- Day/night cycle with a live clock and smoothly changing light
- Health and hunger readouts
- Gathering (trees, rocks, berry bushes) and a 5-slot inventory
- Crafting and building: campfire, wall, torch, stone axe
- Night emberwolves that chase and bite; campfire/torch light repels them
- Canvas-drawn original art, fully offline

## Controls

| Input | Action |
|---|---|
| WASD / arrow keys | Move |
| Mouse | Aim |
| Click or E | Gather / attack |
| 1–4 | Select build or craft (campfire, wall, torch, axe), then click to place |
| F | Eat a berry |

## Run it

Open `game/index.html` in desktop Chrome (double-click works), or serve the folder:

```sh
python3 -m http.server -d game 8000
# then open http://localhost:8000
```

Screenshot staging scenes are built in: `index.html?shot=day`, `?shot=night`, `?shot=craft`.

## Layout

- `game/index.html` / `game/style.css` — page shell and HUD
- `game/world.js` — terrain, resource nodes, day/night cycle, lighting
- `game/player.js` — survivor movement, gathering, eating
- `game/enemies.js` — emberwolves
- `game/crafting.js` — recipes, crafting, building
- `game/hud.js` — bars, clock, inventory, toasts
- `game/main.js` — boot, input, game loop
- `main.ts` — entry builder: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`

## License

MIT — see `LICENSE`.
