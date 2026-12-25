import { DIRS, GRID_SIZE } from "./constants.js";

function wrapCoord(prev, cur, alpha) {
  let delta = cur - prev;
  if (delta > 1) delta -= GRID_SIZE;
  else if (delta < -1) delta += GRID_SIZE;
  let pos = prev + delta * alpha;
  if (pos > GRID_SIZE - 0.5) pos -= GRID_SIZE;
  else if (pos < -0.5) pos += GRID_SIZE;
  return pos;
}

function getVisualPoint(snake, prevSnake, index, alpha, cellPx, isPlaying) {
  const cur = snake[index];
  const prev = prevSnake[index] || cur;
  if (!isPlaying) {
    return { x: (cur.x + 0.5) * cellPx, y: (cur.y + 0.5) * cellPx };
  }
  return {
    x: (wrapCoord(prev.x, cur.x, alpha) + 0.5) * cellPx,
    y: (wrapCoord(prev.y, cur.y, alpha) + 0.5) * cellPx,
  };
}

function traceSnakePath(ctx, points, cellPx, offsetY = 0) {
  const jumpLimit = cellPx * 1.65;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y + offsetY);
  for (let i = 1; i < points.length; i++) {
    const dx = Math.abs(points[i].x - points[i - 1].x);
    const dy = Math.abs(points[i].y - points[i - 1].y);
    if (dx > jumpLimit || dy > jumpLimit) {
      // Split stroke across wrap-around edges so no line streaks across the pitch
      ctx.moveTo(points[i].x, points[i].y + offsetY);
    } else {
      ctx.lineTo(points[i].x, points[i].y + offsetY);
    }
  }
}

export function drawPitch(ctx, boardPx, cellPx) {
  const light = "#2d7d47";
  const dark = "#256a3b";

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? light : dark;
      ctx.fillRect(x * cellPx, y * cellPx, cellPx + 0.5, cellPx + 0.5);
    }
  }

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

  // Penalty boxes top & bottom
  const boxW = cellPx * 7;
  const boxH = cellPx * 2.25;
  ctx.strokeRect((boardPx - boxW) / 2, -1, boxW, boxH);
  ctx.strokeRect((boardPx - boxW) / 2, boardPx - boxH + 1, boxW, boxH);
  ctx.restore();

  // Soft vignette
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

export function drawSnake(ctx, state, cellPx, haalandImg, haalandLoaded) {
  const { snake, prevSnake, dir, alpha, isPlaying, chompTimer } = state;
  if (snake.length === 0) return;

  const points = snake.map((_, idx) =>
    getVisualPoint(snake, prevSnake, idx, alpha, cellPx, isPlaying)
  );

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (points.length > 1) {
    traceSnakePath(ctx, points, cellPx, 3);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.26)";
    ctx.lineWidth = cellPx * 0.8;
    ctx.stroke();

    traceSnakePath(ctx, points, cellPx);
    ctx.strokeStyle = "#e8f4fc";
    ctx.lineWidth = cellPx * 0.78;
    ctx.stroke();

    traceSnakePath(ctx, points, cellPx);
    ctx.strokeStyle = "#6cabdd";
    ctx.lineWidth = cellPx * 0.66;
    ctx.stroke();

    for (let i = points.length - 1; i >= 1; i--) {
      const t = i / Math.max(1, points.length - 1);
      const radius = cellPx * (0.3 - t * 0.06);
      ctx.fillStyle = i % 2 === 0 ? "#4a91c9" : "#89c5f3";
      ctx.beginPath();
      ctx.arc(points[i].x, points[i].y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (points.length >= 2) {
      ctx.fillStyle = "rgba(7, 25, 40, 0.72)";
      ctx.font = `700 ${Math.max(10, Math.round(cellPx * 0.34))}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("9", points[1].x, points[1].y + 0.5);
    }
  }
  ctx.restore();

  // Haaland head
  const headPt = points[0];
  const chompScale = chompTimer > 0 ? 1 + Math.sin((chompTimer / 0.22) * Math.PI) * 0.22 : 1;
  const headRadius = cellPx * 0.56 * chompScale;
  const angle = DIRS[dir].angle;

  ctx.save();
  ctx.translate(headPt.x, headPt.y);

  ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
  ctx.beginPath();
  ctx.arc(0, 3, headRadius + 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Directional gold chevron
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

  ctx.fillStyle = "#6cabdd";
  ctx.beginPath();
  ctx.arc(0, 0, headRadius + Math.max(2, cellPx * 0.08), 0, Math.PI * 2);
  ctx.fill();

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

  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = Math.max(1.2, cellPx * 0.04);
  ctx.beginPath();
  ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function drawFruit(ctx, fruit, cellPx, elapsed, mbappeImg, mbappeLoaded) {
  if (!fruit) return;

  const cx = (fruit.x + 0.5) * cellPx;
  const cy = (fruit.y + 0.5) * cellPx;
  const bob = Math.sin(elapsed * 5.2) * (cellPx * 0.055);
  const pulse = 1 + Math.sin(elapsed * 5.2) * 0.06;
  const r = cellPx * 0.52 * pulse;

  ctx.save();
  ctx.translate(cx, cy + bob);

  const ringAlpha = 0.25 + 0.2 * Math.sin(elapsed * 5.2);
  ctx.strokeStyle = `rgba(245, 197, 66, ${ringAlpha.toFixed(3)})`;
  ctx.lineWidth = Math.max(1.8, cellPx * 0.065);
  ctx.beginPath();
  ctx.arc(0, 0, r + cellPx * 0.14 + Math.sin(elapsed * 5.2) * 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  ctx.beginPath();
  ctx.ellipse(0, r * 0.88 - bob * 0.6, r * 0.72, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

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

export function drawParticles(ctx, particles, floaters, boardPx, cellPx) {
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
