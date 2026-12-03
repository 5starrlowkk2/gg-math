// Checkers: classic draughts against the computer or a friend. Jumps are compulsory.
(function () {
  const { h } = GG;
  const N = 8;
  let A, board, turn, selected, mustContinue, cells, status, busy, mode = "cpu", level = "normal";
  // board[r][c] = null | { p: 1|2, king: bool }. Player 1 (red) starts at the bottom and moves up.

  const inside = (r, c) => r >= 0 && c >= 0 && r < N && c < N;
  const dirs = (piece) => (piece.king ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : piece.p === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);

  function movesFor(b, r, c) {
    const pc = b[r][c];
    if (!pc) return [];
    const out = [];
    for (const [dr, dc] of dirs(pc)) {
      const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
      if (inside(r2, c2) && b[r1][c1] && b[r1][c1].p !== pc.p && !b[r2][c2]) out.push({ from: [r, c], to: [r2, c2], cap: [r1, c1] });
      else if (inside(r1, c1) && !b[r1][c1]) out.push({ from: [r, c], to: [r1, c1], cap: null });
    }
    return out;
  }
  function allMoves(b, p) {
    let list = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (b[r][c] && b[r][c].p === p) list.push(...movesFor(b, r, c));
    const caps = list.filter((m) => m.cap);
    return caps.length ? caps : list;
  }

  function apply(b, m) {
    const nb = b.map((row) => row.map((x) => (x ? { ...x } : null)));
    const pc = nb[m.from[0]][m.from[1]];
    nb[m.from[0]][m.from[1]] = null;
    nb[m.to[0]][m.to[1]] = pc;
    if (m.cap) nb[m.cap[0]][m.cap[1]] = null;
    let crowned = false;
    if (!pc.king && ((pc.p === 1 && m.to[0] === 0) || (pc.p === 2 && m.to[0] === N - 1))) { pc.king = true; crowned = true; }
    return { nb, crowned };
  }

  // ---------- Computer ----------
  function evaluate(b) {
    let s = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const pc = b[r][c];
      if (!pc) continue;
      const v = (pc.king ? 3 : 1) + (pc.king ? 0 : (pc.p === 2 ? r : N - 1 - r) * 0.05);
      s += pc.p === 2 ? v : -v;
    }
    return s;
  }
  // A "turn" includes every jump of a multi-jump
  function turnsFrom(b, p) {
    const out = [];
    const expand = (bb, m, path) => {
      const { nb, crowned } = apply(bb, m);
      if (m.cap && !crowned) {
        const more = movesFor(nb, m.to[0], m.to[1]).filter((x) => x.cap);
        if (more.length) { for (const x of more) expand(nb, x, [...path, x]); return; }
      }
      out.push({ path, board: nb });
    };
    for (const m of allMoves(b, p)) expand(b, m, [m]);
    return out;
  }
  function search(b, depth, p, alpha, beta) {
    const turns = turnsFrom(b, p);
    if (!turns.length) return p === 2 ? -100 : 100;
    if (depth === 0) return evaluate(b);
    if (p === 2) { let best = -Infinity; for (const t of turns) { best = Math.max(best, search(t.board, depth - 1, 1, alpha, beta)); alpha = Math.max(alpha, best); if (alpha >= beta) break; } return best; }
    let best = Infinity; for (const t of turns) { best = Math.min(best, search(t.board, depth - 1, 2, alpha, beta)); beta = Math.min(beta, best); if (alpha >= beta) break; } return best;
  }
  function cpuTurn() {
    const turns = GG.shuffle(turnsFrom(board, 2));
    if (!turns.length) return null;
    if (level === "easy" && Math.random() < 0.5) return GG.pick(turns);
    const depth = level === "easy" ? 1 : level === "normal" ? 3 : 5;
    let best = -Infinity, pick = turns[0];
    for (const t of turns) { const v = search(t.board, depth - 1, 1, -Infinity, Infinity); if (v > best) { best = v; pick = t; } }
    return pick;
  }

  // ---------- Game flow ----------
  function paint() {
    const legal = selected ? (mustContinue ? movesFor(board, ...selected).filter((m) => m.cap) : allMoves(board, turn).filter((m) => m.from[0] === selected[0] && m.from[1] === selected[1])) : [];
    const movable = new Set(allMoves(board, turn).map((m) => m.from.join()));
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const el = cells[r][c];
      el.replaceChildren();
      el.classList.toggle("sel", !!selected && selected[0] === r && selected[1] === c);
      el.classList.toggle("target", legal.some((m) => m.to[0] === r && m.to[1] === c));
      const pc = board[r][c];
      if (pc) {
        const disc = h("div", { class: `ck-disc p${pc.p}${pc.king ? " king" : ""}${!busy && pc.p === turn && movable.has(`${r},${c}`) && (mode === "pvp" || turn === 1) ? " can" : ""}` });
        if (pc.king) disc.textContent = "♛";
        el.append(disc);
      }
    }
    const name = (p) => (mode === "cpu" ? (p === 1 ? "Your" : "Computer's") : p === 1 ? "Red's" : "Black's");
    status.textContent = `${name(turn)} turn${allMoves(board, turn).some((m) => m.cap) ? " · you must jump!" : ""}`;
    if (mode === "cpu" && turn === 2) status.textContent = "Computer is thinking…";
  }

  function endIfOver() {
    if (allMoves(board, turn).length) return false;
    const winner = turn === 1 ? 2 : 1;
    busy = true;
    paint();
    const title = mode === "cpu" ? (winner === 1 ? "You win!" : "Computer wins") : `${winner === 1 ? "Red" : "Black"} wins!`;
    if (mode === "cpu" && winner === 1) A.add(1);
    A.later(() => A.over({ win: mode === "pvp" || winner === 1, title, noScore: true }), 700);
    return true;
  }

  function finishTurn() {
    selected = null;
    mustContinue = false;
    turn = 3 - turn;
    if (endIfOver()) return;
    paint();
    if (mode === "cpu" && turn === 2) {
      busy = true;
      A.later(() => {
        const t = cpuTurn();
        if (!t) { busy = false; endIfOver(); return; }
        let i = 0;
        const stepOnce = () => {
          const { nb } = apply(board, t.path[i]);
          board = nb;
          A.sfx.tone(t.path[i].cap ? 300 : 420, 0.06, "triangle", 0.05);
          i++;
          if (i < t.path.length) { paint(); A.later(stepOnce, 300); }
          else { busy = false; finishTurn(); }
        };
        stepOnce();
      }, 350);
    }
  }

  function click(r, c) {
    if (A.state !== "play" || busy || (mode === "cpu" && turn === 2)) return;
    const pc = board[r][c];
    if (pc && pc.p === turn && !mustContinue) {
      if (allMoves(board, turn).some((m) => m.from[0] === r && m.from[1] === c)) { selected = [r, c]; A.sfx.blip(); paint(); }
      return;
    }
    if (!selected) return;
    const legal = mustContinue ? movesFor(board, ...selected).filter((m) => m.cap) : allMoves(board, turn).filter((m) => m.from[0] === selected[0] && m.from[1] === selected[1]);
    const m = legal.find((x) => x.to[0] === r && x.to[1] === c);
    if (!m) return;
    const { nb, crowned } = apply(board, m);
    board = nb;
    A.sfx.tone(m.cap ? 300 : 520, 0.06, "triangle", 0.05);
    if (m.cap && !crowned && movesFor(board, r, c).some((x) => x.cap)) { selected = [r, c]; mustContinue = true; paint(); return; }
    finishTurn();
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
    help: "Move diagonally forward and jump over your opponent's pieces to capture them. If you can jump, you must. Reach the far side to crown a king, which can move backwards too.",
    keys: "Click a piece, then click where to move",
    scoreLabel: "Wins",
    reset(api) {
      A = api;
      board = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => ((r + c) % 2 === 1 && r < 3 ? { p: 2, king: false } : (r + c) % 2 === 1 && r > 4 ? { p: 1, king: false } : null)));
      turn = 1;
      selected = null;
      mustContinue = false;
      busy = false;
      const grid = h("div", { class: "ck-board" });
      cells = board.map((row, r) => row.map((_, c) => {
        const el = h("button", { class: `ck-cell ${(r + c) % 2 ? "dark" : "light"}`, type: "button", "aria-label": `Row ${r + 1} column ${c + 1}` });
        el.addEventListener("click", () => click(r, c));
        grid.append(el);
        return el;
      }));
      status = h("div", { class: "dg-status" });
      const top = h("div", { class: "dg-top" },
        seg([["cpu", "vs Computer"], ["pvp", "2 Players"]], mode, (v) => { mode = v; if (A.state === "play") A.restart(); }),
        seg([["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]], level, (v) => { level = v; }));
      api.el.replaceChildren(top, grid, status);
      paint();
    }
  });
})();
