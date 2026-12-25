export const GRID_SIZE = 15;
export const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;

export const STORAGE_KEY_BEST = "haaland_snake_15x15_best_v1";
export const STORAGE_KEY_SPEED = "haaland_snake_15x15_speed_v1";

export const SPEED_PRESETS = {
  chill: { label: "Chill", base: 420, step: 4, min: 280 },
  match: { label: "Match", base: 340, step: 4, min: 220 },
  turbo: { label: "Turbo", base: 240, step: 3, min: 160 },
};

export const DIRS = {
  up: { x: 0, y: -1, angle: -Math.PI / 2 },
  down: { x: 0, y: 1, angle: Math.PI / 2 },
  left: { x: -1, y: 0, angle: Math.PI },
  right: { x: 1, y: 0, angle: 0 },
};

export const OPPOSITE = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

export const KEY_TO_DIR = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  W: "up",
  s: "down",
  S: "down",
  a: "left",
  A: "left",
  d: "right",
  D: "right",
};
