// Bubble Pop: aim and shoot bubbles; match 3 or more of one colour to pop them.
(function () {
  const W = 480, H = 720, R = 19, COLS = 12, ROW_H = R * Math.sqrt(3), TOP = 70, LOSE_Y = 600, SX = W / 2, SY = 660;
  const COLORS = ["#ff5fa2", "#6aa1ff", "#3ee0a8", "#ffd34f", "#a27bff"];
  let A, grid, rowsDown, shot, next, cur, aim, missCount, popping, falling;

  const offset = (row) => ((row + rowsDown) % 2 ? R : 0);
  const cellPos = (row, col) => ({ x: R + col * R * 2 + offset(row) + (W - (COLS * R * 2 + R)) / 2, y: TOP + R + row * ROW_H });
  const rowCols = (row) => (offset(row) ? COLS - 1 : COLS);
  function neighbors(row, col) {
    const odd = offset(row) > 0;
    const d = odd ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
    return d.map(([dr, dc]) => [row + dr, col + dc]).filter(([r, c]) => r >= 0 && c >= 0 && c < rowCols(r));
  }
  const get = (r, c) => (grid[r] ? grid[r][c] : null);
  const colorsLeft = () => { const s = new Set(); grid.forEach((row) => row.forEach((b) => b && s.add(b))); return [...s]; };
  const pickColor = () => { const left = colorsLeft(); return GG.pick(left.length ? left : COLORS); };

  function addRowOnTop() {
    rowsDown++;
    grid.unshift(Array.from({ length: COLS }, () => GG.pick(COLORS)));
    grid[0].length = rowCols(0);
  }

  function reset(api) {
    A = api;
    grid = [];
    rowsDown = 0;
    for (let r = 0; r < 6; r++) { grid.push(Array.from({ length: rowCols(r) }, () => GG.pick(COLORS))); }
    cur = GG.pick(COLORS);
    next = GG.pick(COLORS);
    shot = null;
    aim = -Math.PI / 2;
    missCount = 0;
    popping = [];
    falling = [];
  }

  function fire() {
    if (shot) return;
    shot = { x: SX, y: SY, vx: Math.cos(aim) * 900, vy: Math.sin(aim) * 900, color: cur };
    cur = next;
    next = pickColor();
    A.sfx.tone(500, 0.05, "triangle", 0.05, 200);
  }

  function snap(x, y) {
    // Find the nearest empty cell to where the bubble stopped
    let best = null, bd = Infinity;
    const r0 = Math.max(0, Math.round((y - TOP - R) / ROW_H) - 1);
    for (let r = r0; r <= r0 + 2; r++) for (let c = 0; c < rowCols(r); c++) {
      if (get(r, c)) continue;
      const p = cellPos(r, c), d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = [r, c]; }
    }
    return best;
  }

  function settle(api, color) {
    const cell = snap(shot.x, shot.y);
    shot = null;
    if (!cell) return;
    const [r, c] = cell;
    while (grid.length <= r) grid.push(Array(rowCols(grid.length)).fill(null));
    grid[r][c] = color;
    // Flood-fill same colour
    const same = [], seen = new Set([`${r},${c}`]), stack = [[r, c]];
    while (stack.length) {
      const [a, b] = stack.pop();
      same.push([a, b]);
      for (const [na, nb] of neighbors(a, b)) { const k = `${na},${nb}`; if (!seen.has(k) && get(na, nb) === color) { seen.add(k); stack.push([na, nb]); } }
    }
    if (same.length >= 3) {
      for (const [a, b] of same) { popping.push({ ...cellPos(a, b), color: grid[a][b], t: 0.25 }); grid[a][b] = null; }
      api.add(same.length * 10);
      api.sfx.tone(700 + same.length * 30, 0.1, "triangle", 0.07);
      // Drop anything no longer connected to the top row
      const keep = new Set(), st = [];
      (grid[0] || []).forEach((b, cc) => { if (b) { keep.add(`0,${cc}`); st.push([0, cc]); } });
      while (st.length) {
        const [a, b] = st.pop();
        for (const [na, nb] of neighbors(a, b)) { const k = `${na},${nb}`; if (!keep.has(k) && get(na, nb)) { keep.add(k); st.push([na, nb]); } }
      }
      let dropped = 0;
      grid.forEach((row, a) => row.forEach((b, cc) => { if (b && !keep.has(`${a},${cc}`)) { falling.push({ ...cellPos(a, cc), color: b, vy: 0 }); row[cc] = null; dropped++; } }));
      if (dropped) { api.add(dropped * 20); api.sfx.win(); }
      missCount = 0;
    } else {
      missCount++;
      api.sfx.tap();
      if (missCount >= 5) { addRowOnTop(); missCount = 0; api.sfx.blip(); }
    }
    while (grid.length && grid[grid.length - 1].every((b) => !b)) grid.pop();
    if (!grid.some((row) => row.some(Boolean))) { api.add(500); api.sfx.win(); reset2(); }
    // Lose if any bubble crosses the line
    grid.forEach((row, a) => row.forEach((b, cc) => { if (b && cellPos(a, cc).y + R > LOSE_Y) api.over({ title: "Bubbles reached the bottom!" }); }));
  }

  // Board cleared: new, slightly fuller board, score kept
  function reset2() {
    grid = [];
    rowsDown = 0;
    for (let r = 0; r < 7; r++) grid.push(Array.from({ length: rowCols(r) }, () => GG.pick(COLORS)));
  }

  GG.start({
    W, H,
    help: "Aim and shoot. Three or more bubbles of the same colour pop, and anything hanging below them falls for bonus points. Every 5 misses, a new row drops in.",
    keys: "Move to aim · click / tap or Space to shoot · ← → to aim with keys",
    reset,
    onPointerMove(x, y) { aim = GG.clamp(Math.atan2(y - SY, x - SX), -Math.PI + 0.15, -0.15); },
    onPointerUp(x, y) { aim = GG.clamp(Math.atan2(y - SY, x - SX), -Math.PI + 0.15, -0.15); fire(); },
    onKey(code) { if (code === "Space" || code === "ArrowUp") fire(); },
    update(dt, api) {
      const k = api.keys;
      if (k.has("ArrowLeft")) aim = Math.max(-Math.PI + 0.15, aim - 1.6 * dt);
      if (k.has("ArrowRight")) aim = Math.min(-0.15, aim + 1.6 * dt);
      api.info(`Misses before new row: ${5 - missCount}`);
      for (const p of popping) p.t -= dt;
      popping = popping.filter((p) => p.t > 0);
      for (const f of falling) { f.vy += 1500 * dt; f.y += f.vy * dt; }
      falling = falling.filter((f) => f.y < H + 30);
      if (!shot) return;
      const steps = 4;
      for (let i = 0; i < steps && shot; i++) {
        shot.x += (shot.vx * dt) / steps;
        shot.y += (shot.vy * dt) / steps;
        const left = (W - (COLS * R * 2 + R)) / 2 + R, right = W - left;
        if (shot.x < left) { shot.x = left; shot.vx = Math.abs(shot.vx); }
        if (shot.x > right) { shot.x = right; shot.vx = -Math.abs(shot.vx); }
        let hit = shot.y <= TOP + R;
        if (!hit) grid.forEach((row, a) => row.forEach((b, c) => { if (b && !hit) { const p = cellPos(a, c); if (Math.hypot(p.x - shot.x, p.y - shot.y) < R * 1.75) hit = true; } }));
        if (hit) settle(api, shot.color);
      }
    },
    draw(ctx) {
      const bubble = (x, y, color, r = R) => {
        const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 2, x, y, r);
        g.addColorStop(0, "#ffffff"); g.addColorStop(0.25, color); g.addColorStop(1, color);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 1; ctx.stroke();
      };
      ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(0, TOP - 4, W, 4);
      ctx.setLineDash([8, 8]); ctx.strokeStyle = "rgba(255,107,138,0.5)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, LOSE_Y); ctx.lineTo(W, LOSE_Y); ctx.stroke(); ctx.setLineDash([]);
      grid.forEach((row, a) => row.forEach((b, c) => { if (b) { const p = cellPos(a, c); bubble(p.x, p.y, b); } }));
      for (const p of popping) { ctx.globalAlpha = p.t * 4; bubble(p.x, p.y, p.color, R * (1 + (0.25 - p.t) * 2)); }
      ctx.globalAlpha = 1;
      for (const f of falling) bubble(f.x, f.y, f.color);

      // Aim guide (one wall bounce)
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      let x = SX, y = SY, vx = Math.cos(aim), vy = Math.sin(aim);
      const left = (W - (COLS * R * 2 + R)) / 2 + R, right = W - left;
      for (let i = 0; i < 26; i++) {
        x += vx * 18; y += vy * 18;
        if (x < left || x > right) { vx = -vx; x = GG.clamp(x, left, right); }
        if (y < TOP) break;
        ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      if (shot) bubble(shot.x, shot.y, shot.color);
      else bubble(SX, SY, cur);
      bubble(SX + 70, SY + 20, next, R * 0.7);
      ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.font = "600 12px system-ui"; ctx.textAlign = "center"; ctx.fillText("next", SX + 70, SY + 48);
    }
  });
})();
