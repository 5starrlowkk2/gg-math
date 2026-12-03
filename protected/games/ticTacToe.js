// Tic-Tac-Toe: three in a row against the computer or a friend.
(function () {
  const { h } = GG;
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  let A, board, turn, tiles, status, busy, mode = "cpu", level = "normal", tally = { you: 0, cpu: 0, draw: 0 };

  const winner = (b) => { for (const l of LINES) { const [a, c, d] = l; if (b[a] && b[a] === b[c] && b[a] === b[d]) return { p: b[a], l }; } return null; };

  function minimax(b, me, cur) {
    const w = winner(b);
    if (w) return w.p === me ? 10 : -10;
    if (b.every(Boolean)) return 0;
    const scores = [];
    for (let i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = cur;
      scores.push(minimax(b, me, cur === "X" ? "O" : "X") * 0.9);
      b[i] = null;
    }
    return cur === me ? Math.max(...scores) : Math.min(...scores);
  }

  function cpuMove() {
    const free = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    const mistakes = level === "easy" ? 0.55 : level === "normal" ? 0.18 : 0;
    if (Math.random() < mistakes) return GG.pick(free);
    let best = -Infinity, pick = free[0];
    for (const i of GG.shuffle(free.slice())) {
      board[i] = "O";
      const v = minimax(board, "O", "X");
      board[i] = null;
      if (v > best) { best = v; pick = i; }
    }
    return pick;
  }

  function setStatus() {
    const who = mode === "cpu" ? (turn === "X" ? "Your turn (X)" : "Computer is thinking…") : `${turn}'s turn`;
    status.textContent = mode === "cpu" ? `${who} · You ${tally.you} – ${tally.cpu} CPU · Draws ${tally.draw}` : who;
  }

  function place(i) {
    board[i] = turn;
    tiles[i].textContent = turn;
    tiles[i].classList.add(turn.toLowerCase());
    A.sfx.tone(turn === "X" ? 560 : 420, 0.07, "triangle", 0.06);
    const w = winner(board);
    if (w || board.every(Boolean)) {
      busy = true;
      let title;
      if (w) {
        w.l.forEach((k) => tiles[k].classList.add("win"));
        if (mode === "cpu") { title = w.p === "X" ? "You win!" : "Computer wins"; w.p === "X" ? tally.you++ : tally.cpu++; if (w.p === "X") A.add(1); }
        else title = `${w.p} wins!`;
      } else { title = "It's a draw"; tally.draw++; }
      setStatus();
      A.later(() => A.over({ win: !!w && (mode === "pvp" || w.p === "X"), title, noScore: true }), 800);
      return;
    }
    turn = turn === "X" ? "O" : "X";
    setStatus();
    if (mode === "cpu" && turn === "O") {
      busy = true;
      A.later(() => { busy = false; place(cpuMove()); }, 380);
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
    help: "Get three in a row to win. Play the computer on Easy, Normal or Unbeatable, or play a friend on the same screen.",
    keys: "Click a square · or press 1–9",
    scoreLabel: "Wins",
    reset(api) {
      A = api;
      board = Array(9).fill(null);
      turn = "X";
      busy = false;
      const grid = h("div", { class: "gg-grid ttt-grid" });
      tiles = board.map((_, i) => {
        const el = h("button", { class: "gg-tile", type: "button", "aria-label": `Square ${i + 1}` });
        el.addEventListener("click", () => {
          if (A.state !== "play" || busy || board[i] || (mode === "cpu" && turn === "O")) return;
          place(i);
        });
        grid.append(el);
        return el;
      });
      status = h("div", { class: "dg-status" });
      const top = h("div", { class: "dg-top" },
        seg([["cpu", "vs Computer"], ["pvp", "2 Players"]], mode, (v) => { mode = v; if (A.state === "play") A.restart(); }),
        seg([["easy", "Easy"], ["normal", "Normal"], ["hard", "Unbeatable"]], level, (v) => { level = v; }));
      api.el.replaceChildren(top, grid, status);
      setStatus();
    },
    onKey(code) {
      const m = /^(?:Digit|Numpad)([1-9])$/.exec(code);
      if (m) tiles[Number(m[1]) - 1].click();
    }
  });
})();
