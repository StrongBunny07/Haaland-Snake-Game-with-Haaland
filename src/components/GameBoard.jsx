import { useEffect, useRef } from "react";
import haalandSrc from "../assets/haaland-head.png";
import mbappeSrc from "../assets/mbappe-fruit.png";
import { GRID_SIZE, OPPOSITE, SPEED_PRESETS, TOTAL_CELLS } from "../game/constants.js";
import { soundEngine } from "../game/audio.js";
import { drawFruit, drawParticles, drawPitch, drawSnake } from "../game/renderer.js";

function spawnFruit(snake) {
  const occupied = new Set(snake.map((s) => `${s.x},${s.y}`));
  const empty = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!occupied.has(`${x},${y}`)) empty.push({ x, y });
    }
  }
  if (empty.length === 0) return null;
  return empty[Math.floor(Math.random() * empty.length)];
}

function createInitialEngineState() {
  const mid = Math.floor(GRID_SIZE / 2);
  const snake = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
  return {
    snake,
    prevSnake: snake.map((s) => ({ ...s })),
    dir: "right",
    fruit: spawnFruit(snake),
    score: 0,
    lastFrameTime: 0,
    tickAccumulator: 0,
    chompTimer: 0,
    shakeTimer: 0,
    flashTimer: 0,
    elapsed: 0,
    particles: [],
    floaters: [],
    boardPx: 525,
    cellPx: 525 / GRID_SIZE,
  };
}

