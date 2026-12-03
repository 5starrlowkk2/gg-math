// Lane Racer: weave between lanes of traffic and grab coins.
(function () {
  const W = 420, H = 700, LANES = 3, ROAD_L = 50, ROAD_W = 320, LANE_W = ROAD_W / LANES;
  const CAR_W = 58, CAR_H = 96, PY = H - 150;
  let lane, px, cars, coins, speed, dist, spawnIn, coinIn, stripe, shake, bonus;
  const laneX = (l) => ROAD_L + LANE_W * l + LANE_W / 2;
  const COLORS = ["#ff6b8a", "#ffb84f", "#3ee0a8", "#b27bff", "#f5f5f5", "#ff8f3d"];

  function reset() {
    lane = 1;
    px = laneX(1);
    cars = [];
    coins = [];
    speed = 330;
    dist = 0;
    spawnIn = 0.8;
    coinIn = 1.5;
    stripe = 0;
    shake = 0;
    bonus = 0;
  }

  function move(d) { lane = GG.clamp(lane + d, 0, LANES - 1); }

  function drawCar(ctx, x, y, color, player) {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = color; ctx.shadowBlur = player ? 22 : 10;
    GG.glassRect(ctx, -CAR_W / 2, -CAR_H / 2, CAR_W, CAR_H, 16, color);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(10,14,40,0.75)";
    // Everyone drives up the screen: windshield at the front, rear window behind.
    GG.rrect(ctx, -CAR_W / 2 + 8, -CAR_H / 2 + 18, CAR_W - 16, 22, 6); ctx.fill();
    GG.rrect(ctx, -CAR_W / 2 + 10, 10, CAR_W - 20, 16, 5); ctx.fill();
    ctx.fillStyle = player ? "#fff8c4" : "#ff3b3b";
    const ly = player ? -CAR_H / 2 + 3 : CAR_H / 2 - 7;
    ctx.fillRect(-CAR_W / 2 + 6, ly, 10, 4);
    ctx.fillRect(CAR_W / 2 - 16, ly, 10, 4);
    ctx.restore();
  }

  GG.start({
    W, H,
    help: "Switch lanes to dodge traffic. Coins are worth 25. It gets faster the further you go.",
    keys: "← → / A D · or tap the left / right side",
    scoreLabel: "Score",
    reset,
    onKey(code) {
      if (code === "ArrowLeft" || code === "KeyA") move(-1);
      if (code === "ArrowRight" || code === "KeyD") move(1);
    },
    onPointerDown(x) { move(x < W / 2 ? -1 : 1); },
    update(dt, api) {
      speed = Math.min(900, speed + 9 * dt);
      dist += speed * dt;
      stripe = (stripe + speed * dt) % 80;
      px += (laneX(lane) - px) * Math.min(1, dt * 14);
      shake = Math.max(0, shake - dt);

      spawnIn -= dt;
      if (spawnIn <= 0) {
        // Never block all lanes at once
        const busy = new Set(cars.filter((c) => c.y < 120).map((c) => c.lane));
        const open = [0, 1, 2].filter((l) => !busy.has(l));
        if (open.length > 1) {
          const l = GG.pick(open);
          cars.push({ lane: l, x: laneX(l), y: -CAR_H, v: GG.rand(0.35, 0.6), color: GG.pick(COLORS) });
        }
        spawnIn = GG.rand(0.45, 0.95) * (420 / speed) + 0.25;
      }
      coinIn -= dt;
      if (coinIn <= 0) {
        const l = GG.randi(0, 2);
        coins.push({ x: laneX(l), y: -30, lane: l, t: 0 });
        coinIn = GG.rand(1.2, 2.4);
      }

      for (const c of cars) c.y += speed * (1 - c.v) * dt;
      for (const c of coins) { c.y += speed * dt; c.t += dt; }
      cars = cars.filter((c) => c.y < H + CAR_H);
      coins = coins.filter((c) => c.y < H + 40 && !c.got);

      for (const c of coins) {
        if (Math.abs(c.x - px) < 40 && Math.abs(c.y - PY) < 60) { c.got = true; bonus += 25; api.sfx.point(); }
      }
      api.setScore(Math.floor(dist / 50) + bonus);

      for (const c of cars) {
        if (Math.abs(c.x - px) < CAR_W - 8 && Math.abs(c.y - PY) < CAR_H - 10) {
          shake = 0.4;
          api.sfx.hit();
          api.over({ text: `You drove ${Math.floor(dist / 50)} m.` });
          return;
        }
      }
    },
    draw(ctx) {
      ctx.save();
      if (shake > 0) ctx.translate(GG.rand(-6, 6) * shake, GG.rand(-6, 6) * shake);
      ctx.fillStyle = "rgba(40,180,120,0.18)";
      ctx.fillRect(0, 0, ROAD_L, H); ctx.fillRect(ROAD_L + ROAD_W, 0, W - ROAD_L - ROAD_W, H);
      ctx.fillStyle = "rgba(18,20,44,0.85)";
      ctx.fillRect(ROAD_L, 0, ROAD_W, H);
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fillRect(ROAD_L - 4, 0, 4, H); ctx.fillRect(ROAD_L + ROAD_W, 0, 4, H);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      for (let l = 1; l < LANES; l++) for (let y = -80 + stripe; y < H; y += 80) ctx.fillRect(ROAD_L + LANE_W * l - 2, y, 4, 40);

      for (const c of coins) {
        const s = Math.abs(Math.cos(c.t * 5));
        ctx.shadowColor = "#ffd34f"; ctx.shadowBlur = 14;
        ctx.fillStyle = "#ffd34f";
        ctx.beginPath(); ctx.ellipse(c.x, c.y, 14 * s + 2, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      for (const c of cars) drawCar(ctx, c.x, c.y, c.color, false);
      drawCar(ctx, px, PY, "#4f8dff", true);
      ctx.restore();
    }
  });
})();
