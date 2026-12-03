// Stack Up: drop the sliding slab onto the tower. Overhang is sliced off.
(function () {
  const W = 420, H = 700, SH = 28, BASE_W = 220;
  let stack, cur, falling, camY, camTarget, combo, flash;

  function color(i) { return `hsl(${(i * 11 + 190) % 360},80%,60%)`; }

  function nextSlab() {
    const top = stack[stack.length - 1];
    const fromLeft = stack.length % 2 === 0;
    cur = { x: fromLeft ? -top.w : W, w: top.w, y: top.y - SH, dir: fromLeft ? 1 : -1, speed: Math.min(170 + stack.length * 9, 460) };
  }

  function reset() {
    stack = [{ x: (W - BASE_W) / 2, w: BASE_W, y: H - 120 }];
    falling = [];
    camY = 0;
    camTarget = 0;
    combo = 0;
    flash = 0;
    nextSlab();
  }

  function drop(api) {
    const top = stack[stack.length - 1];
    const left = Math.max(cur.x, top.x);
    const right = Math.min(cur.x + cur.w, top.x + top.w);
    const overlap = right - left;
    if (overlap <= 0) {
      falling.push({ x: cur.x, y: cur.y, w: cur.w, vy: 0, vx: cur.dir * 60, i: stack.length });
      cur = null;
      api.sfx.hit();
      api.over({ text: `Tower height: ${stack.length - 1}.` });
      return;
    }
    let slab;
    if (Math.abs(cur.x - top.x) <= 5) {
      // Perfect drop: keep full width, and grow a little after a streak
      combo++;
      const grow = combo >= 3 ? Math.min(10, BASE_W - top.w) : 0;
      slab = { x: top.x - grow / 2, w: top.w + grow, y: cur.y };
      flash = 0.35;
      api.sfx.tone(600 + combo * 60, 0.12, "triangle", 0.07);
      api.add(2);
    } else {
      combo = 0;
      slab = { x: left, w: overlap, y: cur.y };
      const cutX = cur.x < top.x ? cur.x : right;
      const cutW = cur.w - overlap;
      falling.push({ x: cutX, y: cur.y, w: cutW, vy: 0, vx: cur.x < top.x ? -60 : 60, i: stack.length });
      api.sfx.tap();
      api.add(1);
    }
    stack.push(slab);
    if (slab.y + camTarget < H * 0.45) camTarget += SH;
    nextSlab();
  }

  GG.start({
    W, H,
    help: "Tap to drop each slab on the tower. Anything hanging over the edge gets cut off. Line it up perfectly for bonus points.",
    keys: "Space / click / tap to drop",
    reset,
    onKey(code, api) { if (code === "Space" || code === "Enter" || code === "ArrowDown") drop(api); },
    onPointerDown(x, y, api) { drop(api); },
    update(dt) {
      if (cur) {
        cur.x += cur.dir * cur.speed * dt;
        if (cur.x + cur.w > W + 40 && cur.dir > 0) cur.dir = -1;
        if (cur.x < -40 && cur.dir < 0) cur.dir = 1;
      }
      camY += (camTarget - camY) * Math.min(1, dt * 6);
      for (const f of falling) { f.vy += 1400 * dt; f.y += f.vy * dt; f.x += f.vx * dt; }
      falling = falling.filter((f) => f.y + camY < H + 100);
      flash = Math.max(0, flash - dt);
    },
    draw(ctx, api) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      const hTop = (stack.length * 4 + 230) % 360;
      g.addColorStop(0, `hsla(${hTop},60%,30%,0.5)`);
      g.addColorStop(1, "rgba(5,8,26,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(0, camY);
      stack.forEach((s, i) => GG.glassRect(ctx, s.x, s.y, s.w, SH - 2, 6, color(i)));
      for (const f of falling) GG.glassRect(ctx, f.x, f.y, f.w, SH - 2, 6, color(f.i));
      if (cur) {
        ctx.shadowColor = color(stack.length); ctx.shadowBlur = 16;
        GG.glassRect(ctx, cur.x, cur.y, cur.w, SH - 2, 6, color(stack.length));
        ctx.shadowBlur = 0;
      }
      if (flash > 0) {
        const t = stack[stack.length - 1];
        ctx.strokeStyle = `rgba(255,255,255,${flash * 2.5})`;
        ctx.lineWidth = 3;
        GG.rrect(ctx, t.x - 6, t.y - 4, t.w + 12, SH + 6, 10);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.textAlign = "center";
      ctx.font = "800 64px system-ui";
      ctx.fillText(String(stack.length - 1), W / 2, 130);
      if (combo >= 2) { ctx.font = "700 18px system-ui"; ctx.fillText(`Perfect ×${combo}`, W / 2, 160); }
      void api;
    }
  });
})();