export default function GameBoard({
  matchId,
  gameState,
  speedKey,
  score,
  bestScore,
  dirQueueRef,
  onScore,
  onGameOver,
  onResume,
  onRestart,
  onDirection,
}) {
  const canvasRef = useRef(null);
  const frameRef = useRef(null);
  const engineRef = useRef(createInitialEngineState());
  const imagesRef = useRef({
    haaland: null,
    haalandLoaded: false,
    mbappe: null,
    mbappeLoaded: false,
  });
  const latestRef = useRef({ gameState, speedKey, onScore, onGameOver });
  const touchStartRef = useRef(null);

  latestRef.current = { gameState, speedKey, onScore, onGameOver };

  // Preload face cutout sprites once
  useEffect(() => {
    const haaland = new Image();
    haaland.src = haalandSrc;
    haaland.onload = () => {
      imagesRef.current.haalandLoaded = true;
    };

    const mbappe = new Image();
    mbappe.src = mbappeSrc;
    mbappe.onload = () => {
      imagesRef.current.mbappeLoaded = true;
    };

    imagesRef.current.haaland = haaland;
    imagesRef.current.mbappe = mbappe;
  }, []);

  // Reset engine whenever a new match starts
  useEffect(() => {
    const prevBoard = engineRef.current.boardPx;
    const prevCell = engineRef.current.cellPx;
    engineRef.current = {
      ...createInitialEngineState(),
      boardPx: prevBoard,
      cellPx: prevCell,
    };
    dirQueueRef.current = [];
  }, [matchId, dirQueueRef]);

  // Reset tick accumulator on resume so snake doesn't jump
  useEffect(() => {
    if (gameState === "playing") {
      engineRef.current.tickAccumulator = 0;
      engineRef.current.lastFrameTime = 0;
    }
  }, [gameState]);

  // Main animation + simulation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!canvas || !frame) return;
    const ctx = canvas.getContext("2d");

    function resize() {
      const rect = frame.getBoundingClientRect();
      const cssSize = Math.max(240, Math.round(rect.width));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      engineRef.current.boardPx = cssSize;
      engineRef.current.cellPx = cssSize / GRID_SIZE;
      canvas.width = Math.round(cssSize * dpr);
      canvas.height = Math.round(cssSize * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function getTickInterval(eng) {
      const preset = SPEED_PRESETS[latestRef.current.speedKey] || SPEED_PRESETS.match;
      return Math.max(preset.min, preset.base - eng.score * preset.step);
    }

    function spawnEatParticles(eng, gridX, gridY) {
      const cx = (gridX + 0.5) * eng.cellPx;
      const cy = (gridY + 0.5) * eng.cellPx;
      const colors = ["#f5c542", "#6cabdd", "#ffffff", "#ffe082"];
      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.35;
        const speed = eng.cellPx * (1.8 + Math.random() * 2.6);
        eng.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.38 + Math.random() * 0.22,
          radius: Math.max(2, eng.cellPx * 0.08 + Math.random() * eng.cellPx * 0.08),
          color: colors[i % colors.length],
        });
      }
      eng.floaters.push({
        x: cx,
        y: cy - eng.cellPx * 0.35,
        text: "+1 GOAL!",
        life: 0,
        maxLife: 0.72,
      });
    }

    function step(eng) {
      eng.prevSnake = eng.snake.map((s) => ({ ...s }));

      while (dirQueueRef.current.length > 0) {
        const candidate = dirQueueRef.current.shift();
        if (candidate !== eng.dir && candidate !== OPPOSITE[eng.dir]) {
          eng.dir = candidate;
          break;
        }
      }

      const head = eng.snake[0];
      const deltaMap = {
        up: { x: 0, y: -1 },
        down: { x: 0, y: 1 },
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 },
      };
      const delta = deltaMap[eng.dir];

      // Wrap seamlessly across pitch edges — game ends only on self-collision
      const next = {
        x: (head.x + delta.x + GRID_SIZE) % GRID_SIZE,
        y: (head.y + delta.y + GRID_SIZE) % GRID_SIZE,
      };

      const willEat = eng.fruit && next.x === eng.fruit.x && next.y === eng.fruit.y;
      const bodyToCheck = willEat ? eng.snake : eng.snake.slice(0, eng.snake.length - 1);
      const hitSelf = bodyToCheck.some((seg) => seg.x === next.x && seg.y === next.y);

      if (hitSelf) {
        eng.shakeTimer = 0.28;
        eng.flashTimer = 0.24;
        soundEngine.whistle();
        latestRef.current.onGameOver(false, eng.score);
        return;
      }

      eng.snake.unshift(next);

      if (willEat) {
        eng.score += 1;
        eng.chompTimer = 0.22;
        spawnEatParticles(eng, eng.fruit.x, eng.fruit.y);
        soundEngine.eat();
        latestRef.current.onScore(eng.score);

        if (eng.snake.length >= TOTAL_CELLS) {
          eng.fruit = null;
          soundEngine.victory();
          latestRef.current.onGameOver(true, eng.score);
          return;
        }
        eng.fruit = spawnFruit(eng.snake);
      } else {
        eng.snake.pop();
      }
    }

    function render(eng) {
      ctx.save();

      if (eng.shakeTimer > 0) {
        const mag = (eng.shakeTimer / 0.28) * 7;
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      drawPitch(ctx, eng.boardPx, eng.cellPx);
      drawFruit(
        ctx,
        eng.fruit,
        eng.cellPx,
        eng.elapsed,
        imagesRef.current.mbappe,
        imagesRef.current.mbappeLoaded
      );

      const interval = getTickInterval(eng);
      const isPlaying = latestRef.current.gameState === "playing";
      const alpha = isPlaying ? Math.min(1, eng.tickAccumulator / interval) : 1;

      drawSnake(
        ctx,
        {
          snake: eng.snake,
          prevSnake: eng.prevSnake,
          dir: eng.dir,
          alpha,
          isPlaying,
          chompTimer: eng.chompTimer,
        },
        eng.cellPx,
        imagesRef.current.haaland,
        imagesRef.current.haalandLoaded
      );

      drawParticles(ctx, eng.particles, eng.floaters, eng.boardPx, eng.cellPx);

      if (eng.flashTimer > 0) {
        ctx.fillStyle = `rgba(239, 91, 91, ${(eng.flashTimer / 0.24) * 0.28})`;
        ctx.fillRect(0, 0, eng.boardPx, eng.boardPx);
      }

      ctx.restore();
    }

    let rafId = 0;
    function loop(timestamp) {
      const eng = engineRef.current;
      if (!eng.lastFrameTime) eng.lastFrameTime = timestamp;
      const dt = Math.min(0.05, (timestamp - eng.lastFrameTime) / 1000);
      eng.lastFrameTime = timestamp;
      eng.elapsed += dt;

      if (eng.chompTimer > 0) eng.chompTimer = Math.max(0, eng.chompTimer - dt);
      if (eng.shakeTimer > 0) eng.shakeTimer = Math.max(0, eng.shakeTimer - dt);
      if (eng.flashTimer > 0) eng.flashTimer = Math.max(0, eng.flashTimer - dt);

      for (let i = eng.particles.length - 1; i >= 0; i--) {
        const p = eng.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          eng.particles.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.92;
          p.vy *= 0.92;
        }
      }

      for (let i = eng.floaters.length - 1; i >= 0; i--) {
        const f = eng.floaters[i];
        f.life += dt;
        if (f.life >= f.maxLife) eng.floaters.splice(i, 1);
      }

      if (latestRef.current.gameState === "playing") {
        eng.tickAccumulator += dt * 1000;
        const interval = getTickInterval(eng);
        while (eng.tickAccumulator >= interval && latestRef.current.gameState === "playing") {
          eng.tickAccumulator -= interval;
          step(eng);
        }
      }

      render(eng);
      rafId = requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [dirQueueRef]);

  function handleTouchStart(e) {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }

  function handleTouchEnd(e) {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      onDirection(dx > 0 ? "right" : "left");
    } else {
      onDirection(dy > 0 ? "down" : "up");
    }
  }

  const isEnded = gameState === "gameover" || gameState === "victory";

  return (
    <section className="d-flex justify-content-center w-100">
      <div className="board-frame" ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="board-canvas"
          width="525"
          height="525"
          aria-label="Game board"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        />

        {gameState === "paused" && (
          <div className="board-overlay d-flex flex-column align-items-center justify-content-center gap-3 p-4 text-center">
            <h2 className="end-title font-display fw-bolder text-uppercase text-white m-0">
              Paused
            </h2>
            <button
              type="button"
              className="btn btn-stadium rounded-pill font-display fw-bold text-uppercase border-0"
              onClick={onResume}
            >
              Resume
            </button>
          </div>
        )}

        {isEnded && (
          <div className="board-overlay d-flex flex-column align-items-center justify-content-center gap-3 p-4 text-center">
            <h2 className="end-title font-display fw-bolder text-uppercase text-white m-0">
              {gameState === "victory" ? "Golden Boot!" : "Game Over"}
            </h2>
            <div className="end-stats rounded-3 px-4 py-2 d-flex gap-4">
              <div className="d-flex flex-column align-items-center">
                <span className="stat-label text-uppercase fw-semibold">Score</span>
                <span className="stat-value font-display fw-bold">{score}</span>
              </div>
              <div className="d-flex flex-column align-items-center">
                <span className="stat-label text-uppercase fw-semibold">Best</span>
                <span className="stat-value stat-gold font-display fw-bold">{bestScore}</span>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-stadium rounded-pill font-display fw-bold text-uppercase border-0"
              onClick={onRestart}
            >
              Play Again
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
