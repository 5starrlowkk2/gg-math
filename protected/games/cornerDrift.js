// Corner Drift: one-button drifting along a zig-zag road. Tap to flip direction.
(function () {
  const W = 420, H = 720, ROAD = 64;
  let A, car, path, speed, camY, trail, gems, dist, turnFlash, bonusPts;

  // The road is a chain of diagonal segments; each one goes up-left or up-right.
  function extend() {
    while (path[path.length - 1].y > car.y - H) {
      const last = path[path.length - 1];
      const prevDir = path.length > 1 ? Math.sign(last.x - path[path.length - 2].x) : 1;
      let dir = -prevDir;
      let len = GG.rand(70, 210);
      // Keep the road on screen
      if (last.x + dir * len > W - 50 || last.x + dir * len < 50) len = Math.max(40, dir > 0 ? W - 50 - last.x : last.x - 50);
      const next = { x: last.x + dir * len, y: last.y - len };
      path.push(next);
      if (Math.random() < 0.45) {
        const t = GG.rand(0.3, 0.7);
        gems.push({ x: last.x + (next.x - last.x) * t, y: last.y + (next.y - last.y) * t, got: false });
      }
    }
    while (path.length > 3 && path[1].y > car.y + H) path.shift();
    gems = gems.filter((g) => g.y < car.y + H && !g.got);
  }

  function distToRoad(x, y) {
    let best = Infinity;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
      const t = GG.clamp(((x - a.x) * dx + (y - a.y) * dy) / l2, 0, 1);
      best = Math.min(best, Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t)));
    }
    return best;
  }

  function reset(api) {
    A = api;
    car = { x: W / 2, y: 0, dir: 1, angle: -Math.PI / 4 };
    // Start with a short straight run so the player has time to react
    path = [{ x: W / 2 - 120, y: 120 }, { x: W / 2 + 110, y: -110 }];
    gems = [];
    speed = 210;
    camY = 0;
    trail = [];
    dist = 0;
    turnFlash = 0;
    bonusPts = 0;
    extend();
  }

  function flip() { car.dir *= -1; turnFlash = 0.15; A.sfx.tone(420, 0.05, "triangle", 0.04, 120); }

  if (location.search.includes("debug")) window.__cd = () => ({ car, path });

  GG.start({
    W, H,
    help: "Your car drives itself. Tap at each corner to flip its direction and stay on the road. Grab gems for bonus points.",
    keys: "Tap, click or Space to turn",
    reset,
    onKey(code) { if (code === "Space" || code === "ArrowLeft" || code === "ArrowRight") flip(); },
    onPointerDown() { flip(); },
    update(dt, api) {
      speed = Math.min(470, speed + 6 * dt);
      const target = car.dir > 0 ? -Math.PI / 4 : (-3 * Math.PI) / 4;
      // The car slides into the new direction a little (a drift), it doesn't snap
      let diff = Math.atan2(Math.sin(target - car.angle), Math.cos(target - car.angle));
      car.angle += diff * Math.min(1, dt * 11);
      car.x += Math.cos(car.angle) * speed * dt;
      car.y += Math.sin(car.angle) * speed * dt;
      dist += speed * dt;
      camY = car.y - 470;
      turnFlash = Math.max(0, turnFlash - dt);
      if (Math.abs(diff) > 0.2) trail.push({ x: car.x, y: car.y, a: 0.5 });
      for (const t of trail) t.a -= dt * 0.6;
      trail = trail.filter((t) => t.a > 0);
      extend();
      for (const g of gems) if (!g.got && Math.hypot(g.x - car.x, g.y - car.y) < 22) { g.got = true; api.sfx.point(); bonusPts += 10; }
      api.setScore(Math.floor(dist / 25) + bonusPts);
      if (distToRoad(car.x, car.y) > ROAD / 2 + 4) {
        api.sfx.hit();
        api.over({ text: "You drifted off the road!" });
      }
    },
    draw(ctx) {
      ctx.save();
      ctx.translate(0, -camY);
      // Road edges, then the road itself
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = ROAD + 8;
      ctx.beginPath(); path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
      ctx.strokeStyle = "#1f2440"; ctx.lineWidth = ROAD;
      ctx.stroke();
      ctx.setLineDash([14, 16]); ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
      for (const t of trail) { ctx.fillStyle = `rgba(20,20,30,${t.a})`; ctx.fillRect(t.x - 3, t.y - 3, 6, 6); }
      for (const g of gems) {
        ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(Math.PI / 4);
        ctx.shadowColor = "#5eead4"; ctx.shadowBlur = 14; ctx.fillStyle = "#5eead4"; ctx.fillRect(-7, -7, 14, 14);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(car.x, car.y); ctx.rotate(car.angle + Math.PI / 2);
      ctx.shadowColor = "#ff5fa2"; ctx.shadowBlur = turnFlash > 0 ? 26 : 14;
      GG.glassRect(ctx, -12, -20, 24, 40, 8, "#ff5fa2");
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(10,14,40,0.8)"; ctx.fillRect(-8, -12, 16, 9);
      ctx.fillStyle = "#fff8c4"; ctx.fillRect(-10, -21, 5, 3); ctx.fillRect(5, -21, 5, 3);
      ctx.restore();
      ctx.restore();
    }
  });
})();
