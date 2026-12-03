// Tile Slide: put the numbers 1–15 back in order by sliding tiles into the gap.
(function () {
  const { h } = GG;
  const N = 4;
  let A, board, moves, t, grid, tiles;

  const solved = () => board.every((v, i) => v === (i === N * N - 1 ? 0 : i + 1));

  function shuffle() {
    // Random legal moves from the solved state, so the puzzle is always solvable
    board = Array.from({ length: N * N }, (_, i) => (i === N * N - 1 ? 0 : i + 1));
    let blank = N * N - 1, prev = -1;
    for (let k = 0; k < 220 || solved(); k++) {
      const opts = neighbors(blank).filter((n) => n !== prev);
      const n = GG.pick(opts);
      [board[blank], board[n]] = [board[n], board[blank]];
      prev = blank;
      blank = n;
    }
  }

  function neighbors(i) {
    const r = Math.floor(i / N), c = i % N, out = [];
    if (r > 0) out.push(i - N);
    if (r < N - 1) out.push(i + N);
    if (c > 0) out.push(i - 1);
    if (c < N - 1) out.push(i + 1);
    return out;
  }

  function place() {
    board.forEach((v, i) => {
      if (!v) return;
      const el = tiles[v];
      el.style.left = `calc(${(i % N) * 25}% + 3px)`;
      el.style.top = `calc(${Math.floor(i / N) * 25}% + 3px)`;
      el.classList.toggle("home", v === i + 1);
    });
  }

  function slide(i) {
    if (A.state !== "play") return;
    const blank = board.indexOf(0);
    // Tiles in the same row or column as the gap slide together
    const sameRow = Math.floor(i / N) === Math.floor(blank / N);
    const sameCol = i % N === blank % N;
    if (i === blank || (!sameRow && !sameCol)) return;
    const step = sameRow ? Math.sign(i - blank) : Math.sign(i - blank) * N;
    let b = blank;
    while (b !== i) { board[b] = board[b + step]; b += step; }
    board[i] = 0;
    moves++;
    A.setScore(moves);
    A.sfx.tap();
    place();
    if (solved()) { A.info(""); A.over({ win: true, title: "Solved!", text: `${moves} moves in ${t.toFixed(1)} seconds.` }); }
  }

  GG.start({
    dom: true,
    help: "Slide tiles into the gap until the numbers run 1 to 15 in order. Fewer moves is better.",
    keys: "Click a tile in line with the gap · or arrow keys",
    scoreLabel: "Moves",
    lowerIsBetter: true,
    reset(api) {
      A = api;
      moves = 0;
      t = 0;
      shuffle();
      grid = h("div", { class: "slide-grid" });
      tiles = {};
      for (let v = 1; v < N * N; v++) {
        const el = h("button", { class: "gg-tile", type: "button", text: String(v) });
        el.addEventListener("click", () => slide(board.indexOf(v)));
        tiles[v] = el;
        grid.append(el);
      }
      place();
      api.el.replaceChildren(grid);
    },
    onKey(code) {
      // Arrow keys move the tile next to the gap in that direction
      const blank = board.indexOf(0), r = Math.floor(blank / N), c = blank % N;
      const target = { ArrowLeft: c < N - 1 ? blank + 1 : -1, ArrowRight: c > 0 ? blank - 1 : -1, ArrowUp: r < N - 1 ? blank + N : -1, ArrowDown: r > 0 ? blank - N : -1 }[code];
      if (target !== undefined && target >= 0) slide(target);
    },
    keyRepeat: true,
    update(dt, api) { t += dt; api.info(`⏱ ${Math.floor(t)}s`); }
  });
})();
