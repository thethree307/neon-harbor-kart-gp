# Neon Harbor Kart GP

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/thethree307/neon-harbor-kart-gp/rank.svg)
![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/thethree307/neon-harbor-kart-gp/reward.svg)

A 3D browser kart racer around a sunset neon harbor — cranes, containers, a lighthouse and palms line the track, with a chase camera behind your kart. Eight karts line up on
the grid, three laps decide the winner. Grab item boxes for a BOOST, a
homing-feel SHELL, or a STAR, drift the harbor bends with Shift, watch the
lap counter and your live position, and cross the checkered finish first.

## Play
Serve the `game/` folder with any static server and open `index.html`.
Offline, no network requests. Drive with WASD / arrow keys, drift with
Shift, use items with Space.

## Structure
- `game/index.html` — page, HUD, title and finish screens
- `game/src/style.css` — HUD and banner styling
- `game/src/game3d.js` — 3D harbor track, kart physics, drift, AI rivals, items, laps
- `game/vendor/three.min.js` — vendored three.js (offline)
- `main.ts` + `vendor/makefun-game.ts` — make.fun entry packaging
- `screenshots/` — gameplay screenshots
