// Table Tennis Tour: beat five opponents in a row at ping pong.
// The table is drawn in perspective; the ball has a side position (x, -1..1),
// a depth along the table (d, 0 = your end, 1 = far end) and a height (h).
(function () {
  const W = 480, H = 720, NEAR_Y = 630, FAR_Y = 270, NEAR_HALF = 205, FAR_HALF = 112, NET_H = 0.11, G = 3.4, TO_WIN = 5;
  const RIVALS = [
    { name: "Rookie Rex", speed: 0.9, reach: 0.34, err: 0.35, pace: 0.95, color: "#4ade80" },
    { name: "Spin Sami", speed: 1.15, reach: 0.38, err: 0.28, pace: 1.05, color: "#38bdf8" },
    { name: "Coach Kim", speed: 1.4, reach: 0.42, err: 0.22, pace: 1.15, color: "#c084fc" },
    { name: "Turbo Tia", speed: 1.7, reach: 0.46, err: 0.17, pace: 1.25, color: "#fb923c" },
    { name: "Champ Zed", speed: 2.1, reach: 0.5, err: 0.12, pace: 1.35, color: "#f43f5e" }
  ];
  let A, ball, you, cpu, round, ys, cs, server, waitT, msg, lastHitter, bouncedSide, totalPoints, trail;

  const lerp = (a, b, t) => a + (b - a) * t;
  const halfAt = (d) => lerp(NEAR_HALF, FAR_HALF, d);
  const scaleAt = (d) => lerp(1, 0.55, d);
  const proj = (x, d, h) => ({ x: W / 2 + x * halfAt(d), y: lerp(NEAR_Y, FAR_Y, d) - h * 260 * scaleAt(d), s: scaleAt(d) });

  function serve() {
    const youServe = server === "you";
    ball = { x: youServe ? you.x : cpu.x, d: youServe ? 0.02 : 0.98, h: 0.25, vx: 0, vd: 0, vh: 0, live: false };
    lastHitter = null;
    bouncedSide = null;
    trail = [];
    waitT = youServe ? 0 : 0.9;
  }

  function startMatch() {
    you = { x: 0, px: 0, vx: 0 };
    cpu = { x: 0 };
    ys = 0;
    cs = 0;
    server = "you";
    msg = { text: `Match ${round + 1}: vs ${RIVALS[round].name}`, t: 1.6 };
    serve();
  }

  function hit(who, power) {
    const r = RIVALS[round];
    const speed = (who === "you" ? 1.05 : r.pace) * power * (1 + Math.min(0.35, (ball.rally || 0) * 0.03));
    let targetX;
    if (who === "you") {
      // Where you hit the ball on the paddle, plus how fast the paddle is moving, sets the angle
      targetX = GG.clamp((ball.x - you.x) * 2.4 + you.vx * 0.12, -0.95, 0.95);
    } else {
      targetX = GG.clamp(GG.rand(-0.85, 0.85) + GG.rand(-r.err, r.err), -1.15, 1.15);
    }
    const dir = who === "you" ? 1 : -1;
    const landD = who === "you" ? GG.rand(0.66, 0.84) : GG.rand(0.14, 0.32);
    let sp = speed;
    const t = Math.abs(landD - ball.d) / sp;
    // Pick the upward speed so the ball lands at landD...
    let vh = (G * t * t / 2 - ball.h) / t;
    // ...but make sure it clears the net with room to spare
    const tn = Math.abs(0.5 - ball.d) / sp;
    const hNet = ball.h + vh * tn - (G * tn * tn) / 2;
    const clear = NET_H + 0.07;
    if (hNet < clear) vh += (clear - hNet) / tn;
    // If clearing the net would send it long, slow the shot so it still lands on the table
    const tLand = (vh + Math.sqrt(vh * vh + 2 * G * Math.max(0, ball.h))) / G;
    const maxDepth = who === "you" ? 0.92 : 0.08;
    if (Math.abs(ball.d + dir * sp * tLand - 0.5) > Math.abs(maxDepth - 0.5)) sp = Math.abs(maxDepth - ball.d) / tLand;
    ball.vd = dir * sp;
    ball.vx = (targetX - ball.x) / (tLand * 1.6);
    // Rivals sometimes slice it wide (easier rivals more often)
    if (who === "cpu" && Math.random() < r.err * 0.5) ball.vx = (GG.pick([-1, 1]) * 1.6 - ball.x) / tLand;
    ball.vh = vh;
    ball.live = true;
    ball.rally = (ball.rally || 0) + 1;
    lastHitter = who;
    bouncedSide = null;
    A.sfx.tone(who === "you" ? 700 : 560, 0.05, "square", 0.05);
  }

  function point(winner, why) {
    if (winner === "you") { ys++; totalPoints++; A.setScore(totalPoints); A.sfx.point(); }
    else { cs++; A.sfx.bad(); }
    msg = { text: `${winner === "you" ? "Your point" : `${RIVALS[round].name}'s point`}${why ? ` · ${why}` : ""}`, t: 1.1 };
    server = (ys + cs) % 4 < 2 ? "you" : "cpu";
    if (ys >= TO_WIN || cs >= TO_WIN) {
      ball.live = false;
      if (ys >= TO_WIN) {
        if (round === RIVALS.length - 1) { A.info(""); A.over({ win: true, title: "Tour champion! 🏆", text: `You beat all ${RIVALS.length} players.` }); return; }
        A.sfx.win();
        round++;
        A.later(() => startMatch(), 1300);
        msg = { text: `You beat ${RIVALS[round - 1].name}! ${ys}–${cs}`, t: 1.3 };
        ball.live = false;
        waitT = 99;
        return;
      }
      A.info("");
      A.over({ title: "Knocked out", text: `${RIVALS[round].name} won ${cs}–${ys}. You reached match ${round + 1} of ${RIVALS.length}.` });
      return;
    }
    serve();
  }

  function youServe() {
    if (ball.live || server !== "you" || waitT > 0) return;
    hit("you", 0.95);
  }

  // Test hook: only exists when the page address contains "debug".
  if (location.search.includes("debug")) window.__tt = () => ({ ball, you, cpu, ys, cs, round, server });

  GG.start({
    W, H,
    help: "Win 5 points against each opponent to move up the tour. Beat all five to become champion. Move your paddle under the ball; where it hits the paddle sets the angle.",
    keys: "Mouse / finger to move · click, tap or Space to serve · or ← →",
    scoreLabel: "Points",
    reset(api) { A = api; round = 0; totalPoints = 0; startMatch(); },
    onPointerMove(x) { you.px = GG.clamp((x - W / 2) / NEAR_HALF, -1.2, 1.2); },
    onPointerDown(x) { you.px = GG.clamp((x - W / 2) / NEAR_HALF, -1.2, 1.2); youServe(); },
    onKey(code) { if (code === "Space" || code === "ArrowUp") youServe(); },
    update(dt, api) {
      const r = RIVALS[round];
      api.info(`vs ${r.name} · ${ys}–${cs}`);
      if (msg) { msg.t -= dt; if (msg.t <= 0) msg = null; }
      const k = api.keys;
      const kx = (k.has("ArrowRight") || k.has("KeyD") ? 1 : 0) - (k.has("ArrowLeft") || k.has("KeyA") ? 1 : 0);
      if (kx) you.px = GG.clamp(you.px + kx * 2.4 * dt, -1.2, 1.2);
      const oldX = you.x;
      you.x += (you.px - you.x) * Math.min(1, dt * 18);
      you.vx = (you.x - oldX) / Math.max(dt, 0.001);

      // Computer moves toward the ball (or the middle when it's not coming)
      const target = ball.vd > 0 || !ball.live ? ball.x : 0;
      cpu.x += GG.clamp(target - cpu.x, -r.speed * dt, r.speed * dt);

      if (!ball.live) {
        if (waitT > 0) {
          waitT -= dt;
          if (waitT <= 0 && server === "cpu" && waitT > -1) { ball.x = cpu.x; hit("cpu", 0.9); }
        }
        if (server === "you") { ball.x = you.x; }
        return;
      }

      const prevD = ball.d;
      ball.vh -= G * dt;
      ball.x += ball.vx * dt;
      ball.d += ball.vd * dt;
      ball.h += ball.vh * dt;
      trail.push({ x: ball.x, d: ball.d, h: ball.h });
      if (trail.length > 8) trail.shift();

      // Net
      if ((prevD - 0.5) * (ball.d - 0.5) <= 0 && ball.h < NET_H && Math.abs(ball.x) < 1.1) {
        ball.live = false;
        api.sfx.blip();
        point(lastHitter === "you" ? "cpu" : "you", "into the net");
        return;
      }

      // Bounce on the table, or miss it
      if (ball.h <= 0 && ball.vh < 0) {
        const onTable = Math.abs(ball.x) <= 1 && ball.d >= 0 && ball.d <= 1;
        const side = ball.d < 0.5 ? "you" : "cpu";
        const other = lastHitter === "you" ? "cpu" : "you";
        if (!onTable) { ball.live = false; point(other, "out"); return; }
        if (side === lastHitter) { ball.live = false; point(other, ""); return; }
        // Second bounce on the receiver's side: they failed to return it
        if (bouncedSide === side) { ball.live = false; point(lastHitter, ""); return; }
        bouncedSide = side;
        ball.h = 0;
        ball.vh = Math.abs(ball.vh) * 0.82;
        api.sfx.tone(320, 0.03, "triangle", 0.05);
      }

      // Your paddle
      if (ball.vd < 0 && ball.d <= 0.04 && bouncedSide === "you") {
        if (Math.abs(ball.x - you.x) < 0.36 && ball.h < 0.9) { hit("you", 1); return; }
      }
      // Their paddle
      if (ball.vd > 0 && ball.d >= 0.96 && bouncedSide === "cpu") {
        if (Math.abs(ball.x - cpu.x) < r.reach && ball.h < 0.9) { hit("cpu", 1); return; }
      }
      // Ball got past someone
      if (ball.d < -0.25) { ball.live = false; point("cpu", ""); return; }
      if (ball.d > 1.25) { ball.live = false; point("you", ""); }
    },
    draw(ctx) {
      // Floor glow
      ctx.fillStyle = "rgba(20,24,60,0.55)";
      ctx.fillRect(0, 0, W, H);
      // Table
      const c = [proj(-1, 0, 0), proj(1, 0, 0), proj(1, 1, 0), proj(-1, 1, 0)];
      ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
      const g = ctx.createLinearGradient(0, FAR_Y, 0, NEAR_Y);
      g.addColorStop(0, "#1d4ed8"); g.addColorStop(1, "#2563eb");
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3; ctx.stroke();
      const m1 = proj(0, 0, 0), m2 = proj(0, 1, 0);
      ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.stroke();
      // Table legs shadow
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(c[0].x + 10, NEAR_Y, c[1].x - c[0].x - 20, 14);

      const drawBall = () => {
        if (!ball) return;
        const sh = proj(ball.x, ball.d, 0);
        if (Math.abs(ball.x) <= 1 && ball.d >= 0 && ball.d <= 1) {
          ctx.fillStyle = "rgba(0,0,0,0.35)";
          ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 9 * sh.s, 4 * sh.s, 0, 0, Math.PI * 2); ctx.fill();
        }
        trail.forEach((t, i) => { const p = proj(t.x, t.d, t.h); ctx.globalAlpha = (i / trail.length) * 0.35; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(p.x, p.y, 7 * p.s, 0, Math.PI * 2); ctx.fill(); });
        ctx.globalAlpha = 1;
        const p = proj(ball.x, ball.d, ball.h);
        ctx.shadowColor = "#fff"; ctx.shadowBlur = 10;
        ctx.fillStyle = "#fff8e7";
        ctx.beginPath(); ctx.arc(p.x, p.y, 9 * p.s, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      };

      const paddle = (x, d, color, label) => {
        const p = proj(x, d, 0.32);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = "#7c4a1e"; ctx.fillRect(-4 * p.s, 18 * p.s, 8 * p.s, 26 * p.s);
        ctx.shadowColor = color; ctx.shadowBlur = 16;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.ellipse(0, 0, 34 * p.s, 30 * p.s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2; ctx.stroke();
        if (label) { ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = `700 ${Math.round(14 * p.s)}px system-ui`; ctx.textAlign = "center"; ctx.fillText(label, 0, -38 * p.s); }
        ctx.restore();
      };

      // Far side first, then net, then near side, so depth looks right
      paddle(cpu.x, 1.04, RIVALS[round].color, RIVALS[round].name);
      if (ball && ball.d >= 0.5) drawBall();
      const n1 = proj(-1.08, 0.5, 0), n2 = proj(1.08, 0.5, 0), n3 = proj(1.08, 0.5, NET_H), n4 = proj(-1.08, 0.5, NET_H);
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath(); ctx.moveTo(n1.x, n1.y); ctx.lineTo(n2.x, n2.y); ctx.lineTo(n3.x, n3.y); ctx.lineTo(n4.x, n4.y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(n4.x, n4.y); ctx.lineTo(n3.x, n3.y); ctx.stroke();
      if (ball && ball.d < 0.5) drawBall();
      paddle(you.x, -0.04, "#ef4444", "");

      // Scoreboard
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.font = "800 44px system-ui";
      ctx.fillText(`${ys}  –  ${cs}`, W / 2, 105);
      ctx.font = "600 14px system-ui";
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.fillText(`Match ${round + 1} of ${RIVALS.length} · first to ${TO_WIN}`, W / 2, 130);
      if (!ball.live && server === "you" && waitT <= 0) { ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.font = "600 15px system-ui"; ctx.fillText("Tap or press Space to serve", W / 2, NEAR_Y + 62); }
      if (msg) { ctx.globalAlpha = Math.min(1, msg.t * 2); ctx.fillStyle = "#fff"; ctx.font = "800 20px system-ui"; ctx.fillText(msg.text, W / 2, 455); ctx.globalAlpha = 1; }
    }
  });
})();
