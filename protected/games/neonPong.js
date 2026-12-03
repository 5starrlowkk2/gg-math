// Neon Pong: first to 7 points against the computer.
(function () {
  const W = 800, H = 500, PW = 14, PH = 92, R = 9, WIN = 7;
  let you, cpu, ball, ys, cs, serveIn, trail;

  function serve(dir) {
    const a = GG.rand(-0.45, 0.45);
    ball = { x: W / 2, y: H / 2, vx: Math.cos(a) * 380 * dir, vy: Math.sin(a) * 380, speed: 380 };
    serveIn = 0.8;
  }

  function reset() {
    you = { y: H / 2 };
    cpu = { y: H / 2, react: 0 };
    ys = 0;
    cs = 0;
    trail = [];
    serve(GG.pick([-1, 1]));
  }

  function bounce(px, py, dir, api) {
    const t = GG.clamp((ball.y - py) / (PH / 2), -1, 1);
    ball.speed = Math.min(900, ball.speed + 28);
    const a = t * 0.95;
    ball.vx = Math.cos(a) * ball.speed * dir;
    ball.vy = Math.sin(a) * ball.speed;
    ball.x = px + dir * (PW / 2 + R + 1);
    api.sfx.tone(dir > 0 ? 520 : 440, 0.06, "square", 0.04);
  }

  GG.start({
    W, H,
    help: `Move your paddle on the left to return the ball. First to ${WIN} wins.`,
    keys: "Mouse / touch, W S or ↑ ↓ to move",
    scoreLabel: "You",
    reset,
    onPointerMove(x, y) { you.y = y; },
    onPointerDown(x, y) { you.y = y; },
    update(dt, api) {
      const k = api.keys;
      const dy = (k.has("ArrowDown") || k.has("KeyS") ? 1 : 0) - (k.has("ArrowUp") || k.has("KeyW") ? 1 : 0);
      you.y += dy * 560 * dt;
      you.y = GG.clamp(you.y, PH / 2, H - PH / 2);
      api.info(`You ${ys} – ${cs} CPU`);

      // Computer: follows the ball with a top speed and a small aiming error
      const target = ball.vx > 0 ? ball.y + cpu.react : H / 2;
      cpu.react += (GG.rand(-60, 60) - cpu.react) * dt;
      const cpuSpeed = 330 + ys * 25;
      cpu.y += GG.clamp(target - cpu.y, -cpuSpeed * dt, cpuSpeed * dt);
      cpu.y = GG.clamp(cpu.y, PH / 2, H - PH / 2);

      if (serveIn > 0) { serveIn -= dt; return; }
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      trail.push({ x: ball.x, y: ball.y });
      if (trail.length > 12) trail.shift();
      if (ball.y < R) { ball.y = R; ball.vy = Math.abs(ball.vy); api.sfx.blip(); }
      if (ball.y > H - R) { ball.y = H - R; ball.vy = -Math.abs(ball.vy); api.sfx.blip(); }

      const yx = 30, cx = W - 30;
      if (ball.vx < 0 && ball.x - R < yx + PW / 2 && ball.x > yx - PW && Math.abs(ball.y - you.y) < PH / 2 + R) bounce(yx, you.y, 1, api);
      if (ball.vx > 0 && ball.x + R > cx - PW / 2 && ball.x < cx + PW && Math.abs(ball.y - cpu.y) < PH / 2 + R) bounce(cx, cpu.y, -1, api);

      if (ball.x < -30) { cs++; api.sfx.bad(); trail = []; serve(1); }
      if (ball.x > W + 30) { ys++; api.setScore(ys); api.sfx.point(); trail = []; serve(-1); }
      if (ys >= WIN) { api.info(""); api.over({ win: true, title: "You win!", text: `Final score ${ys} – ${cs}.` }); }
      else if (cs >= WIN) { api.info(""); api.over({ title: "CPU wins", text: `Final score ${ys} – ${cs}. So close!` }); }
    },
    draw(ctx) {
      ctx.setLineDash([10, 14]);
      ctx.strokeStyle = "rgba(255,255,255,0.25)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(W / 2, 10); ctx.lineTo(W / 2, H - 10); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.font = "800 120px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(ys), W / 4, H / 2);
      ctx.fillText(String(cs), (W * 3) / 4, H / 2);

      trail.forEach((t, i) => { ctx.globalAlpha = i / trail.length * 0.4; ctx.fillStyle = "#7df9ff"; ctx.beginPath(); ctx.arc(t.x, t.y, R * (i / trail.length), 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;

      ctx.shadowBlur = 18;
      ctx.shadowColor = "#6aa1ff";
      GG.glassRect(ctx, 30 - PW / 2, you.y - PH / 2, PW, PH, 7, "#6aa1ff");
      ctx.shadowColor = "#ff5fa2";
      GG.glassRect(ctx, W - 30 - PW / 2, cpu.y - PH / 2, PW, PH, 7, "#ff5fa2");
      ctx.shadowColor = "#ffffff";
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(ball.x, ball.y, R, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
  });
})();
