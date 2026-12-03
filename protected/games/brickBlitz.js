// Brick Blitz: bounce the ball with a paddle to clear every brick.
(function () {
  const W = 600, H = 720, PY = 660, PH = 14, R = 8;
  const COLS = 10, BW = 52, BH = 22, GAP = 6, TOP = 90;
  let pad, ball, bricks, lives, level, parts, keyMove;

  function buildLevel() {
    bricks = [];
    const rows = Math.min(4 + level, 9);
    const left = (W - (COLS * BW + (COLS - 1) * GAP)) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        // Later levels leave a few holes and add tough bricks
        if (level > 1 && (r + c * 3 + level) % 7 === 0) continue;
        const tough = level > 2 && r < 2 ? 2 : 1;
        bricks.push({ x: left + c * (BW + GAP), y: TOP + r * (BH + GAP), hp: tough, row: r });
      }
    }
  }

  function serve() {
    ball = { x: pad.x, y: PY - R - 1, vx: 0, vy: 0, stuck: true, speed: 400 + level * 30 };
  }

  function reset() {
    pad = { x: W / 2, w: 104 };
    lives = 3;
    level = 1;
    parts = [];
    keyMove = 0;
    buildLevel();
    serve();
  }

  function launch() {
    if (!ball.stuck) return;
    ball.stuck = false;
    const a = GG.rand(-0.5, 0.5);
    ball.vx = Math.sin(a) * ball.speed;
    ball.vy = -Math.cos(a) * ball.speed;
  }

  function burst(x, y, color) {
    for (let i = 0; i < 10; i++) parts.push({ x, y, vx: GG.rand(-160, 160), vy: GG.rand(-160, 160), life: 0.5, color });
  }

  const rowColor = (r) => `hsl(${(r * 38 + 190) % 360},85%,60%)`;

  GG.start({
    W, H,
    help: "Move the paddle to keep the ball in play and smash every brick. You have 3 lives.",
    keys: "Mouse / touch or ← → to move · Space or tap to launch",
    reset,
    onKey(code) { if (code === "Space" || code === "ArrowUp") launch(); },
    onPointerDown(x) { pad.x = x; launch(); },
    onPointerMove(x) { pad.x = x; },
    update(dt, api) {
      keyMove = (api.keys.has("ArrowRight") || api.keys.has("KeyD") ? 1 : 0) - (api.keys.has("ArrowLeft") || api.keys.has("KeyA") ? 1 : 0);
      pad.x = GG.clamp(pad.x + keyMove * 620 * dt, pad.w / 2, W - pad.w / 2);
      api.info(`Lives ${"♥".repeat(lives)} · Level ${level}`);

      if (ball.stuck) { ball.x = pad.x; ball.y = PY - R - 1; }
      else {
        // Sub-steps so a fast ball cannot skip through a brick
        const steps = Math.ceil((ball.speed * dt) / 6);
        for (let s = 0; s < steps; s++) {
          const sdt = dt / steps;
          ball.x += ball.vx * sdt;
          ball.y += ball.vy * sdt;
          if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx); api.sfx.blip(); }
          if (ball.x > W - R) { ball.x = W - R; ball.vx = -Math.abs(ball.vx); api.sfx.blip(); }
          if (ball.y < R + 50) { ball.y = R + 50; ball.vy = Math.abs(ball.vy); api.sfx.blip(); }

          // Paddle
          if (ball.vy > 0 && ball.y + R >= PY && ball.y + R <= PY + PH + 10 && Math.abs(ball.x - pad.x) <= pad.w / 2 + R) {
            const t = GG.clamp((ball.x - pad.x) / (pad.w / 2), -1, 1);
            const ang = t * 1.05;
            ball.vx = Math.sin(ang) * ball.speed;
            ball.vy = -Math.cos(ang) * ball.speed;
            ball.y = PY - R;
            api.sfx.tap();
          }

          // Bricks
          for (const b of bricks) {
            if (b.hp <= 0) continue;
            const nx = GG.clamp(ball.x, b.x, b.x + BW), ny = GG.clamp(ball.y, b.y, b.y + BH);
            const dx = ball.x - nx, dy = ball.y - ny;
            if (dx * dx + dy * dy <= R * R) {
              const overX = Math.min(ball.x + R - b.x, b.x + BW - (ball.x - R));
              const overY = Math.min(ball.y + R - b.y, b.y + BH - (ball.y - R));
              if (overX < overY) ball.vx = ball.x < b.x + BW / 2 ? -Math.abs(ball.vx) : Math.abs(ball.vx);
              else ball.vy = ball.y < b.y + BH / 2 ? -Math.abs(ball.vy) : Math.abs(ball.vy);
              b.hp--;
              if (b.hp <= 0) { api.add(10 + (8 - b.row) * 2); burst(b.x + BW / 2, b.y + BH / 2, rowColor(b.row)); api.sfx.point(); }
              else api.sfx.blip();
              ball.speed = Math.min(760, ball.speed + 4);
              const m = Math.hypot(ball.vx, ball.vy);
              ball.vx *= ball.speed / m; ball.vy *= ball.speed / m;
              break;
            }
          }
        }

        if (ball.y > H + 20) {
          lives--;
          api.sfx.bad();
          if (lives <= 0) { api.info(""); api.over({ text: `You reached level ${level}.` }); return; }
          serve();
        }
      }

      if (bricks.every((b) => b.hp <= 0)) {
        level++;
        api.add(100);
        api.sfx.win();
        buildLevel();
        serve();
      }

      for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
      parts = parts.filter((q) => q.life > 0);
    },
    draw(ctx) {
      for (const b of bricks) {
        if (b.hp <= 0) continue;
        GG.glassRect(ctx, b.x, b.y, BW, BH, 6, b.hp > 1 ? "rgba(220,220,255,0.9)" : rowColor(b.row));
      }
      for (const q of parts) { ctx.globalAlpha = q.life * 2; ctx.fillStyle = q.color; ctx.fillRect(q.x, q.y, 4, 4); }
      ctx.globalAlpha = 1;

      ctx.shadowColor = "#8fb6ff"; ctx.shadowBlur = 18;
      GG.glassRect(ctx, pad.x - pad.w / 2, PY, pad.w, PH, 7, "#6aa1ff");
      ctx.shadowColor = "#fff";
      ctx.beginPath(); ctx.arc(ball.x, ball.y, R, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
      ctx.shadowBlur = 0;

      if (ball.stuck) {
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.font = "600 16px system-ui"; ctx.textAlign = "center";
        ctx.fillText("Tap or press Space to launch", W / 2, PY - 60);
      }
    }
  });
})();
