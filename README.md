# Haaland Snake Game

A **React + Bootstrap 5** (Vite) Snake game played on a **15×15 football pitch** where **Erling Haaland** is the snake's head chasing smiling/laughing **Kylian Mbappé** fruits.

## Tech Stack

- **React 18** — modular UI components (`StartScreen`, `ScoreHud`, `TempoSelector`, `GameBoard`, `DPad`)
- **Bootstrap 5** — responsive layout, cards, button groups, and utility styling
- **Vite 6** — fast dev server and production bundling
- **HTML5 Canvas** — smooth 60fps interpolated rendering with wrap-safe edge transitions
- **Web Audio API** — lightweight sound effects with mute toggle

## Features

- **Minimal Start Screen**: Haaland vs Mbappé photo matchup and a **Start** button
- **15×15 striped football pitch** with halfway line, center circle, and penalty box markings
- **Wrap-around edges**: crossing any edge wraps seamlessly to the opposite side — the game ends **only** when Haaland catches himself (or fills all 225 squares for **Golden Boot!**)
- **Three relaxed tempos**: `Chill` (`420 ms`), `Match` (`340 ms`), and `Turbo` (`240 ms`)
- **Input buffering**, **persistent best score** (`localStorage`), Arrow/`WASD`/swipe/D-pad controls, pause (`P`), and mutable audio

## Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Project Structure

```text
src/
  assets/               # Haaland & Mbappé face cutouts
  components/
    DPad.jsx
    GameBoard.jsx
    ScoreHud.jsx
    StartScreen.jsx
    TempoSelector.jsx
  game/
    audio.js            # Web Audio SFX helper
    constants.js        # Grid, speeds, keys, storage keys
    renderer.js         # Canvas pitch, snake, fruit, particles
  App.jsx
  index.css
  main.jsx
```

## Image Credits

Player face cutouts were cropped into circular PNGs from freely licensed Wikimedia Commons photographs:

- **Erling Haaland** (`src/assets/haaland-head.png`): cropped from [File:Erling Haaland 2023 (cropped-v2).jpg](https://commons.wikimedia.org/wiki/File:Erling_Haaland_2023_(cropped-v2).jpg) by Jacek Stanislawek, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- **Kylian Mbappé** (`src/assets/mbappe-fruit.png`): cropped from [File:Picture with Mbappé (cropped) (cropped).jpg](https://commons.wikimedia.org/wiki/File:Picture_with_Mbapp%C3%A9_(cropped)_(cropped).jpg), dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
