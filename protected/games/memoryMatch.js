// Memory Match: flip cards to find all 8 pairs as fast as you can.
(function () {
  const { h } = GG;
  const ICONS = ["🦊", "🐙", "🍉", "🚀", "🎧", "🌈", "🍩", "⚡", "🐢", "🎲", "🌵", "🪐"];
  let A, cards, open, moves, found, busy, t, grid;

  GG.start({
    dom: true,
    help: "Flip two cards at a time to find matching pairs. Find all 8 pairs in the fewest seconds.",
    keys: "Click or tap the cards",
    scoreLabel: "Time",
    lowerIsBetter: true,
    formatScore: (n) => `${n.toFixed(1)}s`,
    reset(api) {
      A = api;
      const set = GG.shuffle(ICONS.slice()).slice(0, 8);
      cards = GG.shuffle([...set, ...set]).map((icon) => ({ icon, done: false }));
      open = [];
      moves = 0;
      found = 0;
      busy = false;
      t = 0;
      grid = h("div", { class: "gg-grid mem-grid" });
      cards.forEach((c, i) => {
        const el = h("button", { class: "mem-card", type: "button", "aria-label": "Hidden card" },
          h("div", { class: "mem-inner" }, h("div", { class: "mem-face mem-back", text: "?" }), h("div", { class: "mem-face mem-front", text: c.icon })));
        el.addEventListener("click", () => flip(i));
        c.el = el;
        grid.append(el);
      });
      api.el.replaceChildren(grid);
    },
    update(dt, api) {
      t += dt;
      api.setScore(Math.round(t * 10) / 10);
      api.info(`Moves ${moves} · Pairs ${found}/8`);
    }
  });

  function flip(i) {
    const c = cards[i];
    if (A.state !== "play" || busy || c.done || open.includes(i)) return;
    open.push(i);
    c.el.classList.add("open");
    c.el.setAttribute("aria-label", c.icon);
    A.sfx.tap();
    if (open.length < 2) return;
    moves++;
    const [a, b] = open.map((k) => cards[k]);
    if (a.icon === b.icon) {
      a.done = b.done = true;
      a.el.classList.add("done");
      b.el.classList.add("done");
      open = [];
      found++;
      A.sfx.point();
      if (found === 8) {
        A.info("");
        A.over({ win: true, title: "All pairs found!", text: `${moves} moves.` });
      }
    } else {
      busy = true;
      A.later(() => {
        a.el.classList.remove("open");
        b.el.classList.remove("open");
        a.el.setAttribute("aria-label", "Hidden card");
        b.el.setAttribute("aria-label", "Hidden card");
        open = [];
        busy = false;
      }, 750);
    }
  }
})();
