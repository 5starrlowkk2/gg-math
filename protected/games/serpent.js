// Pixel Serpent: grow the snake by eating orbs; don't hit walls or yourself.
(function () {
  const C = 26, COLS = 24, ROWS = 18, W = COLS * C, H = ROWS * C;
  let body, dir, queue, food, bonus, stepT, stepEvery, grow, swipe;
  const DIRS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

  function freeCell() {
    for (;;) {
      const c = { x: GG.randi(0, COLS - 1), y: GG.randi(0, ROWS - 1) };
      if (!body.some((b) => b.x === c.x && b.y === c.y) && !(food && food.x === c.x && food.y === c.y)) return c;
    }
  }

  function reset() {
    body = [{ x: 8, y: 9 }, { x: 7, y: 9 }, { x: 6, y: 9 }];
    dir = [1, 0];
    queue = [];
    food = null;
    food = freeCell();
    bonus = null;
    stepT = 0;
    stepEvery = 0.12;
    grow = 0;
  }

  function turn(d) {
    const lastDir = queue.length ? queue[queue.length - 1] : dir;
    if (d[0] === -lastDir[0] && d[1] === -lastDir[1]) return;
    if (d[0] === lastDir[0] && d[1] === lastDir[1]) return;
    if (queue.length < 3) queue.push(d);
  }

  GG.start({
    W, H,
    help: "Eat the glowing orbs to grow. Gold orbs are worth 5 but vanish quickly.",
    keys: "Arrow keys / WASD · swipe on touch",
    reset,
    onKey(code) { if (DIRS[code]) turn(DIRS[code]); },
    onPointerDown(x, y) { swipe = { x, y }; },
    onPointerUp(x, y) {
      if (!swipe) return;
      const dx = x - swipe.x, dy = y - swipe.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
      swipe = null;
    },
    update(dt, api) {
      if (bonus) { bonus.t -= dt; if (bonus.t <= 0) bonus = null; }
      stepT += dt;
      while (stepT >= stepEvery) {
        stepT -= stepEvery;
        if (queue.length) dir = queue.shift();
        const head = { x: body[0].x + dir[0], y: body[0].y + dir[1] };
        const willGrow = grow > 0;
        const hitsSelf = body.some((b, i) => b.x === head.x && b.y === head.y && (willGrow || i < body.length - 1));
        if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS || hitsSelf) {
          api.sfx.hit();
          api.over({ text: `Length ${body.length}.` });
          return;
        }
        body.unshift(head);
        if (grow > 0) grow--; else body.pop();

        if (head.x === food.x && head.y === food.y) {
          api.add(1);
          grow += 1;
          api.sfx.point();
          food = freeCell();
          stepEvery = Math.max(0.055, stepEvery - 0.0025);
          if (!bonus && Math.random() < 0.18) bonus = { ...freeCell(), t: 5 };
        }
        if (bonus && head.x === bonus.x && head.y === bonus.y) {
          api.add(5);
          grow += 3;
          bonus = null;
          api.sfx.win();
        }
      }
    },
    draw(ctx, api) {
      ctx.fillStyle = "rgba(255,255,255,0.035)";
      for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if ((x + y) % 2 === 0) ctx.fillRect(x * C, y * C, C, C);

      const pulse = 1 + Math.sin(api.time * 8) * 0.08;
      ctx.shadowColor = "#ff5fa2"; ctx.shadowBlur = 16;
      ctx.fillStyle = "#ff5fa2";
      ctx.beginPath(); ctx.arc(food.x * C + C / 2, food.y * C + C / 2, (C / 2 - 4) * pulse, 0, Math.PI * 2); ctx.fill();
      if (bonus) {
        ctx.globalAlpha = bonus.t < 1.5 ? (Math.sin(api.time * 20) > 0 ? 1 : 0.3) : 1;
        ctx.shadowColor = "#ffd34f"; ctx.fillStyle = "#ffd34f";
        ctx.beginPath(); ctx.arc(bonus.x * C + C / 2, bonus.y * C + C / 2, (C / 2 - 2) * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.shadowBlur = 0;

      body.forEach((b, i) => {
        const t = i / Math.max(1, body.length - 1);
        GG.glassRect(ctx, b.x * C + 2, b.y * C + 2, C - 4, C - 4, 8, `hsl(${160 - t * 60},80%,${58 - t * 12}%)`);
      });
      const hd = body[0];
      ctx.fillStyle = "#0b1026";
      const ex = dir[0] !== 0 ? [[C * 0.62, C * 0.32], [C * 0.62, C * 0.62]] : [[C * 0.32, C * 0.62], [C * 0.62, C * 0.62]];
      for (const [ox, oy] of ex) {
        const fx = dir[0] === -1 ? C - ox : ox, fy = dir[1] === -1 ? C - oy : oy;
        ctx.beginPath(); ctx.arc(hd.x * C + fx, hd.y * C + fy, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  });
})();
