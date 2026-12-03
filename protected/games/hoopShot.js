// Hoop Shot: drag back and release to shoot. Score as many baskets as you can in 45 seconds.
(function () {
  const W = 480, H = 720, BR = 18, G = 1500, TIME = 45;
  const START = { x: W / 2, y: H - 110 };
  const POWER = 10; // launch speed per pixel of drag
  let ball, hoop, drag, timeLeft, made, streak, msg, rimHit, scoredThis;

  function newBall() {
    ball = { x: START.x + GG.rand(-120, 120), y: START.y, vx: 0, vy: 0, flying: false, t: 0, prevY: START.y };
    rimHit = false;
    scoredThis = false;
  }

  function reset() {
    hoop = { x: W / 2, y: 230, w: 92, dir: 1, speed: 0 };
    timeLeft = TIME;
    made = 0;
    streak = 0;
    msg = null;
    drag = null;
    newBall();
  }

  const rims = () => [{ x: hoop.x - hoop.w / 2, y: hoop.y }, { x: hoop.x + hoop.w / 2, y: hoop.y }];

  GG.start({
    W, H,
    help: "Drag back from the ball and let go to shoot, like a slingshot. A swish (no rim) is worth 3 points. You have 45 seconds.",
    keys: "Drag and release with mouse or finger",
    reset,
    onPointerDown(x, y) {
      if (!ball.flying && Math.hypot(x - ball.x, y - ball.y) < 90) drag = { x, y };
    },
    onPointerUp(x, y, api) {
      if (!drag || ball.flying) { drag = null; return; }
      const dx = drag.x - x, dy = drag.y - y;
      drag = null;
      if (Math.hypot(dx, dy) < 15) return;
      ball.vx = GG.clamp(dx * POWER, -900, 900);
      ball.vy = GG.clamp(dy * POWER, -1500, 200);
      ball.flying = true;
      api.sfx.tone(300, 0.08, "triangle", 0.06, 200);
    },
    update(dt, api) {
      timeLeft -= dt;
      api.info(`⏱ ${Math.max(0, Math.ceil(timeLeft))}s`);
      if (timeLeft <= 0) { api.info(""); api.over({ title: "Time's up!", text: `You made ${made} basket${made === 1 ? "" : "s"}.` }); return; }

      // Hoop starts moving after a few baskets
      hoop.speed = made >= 3 ? Math.min(60 + made * 12, 220) : 0;
      hoop.x += hoop.dir * hoop.speed * dt;
      if (hoop.x > W - 80) hoop.dir = -1;
      if (hoop.x < 80) hoop.dir = 1;
      if (msg) { msg.t -= dt; if (msg.t <= 0) msg = null; }

      if (!ball.flying) return;
      ball.t += dt;
      ball.prevY = ball.y;
      ball.vy += G * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.x < BR) { ball.x = BR; ball.vx = Math.abs(ball.vx) * 0.6; }
      if (ball.x > W - BR) { ball.x = W - BR; ball.vx = -Math.abs(ball.vx) * 0.6; }

      // Rim collisions (rims are small circles)
      for (const r of rims()) {
        const dx = ball.x - r.x, dy = ball.y - r.y, d = Math.hypot(dx, dy);
        if (d < BR + 5 && d > 0) {
          const nx = dx / d, ny = dy / d;
          const vn = ball.vx * nx + ball.vy * ny;
          if (vn < 0) { ball.vx -= 1.6 * vn * nx; ball.vy -= 1.6 * vn * ny; }
          ball.x = r.x + nx * (BR + 5);
          ball.y = r.y + ny * (BR + 5);
          if (!rimHit) api.sfx.blip();
          rimHit = true;
        }
      }
      // Backboard
      const bbx1 = hoop.x - 60, bbx2 = hoop.x + 60, bby = hoop.y - 70;
      if (ball.vy < 0 && ball.y - BR < bby + 8 && ball.y - BR > bby - 20 && ball.x > bbx1 && ball.x < bbx2) { ball.vy = Math.abs(ball.vy) * 0.5; api.sfx.blip(); }

      // Scored: passes down through the hoop between the rims
      if (!scoredThis && ball.vy > 0 && ball.prevY <= hoop.y && ball.y > hoop.y && Math.abs(ball.x - hoop.x) < hoop.w / 2 - 4) {
        scoredThis = true;
        made++;
        streak++;
        const pts = rimHit ? 2 : 3;
        api.add(pts + (streak >= 3 ? 1 : 0));
        msg = { text: rimHit ? `+${pts}` : `Swish! +${pts}`, t: 1 };
        if (streak >= 3) msg.text += " 🔥";
        rimHit ? api.sfx.point() : api.sfx.win();
      }

      if (ball.y > H + 60 || ball.t > 4) {
        if (!scoredThis) streak = 0;
        newBall();
      }
    },
    draw(ctx, api) {
      // Backboard
      ctx.save();
      GG.glassRect(ctx, hoop.x - 60, hoop.y - 90, 120, 78, 8, "rgba(255,255,255,0.18)");
      ctx.strokeStyle = "rgba(255,120,80,0.9)"; ctx.lineWidth = 3;
      ctx.strokeRect(hoop.x - 22, hoop.y - 52, 44, 34);
      ctx.restore();

      // Net
      ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1.5;
      for (let i = 0; i <= 6; i++) {
        const x0 = hoop.x - hoop.w / 2 + (hoop.w / 6) * i;
        const x1 = hoop.x - hoop.w / 3 + (hoop.w / 1.5 / 6) * i;
        ctx.beginPath(); ctx.moveTo(x0, hoop.y); ctx.lineTo(x1, hoop.y + 56); ctx.stroke();
      }
      for (let j = 1; j <= 3; j++) {
        const y = hoop.y + j * 18, s = 1 - j * 0.11;
        ctx.beginPath(); ctx.moveTo(hoop.x - (hoop.w / 2) * s, y); ctx.lineTo(hoop.x + (hoop.w / 2) * s, y); ctx.stroke();
      }

      // Ball (drawn before the front of the rim so it looks like it goes through)
      const drawBall = () => {
        ctx.save();
        ctx.translate(ball.x, ball.y);
        ctx.rotate(ball.t * 8);
        const g = ctx.createRadialGradient(-6, -6, 2, 0, 0, BR);
        g.addColorStop(0, "#ffc07a"); g.addColorStop(1, "#e2631d");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, BR, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(60,20,0,0.7)"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-BR, 0); ctx.lineTo(BR, 0); ctx.moveTo(0, -BR); ctx.lineTo(0, BR); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, BR * 0.62, -1.2, 1.2); ctx.stroke();
        ctx.restore();
      };
      drawBall();

      // Rim
      ctx.strokeStyle = "#ff6a3d"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.shadowColor = "#ff6a3d"; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(hoop.x - hoop.w / 2, hoop.y); ctx.lineTo(hoop.x + hoop.w / 2, hoop.y); ctx.stroke();
      ctx.shadowBlur = 0;

      // Aim guide while dragging
      if (drag && !ball.flying) {
        const dx = drag.x - api.pointer.x, dy = drag.y - api.pointer.y;
        let x = ball.x, y = ball.y, vx = GG.clamp(dx * POWER, -900, 900), vy = GG.clamp(dy * POWER, -1500, 200);
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        for (let i = 0; i < 18; i++) {
          for (let s = 0; s < 3; s++) { vy += G * 0.016; x += vx * 0.016; y += vy * 0.016; }
          ctx.globalAlpha = 1 - i / 18;
          ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (!ball.flying && api.state === "play") {
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.font = "600 15px system-ui"; ctx.textAlign = "center";
        ctx.fillText("Drag back from the ball, then let go", W / 2, H - 40);
      }

      if (msg) {
        ctx.globalAlpha = Math.min(1, msg.t * 2);
        ctx.fillStyle = "#fff"; ctx.font = "800 34px system-ui"; ctx.textAlign = "center";
        ctx.fillText(msg.text, W / 2, 420);
        ctx.globalAlpha = 1;
      }
    }
  });
})();
