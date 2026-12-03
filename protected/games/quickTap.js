// Quick Tap: test your reaction time over 5 rounds.
(function () {
  const { h } = GG;
  const ROUNDS = 5;
  let A, pad, dots, phase, times, goAt, waitT;

  function setPad(cls, text, sub) {
    pad.className = `qt-pad ${cls}`;
    pad.replaceChildren(h("div", {}, text, sub ? h("small", { text: sub }) : null));
  }

  function nextRound() {
    phase = "wait";
    setPad("qt-wait", "Wait for green…", `Round ${times.length + 1} of ${ROUNDS}`);
    clearTimeout(waitT);
    waitT = A.later(() => {
      if (A.state !== "play") return;
      phase = "go";
      goAt = performance.now();
      setPad("qt-go", "TAP!", "");
      A.sfx.tone(880, 0.06, "square", 0.04);
    }, GG.rand(1200, 3200));
  }

  function tap() {
    if (A.state !== "play") return;
    if (phase === "wait") {
      clearTimeout(waitT);
      phase = "early";
      A.sfx.bad();
      setPad("qt-idle", "Too soon!", "Tap to try this round again");
      return;
    }
    if (phase === "early" || phase === "result") { nextRound(); return; }
    if (phase === "go") {
      const ms = Math.round(performance.now() - goAt);
      times.push(ms);
      dots.children[times.length - 1].classList.add("done");
      A.sfx.point();
      if (times.length === ROUNDS) {
        const avg = Math.round(times.reduce((a, b) => a + b, 0) / ROUNDS);
        A.setScore(avg);
        A.info("");
        const verdict = avg < 230 ? "Lightning fast! ⚡" : avg < 300 ? "Sharp reflexes." : avg < 380 ? "Solid — keep practising." : "Warm up and try again!";
        A.over({ win: true, title: "Your average", text: `${verdict} Rounds: ${times.join(", ")} ms.` });
        return;
      }
      phase = "result";
      setPad("qt-idle", `${ms} ms`, "Tap for the next round");
    }
  }

  GG.start({
    dom: true,
    noPause: true,
    help: "When the pad turns green, tap as fast as you can. Tap too early and you redo the round. Your score is your average over 5 rounds — lower is better.",
    keys: "Click, tap or press Space",
    scoreLabel: "Average",
    lowerIsBetter: true,
    formatScore: (n) => `${n} ms`,
    reset(api) {
      A = api;
      times = [];
      phase = "idle";
      pad = h("button", { class: "qt-pad qt-idle", type: "button" });
      pad.addEventListener("pointerdown", (e) => { e.preventDefault(); tap(); });
      dots = h("div", { class: "qt-dots" }, ...Array.from({ length: ROUNDS }, () => h("span")));
      api.el.replaceChildren(pad, dots);
      setPad("qt-idle", "Get ready", "");
    },
    onStart() { nextRound(); },
    onKey(code) { if (code === "Space" || code === "Enter") tap(); }
  });
})();
