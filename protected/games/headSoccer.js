// Head Soccer Duel: big-head football, 1 player vs computer or 2 players on one keyboard.
(function () {
  const W = 800, H = 450, GROUND = 400, PR = 30, BR = 13, GOAL_TOP = 255, GOAL_W = 58, TIME = 60;
  const GRAV = 1500, BALL_GRAV = 900;
  let A, p1, p2, ball, timeLeft, s1, s2, kickoffT, msg, mode = "cpu", lastTouch;

  function newPlayer(x, color, face) { return { x, y: GROUND - PR, vx: 0, vy: 0, color, face, kick: 0, grounded: true }; }
  function kickoff(toward) {
    p1.x = 230; p1.y = GROUND - PR; p1.vx = p1.vy = 0;
    p2.x = W - 230; p2.y = GROUND - PR; p2.vx = p2.vy = 0;
    ball = { x: W / 2, y: 140, vx: toward * 40, vy: 0, spin: 0 };
    kickoffT = 0.8;
  }

  function control(p, left, right, jump, kick, dt) {
    const sp = 330;
    p.vx = (right ? sp : 0) - (left ? sp : 0);
    if (jump && p.grounded) { p.vy = -640; p.grounded = false; A.sfx.tone(380, 0.05, "triangle", 0.04); }
    if (kick && p.kick <= 0) p.kick = 0.22;
    p.kick -= dt;
  }

  function stepPlayer(p, dt) {
    p.vy += GRAV * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.y >= GROUND - PR) { p.y = GROUND - PR; p.vy = 0; p.grounded = true; }
    p.x = GG.clamp(p.x, GOAL_W + PR - 10, W - GOAL_W - PR + 10);
  }

  function collide(p, dir) {
    const dx = ball.x - p.x, dy = ball.y - p.y, d = Math.hypot(dx, dy), min = PR + BR;
    if (d < min && d > 0) {
      const nx = dx / d, ny = dy / d;
      ball.x = p.x + nx * min;
      ball.y = p.y + ny * min;
      const rel = (ball.vx - p.vx) * nx + (ball.vy - p.vy) * ny;
      if (rel < 0) { ball.vx -= 1.7 * rel * nx; ball.vy -= 1.7 * rel * ny; }
      ball.vx += p.vx * 0.35;
      ball.vy += p.vy * 0.25;
      lastTouch = p;
      A.sfx.tone(260, 0.04, "triangle", 0.05);
    }
    // Kick: a strong boot forward if the ball is near the player's foot
    if (p.kick > 0.12) {
      const fx = p.x + dir * 22, fy = p.y + PR - 4;
      if (Math.hypot(ball.x - fx, ball.y - fy) < BR + 26) {
        ball.vx = dir * 720;
        ball.vy = -420;
        p.kick = 0.1;
        lastTouch = p;
        A.sfx.tone(180, 0.08, "square", 0.05, 120);
      }
    }
  }

  function cpuThink(dt) {
    // Get between the ball and the right-hand goal, then attack it
    const behind = ball.x + 26;
    const goLeft = p2.x > behind + 6, goRight = p2.x < behind - 6 || ball.x > p2.x;
    const near = Math.abs(ball.x - p2.x) < 90;
    const jump = near && ball.y < p2.y - 30 && ball.vy > -100 && Math.random() < 0.08;
    const kick = Math.abs(ball.x - (p2.x - 22)) < 40 && ball.y > p2.y - 10 && Math.random() < 0.35;
    control(p2, goLeft, goRight && !goLeft, jump, kick, dt);
    p2.vx *= 0.7;
  }

  function goal(scorer) {
    if (scorer === 1) { s1++; A.setScore(s1); A.sfx.win(); } else { s2++; A.sfx.bad(); }
    msg = { text: "GOAL!", t: 1.1 };
    kickoff(scorer === 1 ? 1 : -1);
  }

  GG.start({
    W, H,
    help: "Score more goals than your opponent in 60 seconds. Bump the ball with your head or press kick near it for a power shot. Play the computer, or a friend on the same keyboard.",
    keys: "Player 1: A D move · W jump · S kick   ·   Player 2: ← → move · ↑ jump · ↓ kick   ·   Touch: tap left / middle / right",
    scoreLabel: "Goals",
    reset(api) {
      A = api;
      p1 = newPlayer(230, "#3b82f6", "🙂");
      p2 = newPlayer(W - 230, "#ef4444", "😠");
      s1 = s2 = 0;
      timeLeft = TIME;
      msg = null;
      kickoff(GG.pick([-1, 1]));
    },
    modes: [
      { label: "1 Player", pick: () => { mode = "cpu"; } },
      { label: "2 Players", pick: () => { mode = "pvp"; } }
    ],
    onPointerDown(x, y, api) {
      api.touch = x < W / 3 ? "left" : x > (W * 2) / 3 ? "right" : "jump";
    },
    onPointerUp(x, y, api) { api.touch = null; },
    update(dt, api) {
      const k = api.keys;
      timeLeft -= dt;
      api.info(`⏱ ${Math.max(0, Math.ceil(timeLeft))}s · ${mode === "cpu" ? "vs CPU" : "2 Players"}`);
      if (msg) { msg.t -= dt; if (msg.t <= 0) msg = null; }
      if (timeLeft <= 0) {
        api.info("");
        const p1Name = mode === "cpu" ? "You" : "Blue";
        if (s1 > s2) api.over({ win: true, title: `${p1Name} win${mode === "cpu" ? "" : "s"}!`, text: `Final score ${s1}–${s2}.` });
        else if (s2 > s1) api.over({ title: mode === "cpu" ? "Computer wins" : "Red wins!", text: `Final score ${s1}–${s2}.` });
        else api.over({ title: "It's a draw!", text: `Final score ${s1}–${s2}.` });
        return;
      }

      const t = api.touch;
      control(p1, k.has("KeyA") || (mode === "cpu" && k.has("ArrowLeft")) || t === "left", k.has("KeyD") || (mode === "cpu" && k.has("ArrowRight")) || t === "right",
        k.has("KeyW") || (mode === "cpu" && k.has("ArrowUp")) || t === "jump", k.has("KeyS") || k.has("Space") || (mode === "cpu" && k.has("ArrowDown")) || t === "jump", dt);
      if (mode === "pvp") control(p2, k.has("ArrowLeft"), k.has("ArrowRight"), k.has("ArrowUp"), k.has("ArrowDown") || k.has("Enter"), dt);
      else cpuThink(dt);
      stepPlayer(p1, dt);
      stepPlayer(p2, dt);
      // Players can't overlap each other
      const gap = p2.x - p1.x;
      if (Math.abs(gap) < PR * 2 && Math.abs(p1.y - p2.y) < PR * 1.5) {
        const push = (PR * 2 - Math.abs(gap)) / 2 * Math.sign(gap || 1);
        p1.x -= push; p2.x += push;
      }

      if (kickoffT > 0) { kickoffT -= dt; return; }

      // Ball physics, in small steps so fast shots don't pass through things
      const steps = 3;
      for (let i = 0; i < steps; i++) {
        const sdt = dt / steps;
        ball.vy += BALL_GRAV * sdt;
        ball.x += ball.vx * sdt;
        ball.y += ball.vy * sdt;
        ball.spin += ball.vx * sdt * 0.05;
        if (ball.y > GROUND - BR) { ball.y = GROUND - BR; ball.vy = -Math.abs(ball.vy) * 0.62; ball.vx *= 0.985; if (Math.abs(ball.vy) < 40) ball.vy = 0; }
        if (ball.y < BR) { ball.y = BR; ball.vy = Math.abs(ball.vy) * 0.7; }
        // Goals: crossbar on top, open mouth below it
        for (const side of [-1, 1]) {
          const lineX = side < 0 ? GOAL_W : W - GOAL_W;
          const inGoalZone = side < 0 ? ball.x - BR < lineX : ball.x + BR > lineX;
          if (inGoalZone) {
            if (ball.y < GOAL_TOP) {
              // Bounce off the crossbar / post area above the goal
              if (Math.abs(ball.y - GOAL_TOP) < BR + 6 && ball.vy > 0) { ball.y = GOAL_TOP - BR - 6; ball.vy = -Math.abs(ball.vy) * 0.6; }
              else { ball.x = side < 0 ? lineX + BR : lineX - BR; ball.vx = -ball.vx * 0.7; }
            } else if (side < 0 ? ball.x < lineX - BR : ball.x > lineX + BR) {
              goal(side < 0 ? 2 : 1);
              return;
            }
          }
        }
        if (ball.x < BR) { ball.x = BR; ball.vx = Math.abs(ball.vx); }
        if (ball.x > W - BR) { ball.x = W - BR; ball.vx = -Math.abs(ball.vx); }
        collide(p1, 1);
        collide(p2, -1);
      }
      ball.vx = GG.clamp(ball.vx, -900, 900);
      ball.vy = GG.clamp(ball.vy, -900, 900);
      void lastTouch;
    },
    draw(ctx) {
      // Pitch
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(40,60,140,0.35)"); g.addColorStop(1, "rgba(10,14,40,0.2)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, GROUND);
      for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? "#15803d" : "#16a34a"; ctx.fillRect((W / 8) * i, GROUND, W / 8, H - GROUND); }
      ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2, GROUND); ctx.lineTo(W / 2, H); ctx.stroke();

      // Goals
      for (const side of [-1, 1]) {
        const x = side < 0 ? 0 : W - GOAL_W;
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fillRect(x, GOAL_TOP, GOAL_W, GROUND - GOAL_TOP);
        ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
        for (let yy = GOAL_TOP; yy < GROUND; yy += 14) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + GOAL_W, yy); ctx.stroke(); }
        for (let xx = x; xx <= x + GOAL_W; xx += 14) { ctx.beginPath(); ctx.moveTo(xx, GOAL_TOP); ctx.lineTo(xx, GROUND); ctx.stroke(); }
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 6;
        const inner = side < 0 ? x + GOAL_W : x, outer = side < 0 ? x : x + GOAL_W;
        ctx.beginPath(); ctx.moveTo(outer, GOAL_TOP); ctx.lineTo(inner, GOAL_TOP); ctx.lineTo(inner, GROUND); ctx.stroke();
      }

      const drawPlayer = (p, dir) => {
        ctx.save();
        ctx.translate(p.x, p.y);
        // Boot
        const kick = p.kick > 0.1 ? 1 : 0;
        ctx.fillStyle = "#111827";
        ctx.save(); ctx.translate(dir * 10, PR - 6); ctx.rotate(-dir * kick * 0.9);
        GG.rrect(ctx, dir > 0 ? 0 : -24, -6, 24, 12, 6); ctx.fill(); ctx.restore();
        // Head
        ctx.shadowColor = p.color; ctx.shadowBlur = 16;
        const hg = ctx.createRadialGradient(-8, -10, 4, 0, 0, PR);
        hg.addColorStop(0, "#fde2c4"); hg.addColorStop(1, "#e8b48a");
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(0, 0, PR, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(0, -4, PR, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
        ctx.fillStyle = "#111827";
        ctx.beginPath(); ctx.arc(dir * 10, -2, 4, 0, Math.PI * 2); ctx.arc(dir * 22, -2, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(dir * 14, 12, 7, 0.2, Math.PI - 0.2); ctx.stroke();
        ctx.restore();
      };
      drawPlayer(p1, 1);
      drawPlayer(p2, -1);

      // Ball
      ctx.save();
      ctx.translate(ball.x, ball.y); ctx.rotate(ball.spin);
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, BR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#111827";
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * 7, Math.sin(a) * 7, 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();

      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.font = "800 46px system-ui";
      ctx.fillText(`${s1}  –  ${s2}`, W / 2, 80);
      ctx.font = "700 18px system-ui";
      ctx.fillText(`${Math.max(0, Math.ceil(timeLeft))}`, W / 2, 106);
      if (msg) { ctx.globalAlpha = Math.min(1, msg.t * 2); ctx.font = "900 64px system-ui"; ctx.fillStyle = "#ffd34f"; ctx.fillText(msg.text, W / 2, 210); ctx.globalAlpha = 1; }
    }
  });
})();
