# Haaland Snake Game

A Snake game played on a **15×15 football pitch** where **Erling Haaland** is the snake's head chasing smiling/laughing **Kylian Mbappé** fruits.

## Features

- **15×15 striped football pitch** with subtle halfway line, center circle, and penalty box markings
- **Haaland face cutout** as the snake head with directional indicator & smooth horizontal facing flip
- **Laughing Mbappé face cutout** as the bobbing fruit target
- **Wrap-around edges**: crossing any touchline wraps Haaland seamlessly to the opposite side — the game ends **only** when Haaland catches/bites himself (with a **Golden Boot victory** if you fill all 225 squares)
- **Input buffering** so fast turns never accidentally reverse into yourself
- **Three relaxed tempos**: `Chill` (`420 ms`), `Match` (`340 ms`), and `Turbo` (`240 ms`), speeding up gently as you score
- **Persistent best score** stored in `localStorage`
- **Desktop & mobile friendly**: Arrow keys, `WASD`, swipe gestures, and on-screen D-pad
- **Lightweight Web Audio sound effects** with mute toggle

## Controls

| Action | Keys / Input |
| --- | --- |
| Move | `↑` `↓` `←` `→`, `W` `A` `S` `D`, swipe, or D-pad |
| Start / Restart | `Space` / `Enter` or button |
| Pause / Resume | `P` or pause button |

## Run Locally

No build step or dependencies required — just open `index.html` in a browser, or serve the folder with any static server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Hosting on GitHub Pages

1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose `main` and `/ (root)`, then click **Save**.

## Image Credits

Player face cutouts were cropped into circular PNGs from freely licensed Wikimedia Commons photographs:

- **Erling Haaland** (`assets/haaland-head.png`): cropped from [File:Erling Haaland 2023 (cropped-v2).jpg](https://commons.wikimedia.org/wiki/File:Erling_Haaland_2023_(cropped-v2).jpg) by Jacek Stanislawek, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- **Kylian Mbappé** (`assets/mbappe-fruit.png`): cropped from [File:Picture with Mbappé (cropped) (cropped).jpg](https://commons.wikimedia.org/wiki/File:Picture_with_Mbapp%C3%A9_(cropped)_(cropped).jpg), dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
