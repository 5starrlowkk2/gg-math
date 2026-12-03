// Meteor Dodge: steer your orb through a meteor shower and grab stars.
(function () {
  const W = 480, H = 720, PR = 14;
  let p, meteors, stars, spawnIn, starIn, t, shield, parts, bonus, starCount;

  function reset() {
    p = { x: W / 2, y: H - 120, tx: W / 2, ty: H - 120 };
    meteors = [];
    stars = [];
    parts = [];
    spawnIn = 0.6;
    starIn = 2;
    t = 0;
    shield = 0;
    bonus = 0;
    starCount = 0;
  }

  GG.start({
    W, H,
    help: "Dodge the falling meteors. Stars are worth 10 points, and every 5th star gives you a shield.",
    keys: "Mouse / touch to steer · or arrow keys",
    reset,
    onPointerDown(x, y, api, e) { api.lastPointerType = e.pointerType; p.tx = x; p.ty = y - (e.pointerType === "mouse" ? 0 : 40); },
    onPointerMove(x, y, api, e) {
      api.lastPointerType = e.pointerType; if (api.pointer.down || api.lastPointerType === "mouse") { p.tx = x; p.ty = y - (e.pointerType === "mouse" ? 0 : 40); } },
    update(dt, api) {
      t += dt;
      const k = api.keys;
      const dx = (k.has("ArrowRight") || k.has("KeyD") ? 1 : 0) - (k.has("ArrowLeft") || k.has("KeyA") ? 1 : 0);
      const dy = (k.has("ArrowDown") || k.has("KeyS") ? 1 : 0) - (k.has("ArrowUp") || k.has("KeyW") ? 1 : 0);
      if (dx || dy) { p.tx = p.x + dx * 60; p.ty = p.y + dy * 60; }
      p.tx = GG.clamp(p.tx, PR, W - PR);
      p.ty = GG.clamp(p.ty, 120, H - PR);
      const follow = Math.min(1, dt * 12);
      p.x += (p.tx - p.x) * follow;
      p.y += (p.ty - p.y) * follow;

      api.setScore(Math.floor(t * 5) + bonus);
      shield = Math.max(0, shield - dt);
      api.info(shield > 0 ? `🛡 ${shield.toFixed(1)}s` : `★ ${starCount % 5}/5`);

      spawnIn -= dt;
      if (spawnIn <= 0) {
        const r = GG.rand(10, 26 + Math.min(20, t));
        meteors.push({ x: GG.rand(r, W - r), y: -r, r, vy: GG.rand(170, 260) + t * 6, vx: GG.rand(-40, 40), rot: 0 });
        spawnIn = Math.max(0.12, 0.55 - t * 0.008);
      }
      starIn -= dt;
      if (starIn <= 0) { stars.push({ x: GG.rand(30, W - 30), y: -20, t: 0 }); starIn = GG.rand(1.4, 2.6); }

      for (const m of meteors) { m.x += m.vx * dt; m.y += m.vy * dt; m.rot += dt * 2; if (Math.random() < 0.4) parts.push({ x: m.x, y: m.y - m.r * 0.6, life: 0.35, r: m.r * 0.5 }); }
      for (const s of stars) { s.y += 160 * dt; s.t += dt; }
      for (const q of parts) q.life -= dt;
      parts = parts.filter((q) => q.life > 0);
      meteors = meteors.filter((m) => m.y - m.r < H + 10);

      for (const s of stars) {
        if (!s.got && Math.hypot(s.x - p.x, s.y - p.y) < PR + 14) {
          s.got = true;
          bonus += 10;
          starCount++;
          if (starCount % 5 === 0) { shield = 5; api.sfx.win(); } else api.sfx.point();
        }
      }
      stars = stars.filter((s) => !s.got && s.y < H + 20);

      for (const m of meteors) {
        if (Math.hypot(m.x - p.x, m.y - p.y) < m.r * 0.85 + PR) {
          if (shield > 0) { m.y = H + 100; api.sfx.blip(); continue; }
          api.sfx.hit();
          api.over({ text: `You survived ${t.toFixed(1)} seconds.` });
          return;
        }
      }
    },
    draw(ctx, api) {
      for (const q of parts) {
        ctx.globalAlpha = q.life * 1.5;
        ctx.fillStyle = "#ff8a3d";
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * q.life * 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const m of meteors) {
        const g = ctx.createRadialGradient(m.x - m.r * 0.3, m.y - m.r * 0.3, 2, m.x, m.y, m.r);
        g.addColorStop(0, "#ffcf8a"); g.addColorStop(0.5, "#c8553d"); g.addColorStop(1, "#5a1f2a");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      }
      for (const s of stars) {
        ctx.save();
        ctx.translate(s.x, s.y); ctx.rotate(s.t * 2);
        ctx.shadowColor = "#ffd34f"; ctx.shadowBlur = 14; ctx.fillStyle = "#ffd34f";
        ctx.beginPath();
        for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = (i / 10) * Math.PI * 2 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.shadowColor = "#7df9ff"; ctx.shadowBlur = 22;
      const g = ctx.createRadialGradient(p.x - 4, p.y - 5, 2, p.x, p.y, PR);
      g.addColorStop(0, "#ffffff"); g.addColorStop(0.4, "#7df9ff"); g.addColorStop(1, "#3a6bff");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, PR, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      if (shield > 0) {
        ctx.strokeStyle = `rgba(150,240,255,${0.5 + Math.sin(api.time * 12) * 0.3})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, PR + 10, 0, Math.PI * 2); ctx.stroke();
      }
    }
  });
})();
