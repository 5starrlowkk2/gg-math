// Block Fit: drag blocks onto the 8×8 board. Fill a row or column to clear it.
(function () {
  const W = 480, H = 740, N = 8, CELL = 52, GX = (W - N * CELL) / 2, GY = 80, TRAY_Y = 560, MINI = 26;
  const SHAPES = [
    [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
    [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
    [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
    [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [1, 1], [1, 2], [0, 2]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [2, 1]],
    [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]]
  ];
  const COLORS = ["#ff5fa2", "#6aa1ff", "#3ee0a8", "#ffb84f", "#a27bff", "#4fd2ff", "#ff7a59"];
  let A, board, tray, drag, flashes, combo;

  const size = (cells) => ({ w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1 });
  function newTray() {
    tray = [0, 1, 2].map((i) => ({ cells: GG.pick(SHAPES), color: GG.pick(COLORS), slot: i, used: false }));
  }
  const fits = (cells, gx, gy) => cells.every(([x, y]) => gx + x >= 0 && gy + y >= 0 && gx + x < N && gy + y < N && !board[gy + y][gx + x]);
  function anyFit(cells) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(cells, x, y)) return true; return false; }
  const slotCenter = (i) => ({ x: W / 6 + (i * W) / 3, y: TRAY_Y + 80 });

  // Where would the dragged piece land? (the cell under its top-left block)
  function dropCell() {
    if (!drag) return null;
    const p = tray[drag.i];
    const gx = Math.round((drag.x - drag.ox - GX) / CELL), gy = Math.round((drag.y - drag.oy - GY) / CELL);
    return fits(p.cells, gx, gy) ? { gx, gy } : null;
  }

  function place(api) {
    const p = tray[drag.i];
    const spot = dropCell();
    drag = null;
    if (!spot) { api.sfx.blip(); return; }
    for (const [x, y] of p.cells) board[spot.gy + y][spot.gx + x] = p.color;
    p.used = true;
    api.add(p.cells.length);
    api.sfx.tap();
    // Clear full rows and columns
    const rows = [], cols = [];
    for (let i = 0; i < N; i++) {
      if (board[i].every(Boolean)) rows.push(i);
      if (board.every((r) => r[i])) cols.push(i);
    }
    const lines = rows.length + cols.length;
    if (lines) {
      combo++;
      for (const r of rows) for (let x = 0; x < N; x++) { flashes.push({ x, y: r, t: 0.4, c: board[r][x] }); }
      for (const c of cols) for (let y = 0; y < N; y++) { flashes.push({ x: c, y, t: 0.4, c: board[y][c] }); }
      for (const r of rows) board[r].fill(null);
      for (const c of cols) for (let y = 0; y < N; y++) board[y][c] = null;
      api.add(lines * 10 * lines + (combo > 1 ? combo * 5 : 0));
      api.sfx.tone(600 + lines * 100, 0.12, "triangle", 0.07);
    } else combo = 0;
    if (tray.every((t) => t.used)) newTray();
    if (!tray.some((t) => !t.used && anyFit(t.cells))) { api.later(() => api.over({ title: "No room left!", text: "None of your blocks fit on the board." }), 400); }
  }

  GG.start({
    W, H,
    help: "Drag blocks from the tray onto the board. Fill a whole row or column to clear it. Clear several at once for big bonuses. The game ends when nothing fits.",
    keys: "Drag with mouse or finger",
    reset(api) {
      A = api;
      board = Array.from({ length: N }, () => Array(N).fill(null));
      flashes = [];
      combo = 0;
      drag = null;
      newTray();
    },
    onPointerDown(x, y, api, e) {
      if (y < TRAY_Y) return;
      const i = Math.floor(x / (W / 3));
      const p = tray[i];
      if (!p || p.used) return;
      const s = size(p.cells), c = slotCenter(i);
      // Pick the piece up at full size; on touch, lift it above the finger so it's visible
      const lift = e.pointerType === "mouse" ? 0 : 70;
      drag = { i, x, y: y - lift, ox: (s.w * CELL) / 2 + (x - c.x) * 0, oy: (s.h * CELL) / 2, lift };
      api.sfx.blip();
    },
    onPointerMove(x, y) { if (drag) { drag.x = x; drag.y = y - drag.lift; } },
    onPointerUp(x, y, api) { if (drag) place(api); },
    update(dt) {
      for (const f of flashes) f.t -= dt;
      flashes = flashes.filter((f) => f.t > 0);
      void A;
    },
    draw(ctx) {
      // Board
      GG.rrect(ctx, GX - 8, GY - 8, N * CELL + 16, N * CELL + 16, 18);
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fill();
      const ghost = dropCell();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const c = board[y][x];
        if (c) GG.glassRect(ctx, GX + x * CELL + 2, GY + y * CELL + 2, CELL - 4, CELL - 4, 9, c);
        else { ctx.fillStyle = "rgba(255,255,255,0.06)"; GG.rrect(ctx, GX + x * CELL + 2, GY + y * CELL + 2, CELL - 4, CELL - 4, 9); ctx.fill(); }
      }
      if (ghost) {
        const p = tray[drag.i];
        ctx.globalAlpha = 0.35;
        for (const [x, y] of p.cells) GG.glassRect(ctx, GX + (ghost.gx + x) * CELL + 2, GY + (ghost.gy + y) * CELL + 2, CELL - 4, CELL - 4, 9, p.color);
        ctx.globalAlpha = 1;
      }
      for (const f of flashes) { ctx.globalAlpha = f.t * 2.5; ctx.fillStyle = "#fff"; GG.rrect(ctx, GX + f.x * CELL + 2, GY + f.y * CELL + 2, CELL - 4, CELL - 4, 9); ctx.fill(); }
      ctx.globalAlpha = 1;

      // Tray
      ctx.fillStyle = "rgba(255,255,255,0.05)"; GG.rrect(ctx, 12, TRAY_Y, W - 24, 165, 22); ctx.fill();
      tray.forEach((p, i) => {
        if (p.used || (drag && drag.i === i)) return;
        const s = size(p.cells), c = slotCenter(i);
        const canFit = anyFit(p.cells);
        ctx.globalAlpha = canFit ? 1 : 0.35;
        for (const [x, y] of p.cells) GG.glassRect(ctx, c.x - (s.w * MINI) / 2 + x * MINI + 1, c.y - (s.h * MINI) / 2 + y * MINI + 1, MINI - 2, MINI - 2, 5, p.color);
        ctx.globalAlpha = 1;
      });
      if (drag) {
        const p = tray[drag.i];
        for (const [x, y] of p.cells) GG.glassRect(ctx, drag.x - drag.ox + x * CELL + 2, drag.y - drag.oy + y * CELL + 2, CELL - 4, CELL - 4, 9, p.color);
      }
      if (combo > 1) { ctx.fillStyle = "#ffd34f"; ctx.font = "800 22px system-ui"; ctx.textAlign = "center"; ctx.fillText(`Combo ×${combo}`, W / 2, GY + N * CELL + 40); }
    }
  });
})();
