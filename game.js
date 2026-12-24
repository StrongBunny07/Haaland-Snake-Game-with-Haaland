(() => {
  "use strict";

  const GRID_SIZE = 15;
  const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
  const STORAGE_KEY_BEST = "haaland_snake_15x15_best_v1";
  const STORAGE_KEY_SPEED = "haaland_snake_15x15_speed_v1";

  const SPEED_PRESETS = {
    chill: { base: 420, step: 4, min: 280 },
    match: { base: 340, step: 4, min: 220 },
    turbo: { base: 240, step: 3, min: 160 },
  };

  const DIRS = {
    up: { x: 0, y: -1, angle: -Math.PI / 2 },
    down: { x: 0, y: 1, angle: Math.PI / 2 },
    left: { x: -1, y: 0, angle: Math.PI },
    right: { x: 1, y: 0, angle: 0 },
  };

  const OPPOSITE = {
    up: "down",
    down: "up",
    left: "right",
    right: "left",
  };

  // DOM Elements
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const scoreValueEl = document.getElementById("scoreValue");
  const bestValueEl = document.getElementById("bestValue");
  const lengthValueEl = document.getElementById("lengthValue");

  const startOverlay = document.getElementById("startOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const endOverlay = document.getElementById("endOverlay");

  const endKickerEl = document.getElementById("endKicker");
  const endTitleEl = document.getElementById("endTitle");
  const endReasonEl = document.getElementById("endReason");
  const finalScoreEl = document.getElementById("finalScore");
  const finalBestEl = document.getElementById("finalBest");
  const finalLengthEl = document.getElementById("finalLength");

  const startBtn = document.getElementById("startBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartBtn = document.getElementById("restartBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const pauseIcon = document.getElementById("pauseIcon");
  const playIcon = document.getElementById("playIcon");
  const soundBtn = document.getElementById("soundBtn");
  const soundOnIcon = document.getElementById("soundOnIcon");
  const soundOffIcon = document.getElementById("soundOffIcon");
  const speedButtons = Array.from(document.querySelectorAll(".seg-btn"));
  const dpadButtons = Array.from(document.querySelectorAll(".dpad-btn"));

  // Load images
  const haalandImg = new Image();
  haalandImg.src = "assets/haaland-head.png";
  let haalandLoaded = false;
  haalandImg.onload = () => {
    haalandLoaded = true;
    render();
  };

  const mbappeImg = new Image();
  mbappeImg.src = "assets/mbappe-fruit.png";
  let mbappeLoaded = false;
  mbappeImg.onload = () => {
    mbappeLoaded = true;
    render();
  };

  // Game state
  let state = "ready"; // "ready" | "playing" | "paused" | "gameover" | "victory"
  let speedKey = localStorage.getItem(STORAGE_KEY_SPEED) || "match";
  if (!SPEED_PRESETS[speedKey]) speedKey = "match";

  let bestScore = Number.parseInt(localStorage.getItem(STORAGE_KEY_BEST) || "0", 10);
  if (!Number.isFinite(bestScore) || bestScore < 0) bestScore = 0;

  let soundEnabled = true;
  let audioCtx = null;

  let snake = [];
  let prevSnake = [];
  let dir = "right";
  let dirQueue = [];
  let fruit = { x: 10, y: 7 };
  let score = 0;

  let lastFrameTime = 0;
  let tickAccumulator = 0;
  let chompTimer = 0;
  let shakeTimer = 0;
  let flashTimer = 0;
  let elapsed = 0;

  let particles = [];
  let floaters = [];

  // Canvas high-DPI setup
  let boardPx = 525;
  let cellPx = boardPx / GRID_SIZE;

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const cssSize = Math.max(240, Math.round(rect.width));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    boardPx = cssSize;
    cellPx = boardPx / GRID_SIZE;
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Audio helpers (lightweight Web Audio API)
  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freqStart, freqEnd, duration, type = "sine", gainPeak = 0.08) {
    if (!soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxEat() {
    playTone(390, 740, 0.11, "triangle", 0.11);
    setTimeout(() => playTone(620, 980, 0.12, "sine", 0.07), 45);
  }

  function sfxTurn() {
    playTone(210, 250, 0.035, "sine", 0.025);
  }

  function sfxWhistle() {
    playTone(185, 92, 0.28, "sawtooth", 0.07);
    setTimeout(() => playTone(145, 70, 0.3, "triangle", 0.07), 110);
  }

  function sfxVictory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      setTimeout(() => playTone(n, n * 1.02, 0.2, "triangle", 0.1), i * 110);
    });
  }

  // Initialization / reset
  function initMatch() {
    const mid = Math.floor(GRID_SIZE / 2);
    snake = [
      { x: mid, y: mid }, // Haaland head
      { x: mid - 1, y: mid },
      { x: mid - 2, y: mid },
    ];
    prevSnake = snake.map((s) => ({ ...s }));
    dir = "right";
    dirQueue = [];
    score = 0;
    tickAccumulator = 0;
    chompTimer = 0;
    shakeTimer = 0;
    flashTimer = 0;
    particles = [];
    floaters = [];
    fruit = spawnFruit();
    updateHud();
  }

  function spawnFruit() {
    const occupied = new Set(snake.map((s) => `${s.x},${s.y}`));
    const empty = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const key = `${x},${y}`;
        if (!occupied.has(key)) empty.push({ x, y });
      }
    }
    if (empty.length === 0) return null;
    return empty[Math.floor(Math.random() * empty.length)];
  }

  function getTickInterval() {
    const preset = SPEED_PRESETS[speedKey];
    return Math.max(preset.min, preset.base - score * preset.step);
  }

  function updateHud() {
    scoreValueEl.textContent = String(score);
    bestValueEl.textContent = String(bestScore);
    lengthValueEl.innerHTML = `${snake.length}<small>/${TOTAL_CELLS}</small>`;
  }

  function syncSpeedButtons() {
    speedButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.speed === speedKey);
    });
  }

  function setOverlay() {
    startOverlay.classList.toggle("hidden", state !== "ready");
    pauseOverlay.classList.toggle("hidden", state !== "paused");
    endOverlay.classList.toggle("hidden", state !== "gameover" && state !== "victory");

    const canPause = state === "playing" || state === "paused";
    pauseBtn.disabled = !canPause;
    pauseIcon.classList.toggle("hidden", state === "paused");
    playIcon.classList.toggle("hidden", state !== "paused");
  }

  function startGame() {
    ensureAudio();
    initMatch();
    state = "playing";
    setOverlay();
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      setOverlay();
    } else if (state === "paused") {
      state = "playing";
      tickAccumulator = 0;
      setOverlay();
    }
  }

  function endGame(victory, reason) {
    state = victory ? "victory" : "gameover";
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY_BEST, String(bestScore));
    }
    updateHud();

    if (victory) {
      endKickerEl.textContent = `Clean Sweep · ${TOTAL_CELLS}/${TOTAL_CELLS}`;
      endKickerEl.classList.add("victory");
      endTitleEl.textContent = "Golden Boot!";
      endReasonEl.textContent = `Haaland cleared the entire ${GRID_SIZE}×${GRID_SIZE} pitch.`;
      sfxVictory();
    } else {
      endKickerEl.textContent = "Full Time";
      endKickerEl.classList.remove("victory");
      endTitleEl.textContent = "Game Over";
      endReasonEl.textContent = reason;
      shakeTimer = 0.28;
      flashTimer = 0.24;
      sfxWhistle();
    }

    finalScoreEl.textContent = String(score);
    finalBestEl.textContent = String(bestScore);
    finalLengthEl.textContent = `${snake.length}/${TOTAL_CELLS}`;
    setOverlay();
  }

  function queueDirection(nextDir) {
    if (!DIRS[nextDir]) return;
    if (state === "ready") {
      startGame();
    }
    if (state !== "playing") return;

    const lastPlanned = dirQueue.length > 0 ? dirQueue[dirQueue.length - 1] : dir;
    if (nextDir === lastPlanned || nextDir === OPPOSITE[lastPlanned]) return;
    if (dirQueue.length < 2) {
      dirQueue.push(nextDir);
      sfxTurn();
    }
  }

  // Particle effects
  function spawnEatParticles(gridX, gridY) {
    const cx = (gridX + 0.5) * cellPx;
    const cy = (gridY + 0.5) * cellPx;
    const colors = ["#f5c542", "#6cabdd", "#ffffff", "#ffe082"];
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.35;
      const speed = cellPx * (1.8 + Math.random() * 2.6);
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.22,
        radius: Math.max(2, cellPx * 0.08 + Math.random() * cellPx * 0.08),
        color: colors[i % colors.length],
      });
    }
    floaters.push({
      x: cx,
      y: cy - cellPx * 0.35,
      text: "+1 GOAL!",
      life: 0,
      maxLife: 0.72,
    });
  }

  // Game step
  function step() {
    prevSnake = snake.map((s) => ({ ...s }));

    if (dirQueue.length > 0) {
      dir = dirQueue.shift();
    }

    const head = snake[0];
    const delta = DIRS[dir];
    // Wrap seamlessly across pitch edges; only catching yourself ends the game
    const next = {
      x: (head.x + delta.x + GRID_SIZE) % GRID_SIZE,
      y: (head.y + delta.y + GRID_SIZE) % GRID_SIZE,
    };

    const willEat = fruit && next.x === fruit.x && next.y === fruit.y;
    // Moving onto the current tail tip is safe if we aren't growing this tick
    const bodyToCheck = willEat ? snake : snake.slice(0, snake.length - 1);
    const hitSelf = bodyToCheck.some((seg) => seg.x === next.x && seg.y === next.y);

    if (hitSelf) {
      endGame(false, "Haaland caught his own tail.");
      return;
    }

    snake.unshift(next);

    if (willEat) {
      score += 1;
      chompTimer = 0.22;
      spawnEatParticles(fruit.x, fruit.y);
      sfxEat();
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem(STORAGE_KEY_BEST, String(bestScore));
      }
      updateHud();

      if (snake.length >= TOTAL_CELLS) {
        fruit = null;
        endGame(true);
        return;
      }
      fruit = spawnFruit();
    } else {
      snake.pop();
    }
  }

  // Drawing helpers
  function drawPitch() {
    const light = "#2d7d47";
    const dark = "#256a3b";

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? light : dark;
        ctx.fillRect(x * cellPx, y * cellPx, cellPx + 0.5, cellPx + 0.5);
      }
    }

    // Subtle football pitch markings
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = Math.max(1.5, boardPx * 0.004);

    // Halfway line
    ctx.beginPath();
    ctx.moveTo(0, boardPx / 2);
    ctx.lineTo(boardPx, boardPx / 2);
    ctx.stroke();

    // Center circle
    ctx.beginPath();
    ctx.arc(boardPx / 2, boardPx / 2, cellPx * 2.1, 0, Math.PI * 2);
    ctx.stroke();

    // Center spot
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.beginPath();
    ctx.arc(boardPx / 2, boardPx / 2, Math.max(2.5, cellPx * 0.11), 0, Math.PI * 2);
    ctx.fill();

    // Penalty box hints top & bottom
    const boxW = cellPx * 7;
    const boxH = cellPx * 2.25;
    ctx.strokeRect((boardPx - boxW) / 2, -1, boxW, boxH);
    ctx.strokeRect((boardPx - boxW) / 2, boardPx - boxH + 1, boxW, boxH);
    ctx.restore();

    // Soft inner vignette
    const grad = ctx.createRadialGradient(
      boardPx / 2,
      boardPx / 2,
      boardPx * 0.34,
      boardPx / 2,
      boardPx / 2,
      boardPx * 0.72
    );
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, "rgba(6, 20, 12, 0.28)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, boardPx, boardPx);
  }

  function wrapCoord(prev, cur, alpha) {
    let delta = cur - prev;
    if (delta > 1) delta -= GRID_SIZE;
    else if (delta < -1) delta += GRID_SIZE;
    let pos = prev + delta * alpha;
    if (pos > GRID_SIZE - 0.5) pos -= GRID_SIZE;
    else if (pos < -0.5) pos += GRID_SIZE;
    return pos;
  }

  function getVisualPoint(index, alpha) {
    const cur = snake[index];
    const prev = prevSnake[index] || cur;
    if (state !== "playing") {
      return { x: (cur.x + 0.5) * cellPx, y: (cur.y + 0.5) * cellPx };
    }
    return {
      x: (wrapCoord(prev.x, cur.x, alpha) + 0.5) * cellPx,
      y: (wrapCoord(prev.y, cur.y, alpha) + 0.5) * cellPx,
    };
  }

  function traceSnakePath(points, offsetY = 0) {
    const jumpLimit = cellPx * 1.65;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y + offsetY);
    for (let i = 1; i < points.length; i++) {
      const dx = Math.abs(points[i].x - points[i - 1].x);
      const dy = Math.abs(points[i].y - points[i - 1].y);
      if (dx > jumpLimit || dy > jumpLimit) {
        // Split path across wrap-around edges so no line streaks across the pitch
        ctx.moveTo(points[i].x, points[i].y + offsetY);
      } else {
        ctx.lineTo(points[i].x, points[i].y + offsetY);
      }
    }
  }

  function drawSnake(alpha) {
    if (snake.length === 0) return;

    const points = snake.map((_, idx) => getVisualPoint(idx, alpha));

    // Drop shadow under whole snake
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (points.length > 1) {
      traceSnakePath(points, 3);
      ctx.strokeStyle = "rgba(0, 0, 0, 0.26)";
      ctx.lineWidth = cellPx * 0.8;
      ctx.stroke();

      // White jersey trim outline
      traceSnakePath(points);
      ctx.strokeStyle = "#e8f4fc";
      ctx.lineWidth = cellPx * 0.78;
      ctx.stroke();

      // Sky-blue Man City body tube
      traceSnakePath(points);
      ctx.strokeStyle = "#6cabdd";
      ctx.lineWidth = cellPx * 0.66;
      ctx.stroke();

      // Subtle segment dots / jersey bands (from tail toward head)
      for (let i = points.length - 1; i >= 1; i--) {
        const t = i / Math.max(1, points.length - 1);
        const radius = cellPx * (0.3 - t * 0.06);
        ctx.fillStyle = i % 2 === 0 ? "#4a91c9" : "#89c5f3";
        ctx.beginPath();
        ctx.arc(points[i].x, points[i].y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Squad number #9 badge on second segment if present
      if (points.length >= 2) {
        ctx.fillStyle = "rgba(7, 25, 40, 0.72)";
        ctx.font = `700 ${Math.max(10, Math.round(cellPx * 0.34))}px "Barlow Condensed", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("9", points[1].x, points[1].y + 0.5);
      }
    }
    ctx.restore();

    // Haaland Head
    const headPt = points[0];
    const chompScale = chompTimer > 0 ? 1 + Math.sin((chompTimer / 0.22) * Math.PI) * 0.22 : 1;
    const headRadius = cellPx * 0.56 * chompScale;
    const angle = DIRS[dir].angle;

    ctx.save();
    ctx.translate(headPt.x, headPt.y);

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
    ctx.beginPath();
    ctx.arc(0, 3, headRadius + 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle directional chevron pointer attached to Haaland's ring
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = "#f5c542";
    ctx.beginPath();
    ctx.moveTo(headRadius + cellPx * 0.16, 0);
    ctx.lineTo(headRadius - cellPx * 0.02, -cellPx * 0.14);
    ctx.lineTo(headRadius - cellPx * 0.02, cellPx * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Crisp sky-blue circular border ring
    ctx.fillStyle = "#6cabdd";
    ctx.beginPath();
    ctx.arc(0, 0, headRadius + Math.max(2, cellPx * 0.08), 0, Math.PI * 2);
    ctx.fill();

    // Face image (flip horizontally when moving left so he stays upright and faces forward)
    if (haalandLoaded) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (dir === "left") {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(haalandImg, -headRadius, -headRadius, headRadius * 2, headRadius * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = "#f1c27d";
      ctx.beginPath();
      ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Thin white inner highlight ring
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = Math.max(1.2, cellPx * 0.04);
    ctx.beginPath();
    ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawFruit() {
    if (!fruit) return;

    const cx = (fruit.x + 0.5) * cellPx;
    const cy = (fruit.y + 0.5) * cellPx;
    const bob = Math.sin(elapsed * 5.2) * (cellPx * 0.055);
    const pulse = 1 + Math.sin(elapsed * 5.2) * 0.06;
    const r = cellPx * 0.52 * pulse;

    ctx.save();
    ctx.translate(cx, cy + bob);

    // Expanding target glow ring
    const ringAlpha = 0.25 + 0.2 * Math.sin(elapsed * 5.2);
    ctx.strokeStyle = `rgba(245, 197, 66, ${ringAlpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(1.8, cellPx * 0.065);
    ctx.beginPath();
    ctx.arc(0, 0, r + cellPx * 0.14 + Math.sin(elapsed * 5.2) * 2, 0, Math.PI * 2);
    ctx.stroke();

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.88 - bob * 0.6, r * 0.72, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden fruit rim
    ctx.fillStyle = "#f5c542";
    ctx.beginPath();
    ctx.arc(0, 0, r + Math.max(1.8, cellPx * 0.07), 0, Math.PI * 2);
    ctx.fill();

    if (mbappeLoaded) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(mbappeImg, -r, -r, r * 2, r * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = "#e74c3c";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = Math.max(1.2, cellPx * 0.04);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawParticles() {
    for (const p of particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const f of floaters) {
      const progress = f.life / f.maxLife;
      const alpha = Math.max(0, 1 - progress);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${Math.max(15, Math.round(cellPx * 0.5))}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(7, 25, 40, 0.85)";
      const fx = Math.min(boardPx - 34, Math.max(34, f.x));
      const fy = Math.max(16, f.y - progress * cellPx * 0.9);
      ctx.strokeText(f.text, fx, fy);
      ctx.fillStyle = "#f5c542";
      ctx.fillText(f.text, fx, fy);
      ctx.restore();
    }
  }

  function render() {
    ctx.save();

    if (shakeTimer > 0) {
      const mag = (shakeTimer / 0.28) * 7;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    drawPitch();
    drawFruit();

    const interval = getTickInterval();
    const alpha = state === "playing" ? Math.min(1, tickAccumulator / interval) : 1;
    drawSnake(alpha);
    drawParticles();

    if (flashTimer > 0) {
      ctx.fillStyle = `rgba(239, 91, 91, ${(flashTimer / 0.24) * 0.28})`;
      ctx.fillRect(0, 0, boardPx, boardPx);
    }

    ctx.restore();
  }

  // Main animation loop
  function loop(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastFrameTime) / 1000);
    lastFrameTime = timestamp;
    elapsed += dt;

    if (chompTimer > 0) chompTimer = Math.max(0, chompTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (flashTimer > 0) flashTimer = Math.max(0, flashTimer - dt);

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
      }
    }

    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        floaters.splice(i, 1);
      }
    }

    if (state === "playing") {
      tickAccumulator += dt * 1000;
      const interval = getTickInterval();
      while (tickAccumulator >= interval && state === "playing") {
        tickAccumulator -= interval;
        step();
      }
    }

    render();
    requestAnimationFrame(loop);
  }

  // Event listeners
  document.addEventListener("keydown", (e) => {
    const keyMap = {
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

    if (keyMap[e.key]) {
      e.preventDefault();
      queueDirection(keyMap[e.key]);
      return;
    }

    if (e.key === "p" || e.key === "P") {
      if (state === "playing" || state === "paused") {
        e.preventDefault();
        togglePause();
      }
      return;
    }

    if (e.key === " " || e.key === "Enter") {
      if (state === "ready" || state === "gameover" || state === "victory") {
        e.preventDefault();
        startGame();
      } else if (state === "paused") {
        e.preventDefault();
        togglePause();
      }
    }
  });

  // Swipe controls on board
  let touchStart = null;
  canvas.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    { passive: true }
  );

  canvas.addEventListener(
    "touchend",
    (e) => {
      if (!touchStart || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStart.x;
      const dy = e.changedTouches[0].clientY - touchStart.y;
      touchStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        queueDirection(dx > 0 ? "right" : "left");
      } else {
        queueDirection(dy > 0 ? "down" : "up");
      }
    },
    { passive: true }
  );

  // Buttons
  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", startGame);
  resumeBtn.addEventListener("click", togglePause);
  pauseBtn.addEventListener("click", togglePause);

  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute("aria-pressed", String(soundEnabled));
    soundOnIcon.classList.toggle("hidden", !soundEnabled);
    soundOffIcon.classList.toggle("hidden", soundEnabled);
    if (soundEnabled) ensureAudio();
  });

  speedButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.speed;
      if (!SPEED_PRESETS[next]) return;
      speedKey = next;
      localStorage.setItem(STORAGE_KEY_SPEED, speedKey);
      syncSpeedButtons();
      btn.blur();
    });
  });

  dpadButtons.forEach((btn) => {
    const handler = (e) => {
      e.preventDefault();
      queueDirection(btn.dataset.dir);
    };
    btn.addEventListener("pointerdown", handler);
  });

  window.addEventListener("resize", () => {
    resizeCanvas();
    render();
  });

  // Boot
  resizeCanvas();
  syncSpeedButtons();
  initMatch();
  setOverlay();
  requestAnimationFrame(loop);
})();
