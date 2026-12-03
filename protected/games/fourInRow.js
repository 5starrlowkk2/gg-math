// Four in a Row: drop discs to connect four, against the computer or a friend.
(function () {
  const { h } = GG;
  const C = 7, R = 6;
  let A, board, turn, cells, status, busy, mode = "cpu", level = "normal", ui;

  const at = (b, r, c) => b[r * C + c];
  function dropRow(b, c) { for (let r = R - 1; r >= 0; r--) if (!at(b, r, c)) return r; return -1; }

  function winLine(b) {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const p = at(b, r, c);
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        const line = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const rr = r + dr * k, cc = c + dc * k;
          if (rr < 0 || rr >= R || cc < 0 || cc >= C || at(b, rr, cc) !== p) break;
          line.push([rr, cc]);
        }
        if (line.length === 4) return { p, line };
      }
    }
    return null;
  }

  // ---------- Computer player: minimax with alpha-beta pruning ----------
  function scoreWindow(w, me) {
    const opp = 3 - me;
    const m = w.filter((x) => x === me).length, o = w.filter((x) => x === opp).length, e = w.filter((x) => !x).length;
    if (m === 4) return 1000;
    if (m === 3 && e === 1) return 6;
    if (m === 2 && e === 2) return 2;
    if (o === 3 && e === 1) return -8;
    return 0;
  }
  function evaluate(b, me) {
    let s = 0;
    for (let r = 0; r < R; r++) if (at(b, r, 3) === me) s += 3;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (c + 3 < C) s += scoreWindow([0, 1, 2, 3].map((k) => at(b, r, c + k)), me);
      if (r + 3 < R) s += scoreWindow([0, 1, 2, 3].map((k) => at(b, r + k, c)), me);
      if (r + 3 < R && c + 3 < C) s += scoreWindow([0, 1, 2, 3].map((k) => at(b, r + k, c + k)), me);
      if (r + 3 < R && c - 3 >= 0) s += scoreWindow([0, 1, 2, 3].map((k) => at(b, r + k, c - k)), me);
    }
    return s;
  }
  const ORDER = [3, 2, 4, 1, 5, 0, 6];
  function minimax(b, depth, alpha, beta, maxing, me) {
    const w = winLine(b);
    if (w) return w.p === me ? 100000 + depth : -100000 - depth;
    const moves = ORDER.filter((c) => dropRow(b, c) >= 0);
    if (!moves.length) return 0;
    if (depth === 0) return evaluate(b, me);
    if (maxing) {
      let best = -Infinity;
      for (const c of moves) {
        const r = dropRow(b, c); b[r * C + c] = me;
        best = Math.max(best, minimax(b, depth - 1, alpha, beta, false, me));
        b[r * C + c] = 0;
        alpha = Math.max(alpha, best);
        if (alpha >= beta) break;
      }
      return best;
    }
    let best = Infinity;
    for (const c of moves) {
      const r = dropRow(b, c); b[r * C + c] = 3 - me;
      best = Math.min(best, minimax(b, depth - 1, alpha, beta, true, me));
      b[r * C + c] = 0;
      beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  function cpuMove() {
    const b = board.slice();
    const depth = level === "easy" ? 1 : level === "normal" ? 4 : 6;
    let best = -Infinity, choice = 3;
    for (const c of ORDER) {
      const r = dropRow(b, c);
      if (r < 0) continue;
      b[r * C + c] = 2;
      let v = minimax(b, depth - 1, -Infinity, Infinity, false, 2);
      if (level === "easy") v += GG.rand(-40, 40);
      b[r * C + c] = 0;
      if (v > best) { best = v; choice = c; }
    }
    return choice;
  }

  // ---------- Game flow ----------
  function paint(lastIdx) {
    board.forEach((p, i) => {
      const el = cells[i];
      el.classList.toggle("p1", p === 1);
      el.classList.toggle("p2", p === 2);
      el.classList.toggle("drop", i === lastIdx);
    });
  }
  const name = (p) => (mode === "cpu" ? (p === 1 ? "You" : "Computer") : p === 1 ? "Gold" : "Pink");
  function setStatus() {
    const dot = turn === 1 ? "🟡" : "🔴";
    if (mode === "cpu") status.textContent = turn === 1 ? `${dot} Your turn` : `${dot} Computer is thinking…`;
    else status.textContent = `${dot} ${name(turn)}'s turn`;
  }

  function play(c) {
    if (A.state !== "play" || busy) return;
    if (mode === "cpu" && turn === 2) return;
    move(c);
  }

  function move(c) {
    const r = dropRow(board, c);
    if (r < 0) return;
    board[r * C + c] = turn;
    paint(r * C + c);
    A.sfx.tone(turn === 1 ? 520 : 400, 0.08, "triangle", 0.06);
    const w = winLine(board);
    if (w) {
      w.line.forEach(([rr, cc]) => cells[rr * C + cc].classList.add("win"));
      busy = true;
      const youWon = mode === "cpu" ? w.p === 1 : true;
      status.textContent = mode === "cpu" ? (w.p === 1 ? "You win!" : "Computer wins!") : `${name(w.p)} wins!`;
      if (mode === "cpu" && w.p === 1) A.add(1);
      A.later(() => A.over({ win: youWon, title: mode === "cpu" ? (w.p === 1 ? "You win!" : "Computer wins") : `${name(w.p)} wins!`, noScore: true }), 900);
      return;
    }
    if (board.every((x) => x)) {
      busy = true;
      A.later(() => A.over({ title: "It's a draw", noScore: true }), 700);
      return;
    }
    turn = 3 - turn;
    setStatus();
    if (mode === "cpu" && turn === 2) {
      busy = true;
      A.later(() => { busy = false; move(cpuMove()); }, 380);
    }
  }

  function seg(options, value, onPick) {
    const wrap = h("div", { class: "dg-seg" });
    for (const [v, label] of options) {
      const b = h("button", { type: "button", "aria-pressed": String(v === value), text: label });
      b.addEventListener("click", () => { onPick(v); [...wrap.children].forEach((x) => x.setAttribute("aria-pressed", String(x === b))); });
      wrap.append(b);
    }
    return wrap;
  }

  GG.start({
    dom: true,
    noPause: true,
    hideBest: true,
    help: "Take turns dropping discs. Line up four in a row (across, down or diagonally) to win. Play the computer or a friend on the same screen.",
    keys: "Click a column · or press 1–7",
    scoreLabel: "Wins",
    reset(api) {
      A = api;
      board = Array(C * R).fill(0);
      turn = 1;
      busy = false;
      const grid = h("div", { class: "c4-board" });
      cells = board.map((_, i) => {
        const el = h("button", { class: "c4-cell", type: "button", "aria-label": `Column ${(i % C) + 1}` });
        el.addEventListener("click", () => play(i % C));
        grid.append(el);
        return el;
      });
      status = h("div", { class: "dg-status" });
      ui = h("div", { class: "dg-top" },
        seg([["cpu", "vs Computer"], ["pvp", "2 Players"]], mode, (v) => { mode = v; if (A.state === "play") A.restart(); }),
        seg([["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]], level, (v) => { level = v; }));
      api.el.replaceChildren(ui, grid, status);
      setStatus();
    },
    onKey(code) {
      const m = /^Digit([1-7])$/.exec(code);
      if (m) play(Number(m[1]) - 1);
    }
  });
})();
