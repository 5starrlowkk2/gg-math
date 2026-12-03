// Solitaire (Klondike, draw one). Tap a card to move it to the best spot.
(function () {
  const { h } = GG;
  const SUITS = ["♠", "♥", "♦", "♣"], RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  let A, stock, waste, found, tab, moves, t, root, history;

  const red = (c) => c.s === 1 || c.s === 2;
  function deal() {
    const deck = [];
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ s, r, up: false });
    GG.shuffle(deck);
    tab = Array.from({ length: 7 }, (_, i) => { const pile = deck.splice(0, i + 1); pile[pile.length - 1].up = true; return pile; });
    stock = deck;
    waste = [];
    found = [[], [], [], []];
  }

  const canFound = (c) => { const f = found[c.s]; return f.length ? f[f.length - 1].r === c.r - 1 : c.r === 1; };
  const canTab = (c, pile) => { if (!pile.length) return c.r === 13; const top = pile[pile.length - 1]; return top.up && top.r === c.r + 1 && red(top) !== red(c); };
  const snapshot = () => JSON.stringify({ stock, waste, found, tab });

  function record() { history.push(snapshot()); if (history.length > 200) history.shift(); moves++; A.setScore(moves); }

  // Move a card (and anything on top of it) from a source to the best place
  function autoMove(srcType, srcIndex, cardIndex) {
    let pile = srcType === "waste" ? waste : srcType === "found" ? found[srcIndex] : tab[srcIndex];
    const card = pile[cardIndex];
    if (!card || !card.up) return false;
    const isTop = cardIndex === pile.length - 1;
    // Foundation first (only the top card)
    if (isTop && srcType !== "found" && canFound(card)) {
      record();
      found[card.s].push(pile.pop());
      flip(srcType, srcIndex);
      A.sfx.point();
      return true;
    }
    // Otherwise a tableau pile (prefer non-empty piles)
    const order = [...tab.keys()].filter((i) => !(srcType === "tab" && i === srcIndex)).sort((a, b) => (tab[a].length ? 0 : 1) - (tab[b].length ? 0 : 1));
    for (const i of order) {
      if (canTab(card, tab[i])) {
        if (card.r === 13 && srcType === "tab" && cardIndex === 0) continue; // pointless king move
        record();
        tab[i].push(...pile.splice(cardIndex));
        flip(srcType, srcIndex);
        A.sfx.tap();
        return true;
      }
    }
    A.sfx.blip();
    return false;
  }
  function flip(srcType, i) { if (srcType === "tab" && tab[i].length && !tab[i][tab[i].length - 1].up) tab[i][tab[i].length - 1].up = true; }

  function drawStock() {
    record();
    if (stock.length) { const c = stock.pop(); c.up = true; waste.push(c); }
    else { stock = waste.reverse().map((c) => ({ ...c, up: false })); waste = []; }
    A.sfx.tap();
    render();
  }

  function cardEl(c, extra = "") {
    if (!c.up) return h("div", { class: `sol-card back ${extra}` });
    return h("div", { class: `sol-card ${red(c) ? "red" : ""} ${extra}` }, h("span", { class: "c-tl", text: `${RANKS[c.r - 1]}${SUITS[c.s]}` }), h("span", { class: "c-mid", text: SUITS[c.s] }));
  }

  function render() {
    root.replaceChildren();
    const top = h("div", { class: "sol-top" });
    const st = h("div", { class: "sol-slot", role: "button", "aria-label": "Stock" });
    st.append(stock.length ? cardEl({ up: false }) : h("div", { class: "sol-card empty", text: "↻" }));
    st.addEventListener("click", () => { if (A.state === "play") drawStock(); });
    const wa = h("div", { class: "sol-slot" });
    if (waste.length) { const el = cardEl(waste[waste.length - 1]); el.addEventListener("click", () => { if (A.state === "play" && autoMove("waste", 0, waste.length - 1)) after(); }); wa.append(el); }
    top.append(st, wa, h("div", { class: "sol-gap" }));
    found.forEach((f, i) => {
      const slot = h("div", { class: "sol-slot" });
      slot.append(f.length ? cardEl(f[f.length - 1]) : h("div", { class: "sol-card empty", text: SUITS[i] }));
      if (f.length) slot.firstChild.addEventListener("click", () => { if (A.state === "play" && autoMove("found", i, f.length - 1)) after(); });
      top.append(slot);
    });
    const tb = h("div", { class: "sol-tab" });
    tab.forEach((pile, i) => {
      const col = h("div", { class: "sol-col" });
      if (!pile.length) col.append(h("div", { class: "sol-card empty" }));
      pile.forEach((c, k) => {
        const el = cardEl(c);
        el.style.top = `${pile.slice(0, k).reduce((y, x) => y + (x.up ? 26 : 12), 0)}px`;
        el.addEventListener("click", () => { if (A.state === "play" && autoMove("tab", i, k)) after(); });
        col.append(el);
      });
      tb.append(col);
    });
    const bar = h("div", { class: "dg-top", style: { marginTop: "10px", marginBottom: "0" } });
    const undo = h("button", { class: "gg-btn ghost", type: "button", text: "↶ Undo", style: { padding: "8px 16px", fontSize: ".85rem" } });
    undo.addEventListener("click", () => { if (A.state !== "play" || !history.length) return; ({ stock, waste, found, tab } = JSON.parse(history.pop())); moves++; A.setScore(moves); render(); });
    const autoBtn = h("button", { class: "gg-btn ghost", type: "button", text: "⚡ Auto-finish", style: { padding: "8px 16px", fontSize: ".85rem" } });
    autoBtn.addEventListener("click", autoFinish);
    bar.append(undo, autoBtn);
    root.append(top, tb, bar);
  }

  // Send every card that can go up to the foundations
  function autoFinish() {
    if (A.state !== "play") return;
    let movedAny = true;
    while (movedAny) {
      movedAny = false;
      if (waste.length && canFound(waste[waste.length - 1])) { record(); found[waste[waste.length - 1].s].push(waste.pop()); movedAny = true; }
      for (let i = 0; i < 7; i++) { const p = tab[i]; if (p.length && p[p.length - 1].up && canFound(p[p.length - 1])) { record(); found[p[p.length - 1].s].push(p.pop()); flip("tab", i); movedAny = true; } }
    }
    after();
  }

  function after() {
    render();
    if (found.every((f) => f.length === 13)) { A.info(""); A.over({ win: true, title: "You won Solitaire! 🎉", text: `${moves} moves in ${Math.floor(t)} seconds.` }); }
  }

  GG.start({
    dom: true,
    noPause: true,
    help: "Build each suit up from Ace to King on the four spots at the top. In the columns, stack cards downwards in alternating colours. Tap a card to move it to the best place; tap the deck to draw.",
    keys: "Tap cards to move them · tap the deck to draw",
    scoreLabel: "Moves",
    lowerIsBetter: true,
    reset(api) {
      A = api;
      moves = 0;
      t = 0;
      history = [];
      deal();
      root = h("div", { class: "sol" });
      api.el.replaceChildren(root);
      render();
    },
    update(dt, api) { t += dt; api.info(`⏱ ${Math.floor(t)}s`); }
  });
})();
