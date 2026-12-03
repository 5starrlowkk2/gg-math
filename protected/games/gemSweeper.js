// Gem Sweeper: uncover every safe crystal without touching a hidden mine.
(function () {
  const { h } = GG;
  const N = 9, MINES = 10;
  let A, cells, first, opened, t, flagMode, grid, modeBtn, flags;

  const idx = (r, c) => r * N + c;
  function around(i) {
    const r = Math.floor(i / N), c = i % N, out = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && cc >= 0 && rr < N && cc < N) out.push(idx(rr, cc));
    }
    return out;
  }

  function layMines(safe) {
    const banned = new Set([safe, ...around(safe)]);
    let n = 0;
    while (n < MINES) {
      const i = GG.randi(0, N * N - 1);
      if (cells[i].mine || banned.has(i)) continue;
      cells[i].mine = true;
      n++;
    }
    cells.forEach((c, i) => { c.n = around(i).filter((j) => cells[j].mine).length; });
  }

  function paint(i) {
    const c = cells[i], el = c.el;
    el.classList.toggle("open", c.open);
    if (c.open) {
      el.textContent = c.mine ? "💣" : c.n ? String(c.n) : "";
      el.dataset.n = c.n;
    } else {
      el.textContent = c.flag ? "🚩" : "";
    }
  }

  function reveal(i) {
    const stack = [i];
    while (stack.length) {
      const k = stack.pop();
      const c = cells[k];
      if (c.open || c.flag) continue;
      c.open = true;
      opened++;
      paint(k);
      if (!c.mine && c.n === 0) stack.push(...around(k));
    }
  }

  function press(i, flag) {
    if (A.state !== "play") return;
    const c = cells[i];
    if (flag || flagMode) {
      if (c.open) return;
      c.flag = !c.flag;
      flags += c.flag ? 1 : -1;
      paint(i);
      A.sfx.blip();
      return;
    }
    if (c.flag) return;
    if (c.open) {
      // Clicking a number whose flags are all placed opens its neighbours
      const near = around(i);
      if (c.n && near.filter((j) => cells[j].flag).length === c.n) near.forEach((j) => !cells[j].open && !cells[j].flag && press(j, false));
      return;
    }
    if (first) { first = false; layMines(i); }
    if (c.mine) {
      c.open = true;
      c.el.classList.add("boom");
      cells.forEach((x, k) => { if (x.mine) { x.open = true; paint(k); } });
      A.info("");
      A.over({ title: "Boom!", text: "You hit a mine. Try again!", noScore: true });
      return;
    }
    reveal(i);
    A.sfx.tap();
    if (opened === N * N - MINES) {
      A.setScore(Math.round(t * 10) / 10);
      A.info("");
      A.over({ win: true, title: "Field cleared!", text: "Every safe crystal uncovered." });
    }
  }

  GG.start({
    dom: true,
    help: "Uncover all the safe squares. Numbers tell you how many mines touch that square. Right-click (or switch to flag mode) to mark a mine.",
    keys: "Click to dig · right-click or 🚩 mode to flag",
    scoreLabel: "Time",
    lowerIsBetter: true,
    formatScore: (n) => `${Number(n).toFixed(1)}s`,
    reset(api) {
      A = api;
      first = true;
      opened = 0;
      flags = 0;
      t = 0;
      flagMode = false;
      cells = Array.from({ length: N * N }, () => ({ mine: false, open: false, flag: false, n: 0 }));
      grid = h("div", { class: "gg-grid sw-grid" });
      cells.forEach((c, i) => {
        const el = h("button", { class: "gg-tile sw-cell", type: "button", "aria-label": `Square ${i + 1}` });
        el.addEventListener("click", () => press(i, false));
        el.addEventListener("contextmenu", (e) => { e.preventDefault(); press(i, true); });
        c.el = el;
        grid.append(el);
      });
      const seg = h("div", { class: "dg-seg" });
      const dig = h("button", { type: "button", "aria-pressed": "true", text: "⛏ Dig" });
      modeBtn = h("button", { type: "button", "aria-pressed": "false", text: "🚩 Flag" });
      const setMode = (f) => { flagMode = f; dig.setAttribute("aria-pressed", String(!f)); modeBtn.setAttribute("aria-pressed", String(f)); };
      dig.addEventListener("click", () => setMode(false));
      modeBtn.addEventListener("click", () => setMode(true));
      seg.append(dig, modeBtn);
      api.el.replaceChildren(h("div", { class: "dg-top" }, h("div", { class: "dg-title", text: `💎 ${MINES} mines` }), seg), grid);
    },
    onKey(code) { if (code === "KeyF") modeBtn.click(); },
    update(dt, api) {
      if (!first) t += dt;
      api.setScore(Math.round(t * 10) / 10);
      api.info(`🚩 ${flags}/${MINES}`);
    }
  });
})();
