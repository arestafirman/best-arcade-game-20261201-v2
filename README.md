# NIGHT SHIFT RAMEN

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/arestafirman/best-arcade-game-20261201-v2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/arestafirman/best-arcade-game-20261201-v2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Lempar mangkuk ramen ke pelanggan yang lapar — sebelum kesabaran mereka habis!**

A one-button arcade game set in a neon ramen stall at night. Customers slide in along the counter, each with an order and a patience bar draining over their head. Press **SPACE / click** to throw a bowl; keys **1–5** (or a tap on the menu) pick the ramen. Serve the right ramen and they pay + tip; serve the wrong one and they storm off; throw at an empty counter and the bowl breaks. Three broken bowls and the warung closes.

## What's in the game

- **6 customer kinds** — office worker, kid, grandpa, tourist, rival chef, hungry ghost — each with its own sprite, walk speed, patience and tip generosity.
- **5 ramen** — Shoyu $8, Miso $9, Tonkotsu $12, Spicy $10, Veggie $7 — each with its own bowl colour, broth and topping.
- **7 nights** — the crowd gets faster and more impatient every night; double orders from night 4.
- **3 boss rushes** — night 3 **Food Critic** (3 bowls at once, $50 tip), night 5 **Midnight Rush** (20 customers in 60 seconds), night 7 **Rival Chef** (steals a customer every 12 seconds).
- **6 power-ups** — Extra Noodles, Golden Egg (next serve ×3), Double Tip, Slow Time, Lucky Chopsticks, Fire Broth — collected by throwing a bowl through the floating token.
- **5 daily missions** — serve 8, reach combo ×5, collect $100 in tips, serve the ghost, finish a night with no broken bowls.
- **Combo ×2 / ×3 / ×5** for serving streaks, a live tip total, a star rating per night, instant restart (R / click), and a best score kept in localStorage.
- **Look** — a night street with wet reflections, paper lanterns, string lights, a neon sign, steam rising off the counter and the warung cat. All sprites are drawn procedurally on canvas; all sound is synthesised with WebAudio. No assets, no network.

## How to play

```
SPACE / click .... throw a bowl to the front customer
1-5 / tap menu .... pick the ramen (match the order bubble!)
P / Esc ........... pause
R ................. restart (also from the game-over screen)
```

Serve the front customer (leftmost at the counter). A bowl that lands on the right order pays the ramen price ×10, times the combo multiplier, plus a tip that shrinks as patience drains. A wrong bowl angers the customer; a bowl thrown at nobody breaks on the floor. Lose 3 bowls and the warung closes — the game-over screen shows the final score, total tips, nights reached and best.

## Screenshots

1. `1-cover.jpg` — mid-play: a full counter, a bowl in the air, HUD complete.
2. `2-combo.jpg` — combo ×5, the hungry ghost, Golden Egg active.
3. `3-boss.jpg` — the Food Critic boss: 3 bowls at once, patience bar in the red.
4. `4-end.jpg` — game over: warung tutup, final score, total tips, night reached.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Or open `game/index.html` through any static server. The game runs fully offline.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22+, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library. Screenshots are deterministic: `game/index.html?shot=cover|combo|boss|end&seed=N` stages each scene from the seeded game, so the same seed always gives the same frame.

## Layout

```
main.ts                  hand-in program (Node 22, stdlib only)
game/index.html          the page
game/src/config.js       tuning, colours, content tables (6 customers, 5 ramen, 6 power-ups, 5 missions)
game/src/random.js       seeded RNG (mulberry32)
game/src/input.js        keyboard + pointer, one-shot action flags
game/src/ramen.js        the 5 ramen: prices, bowl drawing, steam
game/src/customers.js    the 6 customer kinds + the 3 bosses
game/src/belt.js         the counter: stools, seating, arrival pacing
game/src/scoring.js      points, tips, combo ladder, missions, power-up effects
game/src/world.js        the rules: throws, patience, nights, bosses, game over
game/src/render.js       all canvas drawing: street, warung, customers, HUD, screens
game/src/audio.js        WebAudio synth: throw, serve, wrong, combo, night, game over
game/src/shots.js        the 4 staged screenshot scenes + autopilot
game/src/main.js         boot, the fixed-step loop, screens, shot mode
vendor/makefun-game.ts   the kit's vendored library (byte-identical, untouched)
shots.json               the 4 screenshot scenes and their ?shot= queries
screenshots/             4 real renders of the running game, 1280x720 JPEG
```

## License

MIT — see [LICENSE](LICENSE).
