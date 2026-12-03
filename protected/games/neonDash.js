// Neon Dash: auto-runner. Jump over spikes and blocks; the track speeds up.
(function () {
  const W = 800, H = 450, GROUND = 360, SIZE = 34, X = 130;
  const GRAV = 2800, JUMP = -930;
  let p, obs, parts, speed, dist, spawnIn, stars, hue;

  function reset() {
    p = { y: GROUND - SIZE, vy: 0, rot: 0, grounded: true, coyote: 0, buffer: 0 };
    obs = [];
    parts = [];
    speed = 380;
    dist = 0;
    spawnIn = 1.2;
    hue = 200;
    stars = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * (GROUND - 40), s: Math.random() * 1.6 + 0.4 }));
  }

  function jump() { p.buffer = 0.12; }

  function spawn() {
    const r = Math.random();
    const x = W + 40;
    if (r < 0.45) {
      const n = speed > 600 && Math.random() < 0.4 ? 3 : Math.random() < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) obs.push({ type: "spike", x: x + i * 30, w: 30, h: 32 });
    } else if (r < 0.8) {
      const h = GG.pick([36, 52, 68]);
      obs.push({ type: "block", x, w: GG.pick([40, 60, 90]), h });
    } else {
      // Raised block with a spike in front of it
      obs.push({ type: "spike", x, w: 30, h: 32 });
      obs.push({ type: "block", x: x + 110, w: 70, h: 44 });
    }
    const gap = GG.rand(0.75, 1.35) * (420 / speed) + 0.35;
    spawnIn = gap;
  }

  function hit(o) {
    const px = X + 5, py = p.y + 5, ps = SIZE - 10;
    if (o.type === "spike") {
      // Triangle approximated by a narrower box near its tip
      const sx = o.x + 8, sw = o.w - 16, sy = GROUND - o.h + 10;
      return px < sx + sw && px + ps > sx && py + ps > sy;
    }
    return px < o.x + o.w && px + ps > o.x && py + ps > GROUND - o.h;
  }

  GG.start({
    W, H,
    help: "Jump over spikes and land on blocks. Hitting a spike or the side of a block ends the run.",
    keys: "Space / ↑ / tap to jump",
    scoreLabel: "Distance",
    formatScore: (n) => `${n} m`,
    reset,
    onKey(code) { if (code === "Space" || code === "ArrowUp" || code === "KeyW") jump(); },
    onPointerDown() { jump(); },
    update(dt, api) {
      speed = Math.min(920, speed + 11 * dt);
      dist += speed * dt;
      api.setScore(Math.floor(dist / 40));
      hue = (hue + dt * 8) % 360;

      // Platform under the player (top of a block)
      let floor = GROUND;
      for (const o of obs) {
        if (o.type === "block" && X + SIZE - 4 > o.x && X + 4 < o.x + o.w && p.y + SIZE <= GROUND - o.h + 22) {
          floor = Math.min(floor, GROUND - o.h);
        }
      }

      p.buffer -= dt;
      p.coyote = p.grounded ? 0.09 : p.coyote - dt;
      if (p.buffer > 0 && p.coyote > 0) {
        p.vy = JUMP;
        p.grounded = false;
        p.coyote = 0;
        p.buffer = 0;
        api.sfx.tone(520, 0.07, "square", 0.03, 260);
      }
      // Holding jump makes the jump a little higher
      const holding = api.keys.has("Space") || api.keys.has("ArrowUp") || api.keys.has("KeyW") || api.pointer.down;
      p.vy += GRAV * (holding && p.vy < 0 ? 0.62 : 1) * dt;
      p.y += p.vy * dt;
      if (p.y + SIZE >= floor && p.vy >= 0) {
        p.y = floor - SIZE;
        p.vy = 0;
        if (!p.grounded) p.rot = Math.round(p.rot / (Math.PI / 2)) * (Math.PI / 2);
        p.grounded = true;
      } else {
        p.grounded = false;
        p.rot += dt * 7;
      }

      spawnIn -= dt;
      if (spawnIn <= 0) spawn();
      for (const o of obs) o.x -= speed * dt;
      obs = obs.filter((o) => o.x + o.w > -20);

      if (p.grounded && Math.random() < 0.6) parts.push({ x: X, y: p.y + SIZE - 4, vx: -speed * 0.3 - Math.random() * 60, vy: -Math.random() * 60, life: 0.4 });
      for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
      parts = parts.filter((q) => q.life > 0);

      for (const s of stars) { s.x -= s.s * speed * 0.05 * dt; if (s.x < 0) s.x += W; }

      for (const o of obs) {
        if (hit(o)) {
          for (let i = 0; i < 24; i++) parts.push({ x: X + SIZE / 2, y: p.y + SIZE / 2, vx: GG.rand(-300, 300), vy: GG.rand(-400, 100), life: 0.8 });
          api.sfx.hit();
          api.over({ text: "Ouch! Try for a longer run." });
          return;
        }
      }
    },
    draw(ctx) {
      const c1 = `hsl(${hue},90%,62%)`, c2 = `hsl(${(hue + 60) % 360},90%,62%)`;
      for (const s of stars) { ctx.fillStyle = `rgba(255,255,255,${0.25 + s.s * 0.3})`; ctx.fillRect(s.x, s.y, s.s * 1.5, s.s * 1.5); }

      // Perspective floor grid
      ctx.fillStyle = "rgba(10,12,40,0.6)";
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.strokeStyle = c1;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      const off = (dist * 0.5) % 60;
      for (let x = -off; x < W + 60; x += 60) { ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x - 140, H); ctx.stroke(); }
      for (let y = GROUND + 18; y < H; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.shadowColor = c1; ctx.shadowBlur = 14;
      ctx.fillStyle = c1;
      ctx.fillRect(0, GROUND - 2, W, 3);

      for (const o of obs) {
        if (o.type === "spike") {
          ctx.fillStyle = "#ff4f7b"; ctx.shadowColor = "#ff4f7b";
          ctx.beginPath(); ctx.moveTo(o.x, GROUND); ctx.lineTo(o.x + o.w / 2, GROUND - o.h); ctx.lineTo(o.x + o.w, GROUND); ctx.closePath(); ctx.fill();
        } else {
          ctx.shadowColor = c2;
          GG.glassRect(ctx, o.x, GROUND - o.h, o.w, o.h, 6, `hsla(${(hue + 60) % 360},80%,55%,0.85)`);
        }
      }
      ctx.shadowBlur = 0;

      for (const q of parts) { ctx.globalAlpha = Math.max(0, q.life * 2); ctx.fillStyle = c1; ctx.fillRect(q.x, q.y, 4, 4); }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(X + SIZE / 2, p.y + SIZE / 2);
      ctx.rotate(p.rot);
      ctx.shadowColor = "#7df9ff"; ctx.shadowBlur = 18;
      GG.glassRect(ctx, -SIZE / 2, -SIZE / 2, SIZE, SIZE, 7, "#38d9ff");
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#0b1026";
      ctx.fillRect(2, -8, 6, 6); ctx.fillRect(-8, -8, 6, 6);
      ctx.restore();
    }
  });
})();
