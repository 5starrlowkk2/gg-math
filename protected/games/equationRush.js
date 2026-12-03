// Equation Rush: answer as many math problems as you can in 60 seconds.
(function () {
  const { h } = GG;
  const TIME = 60;
  let A, timeLeft, streak, solved, q, locked, ui;

  function makeQ() {
    const lvl = Math.min(5, Math.floor(solved / 5));
    const ops = ["+", "−", "×", "÷"].slice(0, Math.min(4, 2 + Math.floor(lvl / 1.5)));
    const op = GG.pick(ops);
    const big = 10 + lvl * 8;
    let a, b, ans;
    if (op === "+") { a = GG.randi(2, big); b = GG.randi(2, big); ans = a + b; }
    else if (op === "−") { a = GG.randi(5, big + 10); b = GG.randi(1, a); ans = a - b; }
    else if (op === "×") { a = GG.randi(2, 6 + lvl); b = GG.randi(2, 12); ans = a * b; }
    else { b = GG.randi(2, 6 + lvl); ans = GG.randi(2, 12); a = b * ans; }
    let text = `${a} ${op} ${b}`;
    // Harder levels add a second step
    if (lvl >= 4 && Math.random() < 0.5) {
      const c = GG.randi(2, 9);
      if (Math.random() < 0.5) { text = `${text} + ${c}`; ans += c; }
      else if (ans > c) { text = `${text} − ${c}`; ans -= c; }
    }
    const opts = new Set([ans]);
    while (opts.size < 4) {
      const off = GG.pick([-10, -2, -1, 1, 2, 10, GG.randi(-6, 6)]) || 3;
      const v = ans + off;
      if (v >= 0) opts.add(v);
    }
    return { text, ans, opts: GG.shuffle([...opts]) };
  }

  function render() {
    ui.q.textContent = `${q.text} = ?`;
    ui.opts.replaceChildren(...q.opts.map((v, i) => {
      const b = h("button", { class: "gg-tile", type: "button" }, h("small", { text: String(i + 1) }), String(v));
      b.addEventListener("click", () => choose(i));
      return b;
    }));
  }

  function choose(i) {
    if (locked || A.state !== "play") return;
    const api = A;
    const btn = ui.opts.children[i];
    const v = q.opts[i];
    locked = true;
    if (v === q.ans) {
      streak++;
      solved++;
      const pts = 1 + Math.floor(streak / 5);
      api.add(pts);
      btn.classList.add("good");
      api.sfx.tone(600 + Math.min(streak, 12) * 30, 0.08, "triangle", 0.06);
      ui.status.textContent = streak >= 5 ? `🔥 Streak ${streak}! +${pts}` : "Correct!";
    } else {
      streak = 0;
      timeLeft -= 3;
      btn.classList.add("bad");
      [...ui.opts.children][q.opts.indexOf(q.ans)].classList.add("good");
      api.sfx.bad();
      ui.status.textContent = `${q.text} = ${q.ans}  (−3 seconds)`;
    }
    api.later(() => { locked = false; q = makeQ(); render(); }, v === q.ans ? 220 : 800);
  }

  GG.start({
    dom: true,
    help: "Solve as many problems as you can in 60 seconds. Answer 5 in a row for bonus points. A wrong answer costs 3 seconds.",
    keys: "Click an answer or press 1–4",
    scoreLabel: "Points",
    reset(api) {
      A = api;
      timeLeft = TIME;
      streak = 0;
      solved = 0;
      locked = false;
      const bar = h("div", { class: "eq-bar" }, h("div", { style: { width: "100%" } }));
      ui = { bar, q: h("div", { class: "eq-q" }), opts: h("div", { class: "eq-opts" }), status: h("div", { class: "dg-status" }) };
      api.el.replaceChildren(bar, ui.q, ui.opts, ui.status);
      q = makeQ();
      render();
    },
    onKey(code) {
      const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[code];
      if (n !== undefined) choose(n);
    },
    update(dt, api) {
      timeLeft -= dt;
      ui.bar.firstChild.style.width = `${Math.max(0, (timeLeft / TIME) * 100)}%`;
      api.info(`⏱ ${Math.max(0, Math.ceil(timeLeft))}s · ${solved} solved`);
      if (timeLeft <= 0) { api.info(""); api.over({ title: "Time's up!", text: `You solved ${solved} problem${solved === 1 ? "" : "s"}.` }); }
    }
  });
})();
