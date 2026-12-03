// Space Drift: pilot a ship, blast drifting rocks, survive the waves.
(function () {
  const W = 800, H = 560;
  let ship, bullets, rocks, parts, lives, wave, cooldown, invuln, aim;

  const wrap = (o) => { o.x = (o.x + W) % W; o.y = (o.y + H) % H; };

  function makeRock(x, y, size) {
    const r = [0, 14, 26, 44][size];
    const sp = GG.rand(40, 90) * (4 - size) * 0.6 + wave * 6;
    const a = GG.rand(0, Math.PI * 2);
    const pts = Array.from({ length: 11 }, (_, i) => ({ a: (i / 11) * Math.PI * 2, r: r * GG.rand(0.75, 1.1) }));
    return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r, size, rot: 0, vr: GG.rand(-1, 1), pts };
  }

  function startWave() {
    rocks = [];
    for (let i = 0; i < 3 + wave; i++) {
      // Spawn along the edges, away from the ship
      const edge = Math.random() < 0.5;
      const x = edge ? GG.rand(0, W) : GG.pick([0, W - 1]);
      const y = edge ? GG.pick([0, H - 1]) : GG.rand(0, H);
      rocks.push(makeRock(x, y, 3));
    }
  }

  function respawn() { ship = { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0 }; invuln = 2.5; }

  function reset() {
    lives = 3;
    wave = 1;
    bullets = [];
    parts = [];
    cooldown = 0;
    aim = null;
    respawn();
    startWave();
  }

  function shoot(api) {
    if (cooldown > 0) return;
    cooldown = 0.18;
    bullets.push({ x: ship.x + Math.cos(ship.a) * 16, y: ship.y + Math.sin(ship.a) * 16, vx: Math.cos(ship.a) * 620 + ship.vx, vy: Math.sin(ship.a) * 620 + ship.vy, life: 0.9 });
    api.sfx.tone(900, 0.05, "square", 0.025, -500);
  }

  function boom(x, y, n, color) {
    for (let i = 0; i < n; i++) parts.push({ x, y, vx: GG.rand(-200, 200), vy: GG.rand(-200, 200), life: GG.rand(0.3, 0.8), color });
  }

  GG.start({
    W, H,
    help: "Blast the rocks before they hit you. Big rocks split into smaller ones. Clear the screen to start the next wave.",
    keys: "← → turn · ↑ thrust · Space fire · Touch: hold to fly toward your finger and fire",
    reset,
    onPointerDown(x, y) { aim = { x, y }; },
    onPointerMove(x, y, api) { if (api.pointer.down) aim = { x, y }; },
    onPointerUp() { aim = null; },
    update(dt, api) {
      api.info(`Lives ${"♥".repeat(lives)} · Wave ${wave}`);
      cooldown -= dt;
      invuln = Math.max(0, invuln - dt);
      const k = api.keys;
      let thrust = k.has("ArrowUp") || k.has("KeyW");
      if (k.has("ArrowLeft") || k.has("KeyA")) ship.a -= 4.2 * dt;
      if (k.has("ArrowRight") || k.has("KeyD")) ship.a += 4.2 * dt;
      if (k.has("Space")) shoot(api);
      if (aim) {
        const target = Math.atan2(aim.y - ship.y, aim.x - ship.x);
        let d = target - ship.a;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        ship.a += GG.clamp(d, -6 * dt, 6 * dt);
        thrust = Math.hypot(aim.x - ship.x, aim.y - ship.y) > 60;
        if (Math.abs(d) < 0.3) shoot(api);
      }
      if (thrust) {
        ship.vx += Math.cos(ship.a) * 330 * dt;
        ship.vy += Math.sin(ship.a) * 330 * dt;
        if (Math.random() < 0.7) parts.push({ x: ship.x - Math.cos(ship.a) * 12, y: ship.y - Math.sin(ship.a) * 12, vx: -Math.cos(ship.a) * 120 + GG.rand(-30, 30), vy: -Math.sin(ship.a) * 120 + GG.rand(-30, 30), life: 0.3, color: "#ffb84f" });
      }
      ship.vx *= Math.pow(0.55, dt);
      ship.vy *= Math.pow(0.55, dt);
      const sp = Math.hypot(ship.vx, ship.vy);
      if (sp > 380) { ship.vx *= 380 / sp; ship.vy *= 380 / sp; }
      ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship);

      for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; wrap(b); }
      for (const r of rocks) { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt; wrap(r); }
      for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }

      const born = [];
      for (const b of bullets) {
        for (const r of rocks) {
          if (r.dead || b.life <= 0) continue;
          if (Math.hypot(b.x - r.x, b.y - r.y) < r.r) {
            b.life = 0;
            r.dead = true;
            api.add([0, 100, 50, 20][r.size]);
            boom(r.x, r.y, 8 + r.size * 4, "#c9d6ff");
            api.sfx.tone(160 + r.size * 40, 0.15, "sawtooth", 0.04, -80);
            if (r.size > 1) born.push(makeRock(r.x, r.y, r.size - 1), makeRock(r.x, r.y, r.size - 1));
          }
        }
      }
      rocks = rocks.filter((r) => !r.dead).concat(born);
      bullets = bullets.filter((b) => b.life > 0);
      parts = parts.filter((p) => p.life > 0);

      if (invuln <= 0) {
        for (const r of rocks) {
          if (Math.hypot(ship.x - r.x, ship.y - r.y) < r.r + 10) {
            boom(ship.x, ship.y, 30, "#6aa1ff");
            api.sfx.hit();
            lives--;
            if (lives <= 0) { api.info(""); api.over({ text: `You reached wave ${wave}.` }); return; }
            respawn();
            break;
          }
        }
      }

      if (rocks.length === 0) {
        wave++;
        api.add(250);
        api.sfx.win();
        startWave();
        invuln = 1.5;
      }
    },
    draw(ctx, api) {
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      for (let i = 0; i < 60; i++) ctx.fillRect((i * 137) % W, (i * 89) % H, 1.5, 1.5);

      ctx.lineWidth = 2;
      for (const r of rocks) {
        ctx.save();
        ctx.translate(r.x, r.y); ctx.rotate(r.rot);
        ctx.beginPath();
        r.pts.forEach((p, i) => { const x = Math.cos(p.a) * p.r, y = Math.sin(p.a) * p.r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.closePath();
        ctx.fillStyle = "rgba(160,170,230,0.18)";
        ctx.fill();
        ctx.strokeStyle = "rgba(210,220,255,0.85)";
        ctx.stroke();
        ctx.restore();
      }
      for (const p of parts) { ctx.globalAlpha = Math.max(0, p.life * 2); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ffe27a";
      for (const b of bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 2.6, 0, Math.PI * 2); ctx.fill(); }

      if (invuln > 0 && Math.floor(api.time * 10) % 2 === 0 && api.state === "play") return;
      ctx.save();
      ctx.translate(ship.x, ship.y); ctx.rotate(ship.a);
      ctx.shadowColor = "#6aa1ff"; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-11, -10); ctx.lineTo(-6, 0); ctx.lineTo(-11, 10); ctx.closePath();
      ctx.fillStyle = "#9cc0ff"; ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
    }
  });
})();
