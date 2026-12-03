// Helix Smash: hold to smash the ball down through spinning rings. Never touch the dark parts!
(function () {
  const W = 420, H = 720, BALL_X = W / 2, BALL_R = 14, GAP = 120, SEG = 8, RING_W = 360, THICK = 22;
  let A, rings, ball, holding, camY, level, combo, shards, smashed, total;

  // Each ring is a band of segments that slides sideways (our flat take on a spinning tower).
  function buildLevel() {
    rings = [];
    total = 12 + level * 3;
    const danger = Math.min(0.45, 0.12 + level * 0.04);
    for (let i = 0; i < total; i++) {
      const segs = [];
      const hole = GG.randi(0, SEG - 1);
      for (let s = 0; s < SEG; s++) {
        if (s === hole) segs.push("gap");
        else segs.push(i > 1 && Math.random() < danger ? "dark" : "safe");
      }
      // Never a fully dark ring
      if (!segs.includes("safe")) segs[(hole + 1) % SEG] = "safe";
      rings.push({ y: 260 + i * GAP, segs, offset: Math.random() * RING_W, speed: GG.rand(40, 90) * GG.pick([-1, 1]) * (1 + level * 0.08), hue: (i * 23 + level * 40) % 360, broken: false });
    }
    ball = { y: 200, vy: 0 };
    camY = 0;
    smashed = 0;
  }

  // Which segment of a ring is under the ball right now?
  function segUnderBall(r) {
    const segW = RING_W / SEG;
    const local = (((BALL_X - (W - RING_W) / 2 - r.offset) % RING_W) + RING_W) % RING_W;
    return r.segs[Math.floor(local / segW)];
  }

  GG.start({
    W, H,
    help: "Hold to smash the ball down through the rings. Coloured parts break; dark parts end the game. Let go to bounce safely while you wait for a better spot. Reach the bottom to clear the level.",
    keys: "Hold mouse / finger or Space",
    reset(api) { A = api; level = 1; combo = 0; shards = []; buildLevel(); },
    onPointerDown() { holding = true; },
    onPointerUp() { holding = false; },
    update(dt, api) {
      holding = api.pointer.down || api.keys.has("Space") || api.keys.has("ArrowDown");
      api.info(`Level ${level} · ${smashed}/${total}`);
      for (const r of rings) r.offset = (r.offset + r.speed * dt + RING_W) % RING_W;
      for (const s of shards) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 1200 * dt; s.life -= dt; }
      shards = shards.filter((s) => s.life > 0);

      ball.vy += 1600 * dt;
      if (holding) ball.vy = Math.max(ball.vy, 520);
      const prevY = ball.y;
      ball.y += ball.vy * dt;

      const next = rings.find((r) => !r.broken);
      if (next && prevY + BALL_R <= next.y && ball.y + BALL_R >= next.y) {
        const seg = segUnderBall(next);
        if (seg === "gap") {
          next.broken = true; smashed++; combo++; api.add(1); api.sfx.tone(500 + combo * 30, 0.05, "triangle", 0.05);
        } else if (holding && seg === "safe") {
          next.broken = true; smashed++; combo++;
          api.add(combo >= 3 ? 2 : 1);
          api.sfx.tone(380 + Math.min(combo, 12) * 35, 0.06, "square", 0.04);
          for (let i = 0; i < 10; i++) shards.push({ x: BALL_X + GG.rand(-RING_W / 2, RING_W / 2), y: next.y, vx: GG.rand(-200, 200), vy: GG.rand(-300, -50), life: 0.8, hue: next.hue });
        } else if (holding && seg === "dark") {
          api.sfx.hit();
          api.over({ text: `You smashed ${smashed} of ${total} rings on level ${level}.` });
          return;
        } else {
          // Not holding: bounce on top of the ring
          ball.y = next.y - BALL_R;
          ball.vy = -620;
          combo = 0;
          api.sfx.tone(260, 0.03, "triangle", 0.04);
        }
      }

      camY += (ball.y - 300 - camY) * Math.min(1, dt * 6);

      if (rings.every((r) => r.broken) && ball.y > rings[rings.length - 1].y + 80) {
        api.add(10);
        api.sfx.win();
        level++;
        buildLevel();
      }
    },
    draw(ctx) {
      ctx.save();
      ctx.translate(0, -camY);
      // Central pole
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(BALL_X - 18, camY, 36, H);
      const left = (W - RING_W) / 2, segW = RING_W / SEG;
      for (const r of rings) {
        if (r.broken || r.y < camY - 40 || r.y > camY + H + 40) continue;
        for (let s = 0; s < SEG; s++) {
          const kind = r.segs[s];
          if (kind === "gap") continue;
          // Segments wrap around the band, so draw each one possibly in two pieces
          const x0 = (s * segW + r.offset) % RING_W;
          const pieces = x0 + segW > RING_W ? [[x0, RING_W - x0], [0, x0 + segW - RING_W]] : [[x0, segW]];
          for (const [px, pw] of pieces) {
            const color = kind === "dark" ? "#1e1b2e" : `hsl(${r.hue},85%,58%)`;
            GG.glassRect(ctx, left + px + 1, r.y, pw - 2, THICK, 5, color);
            if (kind === "dark") { ctx.strokeStyle = "rgba(255,80,120,0.5)"; ctx.lineWidth = 1; ctx.strokeRect(left + px + 2, r.y + 1, pw - 4, THICK - 2); }
          }
        }
      }
      for (const s of shards) { ctx.globalAlpha = s.life; ctx.fillStyle = `hsl(${s.hue},85%,60%)`; ctx.fillRect(s.x, s.y, 8, 5); }
      ctx.globalAlpha = 1;
      ctx.shadowColor = holding ? "#ffb84f" : "#fff"; ctx.shadowBlur = holding ? 24 : 12;
      const g = ctx.createRadialGradient(BALL_X - 4, ball.y - 5, 2, BALL_X, ball.y, BALL_R);
      g.addColorStop(0, "#fff"); g.addColorStop(1, holding ? "#ff7a59" : "#ff5fa2");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(BALL_X, ball.y, BALL_R, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();

      // Progress bar
      ctx.fillStyle = "rgba(255,255,255,0.15)"; GG.rrect(ctx, 60, 70, W - 120, 10, 5); ctx.fill();
      ctx.fillStyle = "#5eead4"; GG.rrect(ctx, 60, 70, (W - 120) * (smashed / total), 10, 5); ctx.fill();
      if (combo >= 3) { ctx.fillStyle = "#ffd34f"; ctx.font = "800 22px system-ui"; ctx.textAlign = "center"; ctx.fillText(`🔥 ×${combo}`, W / 2, 112); }
    }
  });
})();
