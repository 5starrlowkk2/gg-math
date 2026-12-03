// Hill Rider: drive over endless hills. Balance in the air, collect fuel, don't flip!
(function () {
  const W = 800, H = 450, WB = 30, CAR_H = 20, GRAV = 1300;
  let A, car, camX, fuel, cans, coins, coinPts, dust, maxX;

  // Hills get bigger the further you go
  function groundY(x) {
    const k = Math.min(1, x / 6000);
    return 330 - (Math.sin(x / 180) * 30 + Math.sin(x / 67 + 1.3) * 10 * k + Math.sin(x / 420 + 0.7) * (40 + 60 * k) + Math.sin(x / 900) * 30 * k);
  }
  const slopeAt = (x) => Math.atan2(groundY(x + WB) - groundY(x - WB), WB * 2);

  function reset(api) {
    A = api;
    car = { x: 120, y: groundY(120) - CAR_H, vx: 0, vy: 0, s: 0, ang: slopeAt(120), va: 0, grounded: true, prevGy: 0, wheel: 0 };
    camX = 0;
    fuel = 100;
    cans = [];
    coins = [];
    coinPts = 0;
    dust = [];
    maxX = 120;
    for (let x = 700; x < 20000; x += GG.rand(650, 950)) cans.push({ x, got: false });
    for (let x = 300; x < 20000; x += GG.rand(120, 260)) coins.push({ x, got: false });
  }

  function crash(api, why) {
    api.sfx.hit();
    api.over({ text: why });
  }

  GG.start({
    W, H,
    help: "Hold gas to drive and brake to slow down. In the air, gas tips the car back and brake tips it forward, so land on your wheels! Pick up fuel cans before you run dry.",
    keys: "→ / D gas · ← / A brake · Touch: right side gas, left side brake",
    scoreLabel: "Distance",
    formatScore: (n) => `${n} m`,
    reset,
    update(dt, api) {
      const k = api.keys, p = api.pointer;
      const gas = (k.has("ArrowRight") || k.has("KeyD") || (p.down && p.x > W / 2)) && fuel > 0;
      const brake = k.has("ArrowLeft") || k.has("KeyA") || (p.down && p.x <= W / 2);
      if (gas) fuel = Math.max(0, fuel - 5.5 * dt);

      if (car.grounded) {
        const target = slopeAt(car.x);
        car.ang += (target - car.ang) * Math.min(1, dt * 12);
        let a = (gas ? 520 : 0) - (brake ? (car.s > 0 ? 700 : 300) : 0) - Math.sin(target) * GRAV * 0.55;
        car.s += a * dt;
        car.s *= Math.pow(0.6, dt);
        car.s = GG.clamp(car.s, -220, 760);
        const oldY = car.y;
        car.x += car.s * Math.cos(target) * dt;
        const gy = groundY(car.x) - CAR_H;
        const vyGround = (gy - oldY) / dt;
        // If the hill drops away faster than gravity can pull the car down, it takes off
        if ((vyGround - car.prevGy) / dt > GRAV * 1.15 && car.s > 220) {
          car.grounded = false;
          car.vx = car.s * Math.cos(target);
          car.vy = car.prevGy;
          car.va = 0;
        } else {
          car.y = gy;
          car.prevGy = vyGround;
        }
        if (Math.abs(car.s) > 150 && Math.random() < 0.5) dust.push({ x: car.x - WB, y: car.y + CAR_H, vx: -car.s * 0.2, vy: -GG.rand(20, 60), life: 0.5 });
      } else {
        car.vy += GRAV * dt;
        car.x += car.vx * dt;
        car.y += car.vy * dt;
        // Air control: gas tips back, brake tips forward
        car.va += ((brake ? 1 : 0) - (gas ? 1 : 0)) * 7 * dt;
        car.va *= Math.pow(0.5, dt);
        car.ang += car.va * dt;
        const gy = groundY(car.x) - CAR_H;
        if (car.y >= gy) {
          const target = slopeAt(car.x);
          const diff = Math.atan2(Math.sin(car.ang - target), Math.cos(car.ang - target));
          if (Math.abs(diff) > 0.85) { crash(api, "You landed on your roof!"); return; }
          car.grounded = true;
          car.y = gy;
          car.s = car.vx * Math.cos(target) + car.vy * Math.sin(target);
          car.prevGy = 0;
          api.sfx.tone(160, 0.08, "triangle", 0.06);
        }
      }
      if (Math.abs(Math.atan2(Math.sin(car.ang), Math.cos(car.ang))) > 1.9) { crash(api, "You flipped over!"); return; }

      car.wheel += car.s * dt / 12;
      maxX = Math.max(maxX, car.x);
      camX += (car.x - 220 - camX) * Math.min(1, dt * 5);
      for (const c of cans) if (!c.got && Math.abs(c.x - car.x) < 30 && Math.abs(groundY(c.x) - 26 - car.y) < 50) { c.got = true; fuel = 100; api.sfx.win(); }
      for (const c of coins) if (!c.got && Math.abs(c.x - car.x) < 24 && Math.abs(groundY(c.x) - 40 - car.y) < 50) { c.got = true; coinPts += 5; api.sfx.point(); }
      for (const d of dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }
      dust = dust.filter((d) => d.life > 0);

      api.setScore(Math.floor((maxX - 120) / 20) + coinPts);
      api.info(`⛽ ${Math.ceil(fuel)}%`);
      if (fuel <= 0 && car.grounded && Math.abs(car.s) < 8) { api.sfx.over(); api.over({ text: "Out of fuel!" }); }
    },
    draw(ctx) {
      // Parallax hills
      ctx.fillStyle = "rgba(90,110,220,0.25)";
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 230 - Math.sin((x + camX * 0.3) / 160) * 40);
      ctx.lineTo(W, H); ctx.fill();

      ctx.save();
      ctx.translate(-camX, 0);
      // Ground
      ctx.beginPath(); ctx.moveTo(camX - 10, H);
      for (let x = camX - 10; x <= camX + W + 10; x += 8) ctx.lineTo(x, groundY(x));
      ctx.lineTo(camX + W + 10, H); ctx.closePath();
      const g = ctx.createLinearGradient(0, 200, 0, H);
      g.addColorStop(0, "#22c55e"); g.addColorStop(0.15, "#15803d"); g.addColorStop(1, "#3f2a14");
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 3;
      ctx.beginPath(); for (let x = camX - 10; x <= camX + W + 10; x += 8) (x === camX - 10 ? ctx.moveTo(x, groundY(x)) : ctx.lineTo(x, groundY(x))); ctx.stroke();

      // Distance markers
      ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.font = "600 12px system-ui"; ctx.textAlign = "center";
      for (let m = Math.ceil(camX / 2000) * 2000; m < camX + W; m += 2000) { ctx.fillRect(m, groundY(m) - 40, 2, 40); ctx.fillText(`${m / 20} m`, m, groundY(m) - 46); }

      for (const c of coins) if (!c.got && c.x > camX - 20 && c.x < camX + W + 20) { ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(c.x, groundY(c.x) - 40, 8, 0, Math.PI * 2); ctx.fill(); }
      for (const c of cans) if (!c.got && c.x > camX - 30 && c.x < camX + W + 30) {
        const y = groundY(c.x) - 26;
        GG.glassRect(ctx, c.x - 11, y - 14, 22, 28, 5, "#ef4444");
        ctx.fillStyle = "#fff"; ctx.font = "800 11px system-ui"; ctx.fillText("F", c.x, y + 4);
      }
      for (const d of dust) { ctx.globalAlpha = d.life * 1.5; ctx.fillStyle = "#a8a29e"; ctx.beginPath(); ctx.arc(d.x, d.y, 4, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;

      // Car
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.ang);
      ctx.shadowColor = "#38bdf8"; ctx.shadowBlur = 14;
      GG.glassRect(ctx, -WB - 8, -14, WB * 2 + 16, 18, 7, "#38bdf8");
      GG.glassRect(ctx, -12, -30, 28, 18, 7, "rgba(200,230,255,0.6)");
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fde2c4"; ctx.beginPath(); ctx.arc(2, -22, 6, 0, Math.PI * 2); ctx.fill();
      for (const wx of [-WB, WB]) {
        ctx.save(); ctx.translate(wx, 8); ctx.rotate(car.wheel);
        ctx.fillStyle = "#111827"; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#9ca3af"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.moveTo(0, -8); ctx.lineTo(0, 8); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      ctx.restore();

      // Fuel gauge
      ctx.fillStyle = "rgba(255,255,255,0.15)"; GG.rrect(ctx, 20, 70, 160, 12, 6); ctx.fill();
      ctx.fillStyle = fuel > 25 ? "#4ade80" : "#ef4444"; GG.rrect(ctx, 20, 70, 1.6 * fuel, 12, 6); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "700 12px system-ui"; ctx.textAlign = "left"; ctx.fillText("FUEL", 20, 64);
    }
  });
})();
