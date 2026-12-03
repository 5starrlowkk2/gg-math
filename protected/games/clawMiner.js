// Claw Miner: swing the claw, grab gold and gems, and hit the target before time runs out.
(function () {
  const W = 720, H = 540, PX = W / 2, PY = 92, TIME = 50;
  let A, claw, items, level, target, timeLeft, pops;

  const KINDS = {
    goldS: { r: 14, value: 50, weight: 1.0, color: "#facc15" },
    goldM: { r: 24, value: 120, weight: 1.8, color: "#fbbf24" },
    goldL: { r: 38, value: 300, weight: 3.4, color: "#f59e0b" },
    rockS: { r: 18, value: 15, weight: 2.2, color: "#78716c" },
    rockL: { r: 32, value: 25, weight: 4.0, color: "#57534e" },
    gem: { r: 11, value: 400, weight: 0.8, color: "#22d3ee" },
    bag: { r: 16, value: 0, weight: 1.0, color: "#a16207" }
  };

  function fill() {
    items = [];
    const counts = { goldS: 5, goldM: 3, goldL: 1 + (level > 2 ? 1 : 0), rockS: 3 + level, rockL: 2 + Math.floor(level / 2), gem: 1 + Math.floor(level / 2), bag: 2 };
    for (const [kind, n] of Object.entries(counts)) {
      for (let i = 0; i < n; i++) {
        const k = KINDS[kind];
        for (let tries = 0; tries < 60; tries++) {
          const x = GG.rand(40 + k.r, W - 40 - k.r), y = GG.rand(190 + k.r, H - 20 - k.r);
          if (items.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + k.r + 8)) { items.push({ kind, x, y, r: k.r, seed: Math.random() }); break; }
        }
      }
    }
  }

  function newLevel() {
    target = 400 + level * 350 + (level - 1) * 150;
    timeLeft = TIME;
    claw = { angle: 0, swing: 1, len: 40, state: "swing", grab: null };
    fill();
  }

  function fire() {
    if (claw.state === "swing") { claw.state = "out"; A.sfx.tone(300, 0.08, "triangle", 0.05, 120); }
  }

  GG.start({
    W, H,
    help: "The claw swings back and forth. Tap to drop it. Gold and gems are worth points; rocks are heavy and nearly worthless. Reach the target score before time runs out to go to the next level.",
    keys: "Click, tap, Space or ↓ to drop the claw",
    reset(api) { A = api; level = 1; pops = []; newLevel(); },
    onKey(code) { if (code === "Space" || code === "ArrowDown") fire(); },
    onPointerDown() { fire(); },
    update(dt, api) {
      timeLeft -= dt;
      api.info(`Level ${level} · Target ${target} · ⏱ ${Math.max(0, Math.ceil(timeLeft))}s`);
      for (const p of pops) { p.t -= dt; p.y -= 40 * dt; }
      pops = pops.filter((p) => p.t > 0);

      if (claw.state === "swing") {
        claw.angle += claw.swing * 1.6 * dt;
        if (claw.angle > 1.2) claw.swing = -1;
        if (claw.angle < -1.2) claw.swing = 1;
      } else if (claw.state === "out") {
        claw.len += 420 * dt;
        const tx = PX + Math.sin(claw.angle) * claw.len, ty = PY + Math.cos(claw.angle) * claw.len;
        for (const it of items) {
          if (Math.hypot(it.x - tx, it.y - ty) < it.r + 8) { claw.grab = it; claw.state = "in"; api.sfx.blip(); break; }
        }
        if (tx < 0 || tx > W || ty > H) claw.state = "in";
      } else if (claw.state === "in") {
        const weight = claw.grab ? KINDS[claw.grab.kind].weight : 0.4;
        claw.len -= (480 / weight) * dt;
        if (claw.grab) { claw.grab.x = PX + Math.sin(claw.angle) * (claw.len + claw.grab.r); claw.grab.y = PY + Math.cos(claw.angle) * (claw.len + claw.grab.r); }
        if (claw.len <= 40) {
          claw.len = 40;
          if (claw.grab) {
            let value = KINDS[claw.grab.kind].value;
            if (claw.grab.kind === "bag") value = GG.pick([20, 80, 150, 250, 600]);
            api.add(value);
            pops.push({ x: PX, y: PY - 20, t: 1, text: `+${value}`, color: KINDS[claw.grab.kind].color });
            value >= 200 ? api.sfx.win() : api.sfx.point();
            items = items.filter((o) => o !== claw.grab);
            claw.grab = null;
          }
          claw.state = "swing";
        }
      }

      if (timeLeft <= 0) {
        if (api.score >= target) {
          level++;
          pops.push({ x: W / 2, y: 300, t: 1.6, text: `Level ${level}!`, color: "#fff" });
          api.sfx.win();
          newLevel();
        } else {
          api.info("");
          api.over({ title: "Time's up!", text: `You needed ${target} to pass level ${level}.` });
        }
      }
    },
    draw(ctx) {
      // Sky and ground
      ctx.fillStyle = "rgba(120,170,255,0.15)"; ctx.fillRect(0, 0, W, 150);
      const g = ctx.createLinearGradient(0, 150, 0, H);
      g.addColorStop(0, "#6b3f1d"); g.addColorStop(1, "#2a160a");
      ctx.fillStyle = g; ctx.fillRect(0, 150, W, H - 150);
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % W, 170 + ((i * 53) % (H - 180)), 6, 3);

      // Miner's winch
      GG.glassRect(ctx, PX - 34, PY - 40, 68, 36, 10, "#3b82f6");
      ctx.fillStyle = "#fde2c4"; ctx.beginPath(); ctx.arc(PX, PY - 56, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(PX, PY - 62, 14, Math.PI, 0); ctx.fill();

      for (const it of items) {
        const k = KINDS[it.kind];
        ctx.save(); ctx.translate(it.x, it.y);
        if (it.kind === "gem") {
          ctx.rotate(Math.PI / 4); ctx.shadowColor = k.color; ctx.shadowBlur = 16;
          ctx.fillStyle = k.color; ctx.fillRect(-k.r, -k.r, k.r * 2, k.r * 2);
        } else if (it.kind === "bag") {
          ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(0, 3, k.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fde68a"; ctx.font = "800 15px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", 0, 4);
        } else {
          const gr = ctx.createRadialGradient(-k.r * 0.3, -k.r * 0.3, 2, 0, 0, k.r);
          gr.addColorStop(0, it.kind.startsWith("gold") ? "#fff7c2" : "#a8a29e"); gr.addColorStop(1, k.color);
          ctx.fillStyle = gr;
          ctx.beginPath();
          for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, rr = k.r * (0.85 + 0.15 * Math.sin(it.seed * 10 + i * 2)); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }

      // Rope and claw
      const tx = PX + Math.sin(claw.angle) * claw.len, ty = PY + Math.cos(claw.angle) * claw.len;
      ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(PX, PY); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.save(); ctx.translate(tx, ty); ctx.rotate(-claw.angle);
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 4; ctx.lineCap = "round";
      const open = claw.grab ? 0.3 : 0.7;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-12 * Math.sin(open + 0.4), 14); ctx.lineTo(-4, 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12 * Math.sin(open + 0.4), 14); ctx.lineTo(4, 22); ctx.stroke();
      ctx.restore();

      ctx.textAlign = "center";
      for (const p of pops) { ctx.globalAlpha = Math.min(1, p.t * 2); ctx.fillStyle = p.color; ctx.font = "800 26px system-ui"; ctx.fillText(p.text, p.x, p.y); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = A && A.score >= target ? "#4ade80" : "rgba(255,255,255,0.9)";
      ctx.font = "700 18px system-ui"; ctx.textAlign = "left";
      ctx.fillText(`Target: ${target}`, 16, 140);
    }
  });
})();
