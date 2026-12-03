// Bop the Bots: tap robots as they pop up. Don't tap the bombs!
(function () {
  const W = 600, H = 640, COLS = 3, ROWS = 3, CELL = 170, TIME = 40;
  const OX = (W - COLS * CELL) / 2, OY = 90;
  let holes, spawnIn, timeLeft, combo, pops, shake;

  function reset() {
    holes = Array.from({ length: COLS * ROWS }, (_, i) => ({ i, cx: OX + (i % COLS) * CELL + CELL / 2, cy: OY + Math.floor(i / COLS) * CELL + CELL / 2 + 20, up: 0, kind: null, life: 0, hit: 0 }));
    spawnIn = 0.6;
    timeLeft = TIME;
    combo = 0;
    pops = [];
    shake = 0;
  }

  function spawn() {
    const free = holes.filter((h) => !h.kind);
    if (!free.length) return;
    const h = GG.pick(free);
    const elapsed = TIME - timeLeft;
    h.kind = Math.random() < Math.min(0.28, 0.08 + elapsed * 0.006) ? "bomb" : Math.random() < 0.12 ? "gold" : "bot";
    h.life = Math.max(0.55, 1.25 - elapsed * 0.018);
    h.hit = 0;
  }

  function tap(x, y, api) {
    for (const h of holes) {
      if (!h.kind || h.hit || h.up < 0.4) continue;
      if (Math.abs(x - h.cx) < 60 && y > h.cy - 95 && y < h.cy + 30) {
        h.hit = 0.3;
        if (h.kind === "bomb") {
          api.add(-5);
          if (api.score < 0) api.setScore(0);
          combo = 0;
          shake = 0.35;
          api.sfx.hit();
          pops.push({ x: h.cx, y: h.cy - 60, text: "-5", t: 0.8, color: "#ff6b8a" });
        } else {
          combo++;
          const pts = (h.kind === "gold" ? 5 : 1) + (combo >= 5 ? 1 : 0);
          api.add(pts);
          api.sfx.tone(500 + Math.min(combo, 10) * 40, 0.07, "triangle", 0.06);
          pops.push({ x: h.cx, y: h.cy - 60, text: `+${pts}`, t: 0.8, color: h.kind === "gold" ? "#ffd34f" : "#7df9ff" });
        }
        return;
      }
    }
    combo = 0;
  }

  function drawBot(ctx, h) {
    const y = h.cy - 70 * h.up;
    ctx.save();
    ctx.beginPath();
    ctx.rect(h.cx - 70, h.cy - 140, 140, 140);
    ctx.clip();
    if (h.kind === "bomb") {
      ctx.fillStyle = "#2a2340";
      ctx.beginPath(); ctx.arc(h.cx, y, 34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ff6b8a"; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = "#ffd34f"; ctx.beginPath(); ctx.moveTo(h.cx + 18, y - 26); ctx.quadraticCurveTo(h.cx + 34, y - 46, h.cx + 26, y - 56); ctx.stroke();
      ctx.fillStyle = "#ff6b8a"; ctx.font = "800 26px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("!", h.cx, y + 2);
    } else {
      const body = h.kind === "gold" ? "#ffd34f" : "#8fb6ff";
      GG.glassRect(ctx, h.cx - 36, y - 34, 72, 68, 18, body);
      ctx.fillStyle = "#0b1026";
      const blink = h.hit ? 0 : 1;
      if (h.hit) {
        ctx.strokeStyle = "#0b1026"; ctx.lineWidth = 3;
        for (const ex of [-14, 14]) { ctx.beginPath(); ctx.moveTo(h.cx + ex - 6, y - 10); ctx.lineTo(h.cx + ex + 6, y + 2); ctx.moveTo(h.cx + ex + 6, y - 10); ctx.lineTo(h.cx + ex - 6, y + 2); ctx.stroke(); }
      } else {
        for (const ex of [-14, 14]) { ctx.beginPath(); ctx.arc(h.cx + ex, y - 4, 7 * blink, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.fillRect(h.cx - 12, y + 14, 24, 4);
      ctx.strokeStyle = body; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(h.cx, y - 34); ctx.lineTo(h.cx, y - 48); ctx.stroke();
      ctx.fillStyle = "#ff5fa2"; ctx.beginPath(); ctx.arc(h.cx, y - 50, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  GG.start({
    W, H,
    help: "Tap the robots as they pop up. Gold bots are worth 5. Tapping a bomb costs 5 points. You have 40 seconds.",
    keys: "Click or tap",
    reset,
    onPointerDown(x, y, api) { tap(x, y, api); },
    update(dt, api) {
      timeLeft -= dt;
      api.info(`⏱ ${Math.max(0, Math.ceil(timeLeft))}s${combo >= 5 ? ` · combo ×${combo}` : ""}`);
      if (timeLeft <= 0) { api.info(""); api.over({ title: "Time's up!", text: "Nice bopping!" }); return; }
      spawnIn -= dt;
      if (spawnIn <= 0) { spawn(); spawnIn = Math.max(0.28, 0.75 - (TIME - timeLeft) * 0.012) * GG.rand(0.7, 1.2); }
      for (const h of holes) {
        if (!h.kind) continue;
        if (h.hit) {
          h.hit -= dt;
          h.up = Math.max(0, h.up - dt * 5);
          if (h.hit <= 0) { h.kind = null; h.hit = 0; h.up = 0; }
          continue;
        }
        h.life -= dt;
        h.up = h.life > 0 ? Math.min(1, h.up + dt * 7) : Math.max(0, h.up - dt * 6);
        if (h.life <= 0 && h.up <= 0) { h.kind = null; }
      }
      for (const p of pops) { p.t -= dt; p.y -= 50 * dt; }
      pops = pops.filter((p) => p.t > 0);
      shake = Math.max(0, shake - dt);
    },
    draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(GG.rand(-8, 8) * shake, GG.rand(-8, 8) * shake);
      for (const h of holes) {
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath(); ctx.ellipse(h.cx, h.cy, 62, 20, 0, 0, Math.PI * 2); ctx.fill();
        if (h.kind) drawBot(ctx, h);
        ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(h.cx, h.cy, 62, 20, 0, 0, Math.PI); ctx.stroke();
      }
      for (const p of pops) {
        ctx.globalAlpha = Math.min(1, p.t * 2);
        ctx.fillStyle = p.color; ctx.font = "800 28px system-ui"; ctx.textAlign = "center";
        ctx.fillText(p.text, p.x, p.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  });
})();
