// gg math game kit: shared engine for the built-in games.
// A game calls GG.start({...}) with its hooks; the kit handles the canvas,
// scaling, input, game loop, HUD, start/pause/game-over screens, best scores
// and simple sound effects.
(function () {
  "use strict";

  const stage = document.getElementById("stage");
  const gameId = new URLSearchParams(location.search).get("g") || "game";
  const meta = (window.GG_BUILTIN || []).find((g) => g.id === gameId) || {};

  // ---------- Storage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* blocked */ } }
  };

  // ---------- Sound ----------
  let actx = null;
  let muted = store.get("ggmath.muted", false);
  function tone(freq = 440, dur = 0.08, type = "sine", vol = 0.07, slide = 0, delay = 0) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const t = actx.currentTime + delay;
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch { /* audio unavailable */ }
  }
  const sfx = {
    tone,
    blip: () => tone(620, 0.05, "square", 0.035),
    tap: () => tone(420, 0.04, "triangle", 0.05),
    point: () => tone(880, 0.09, "triangle", 0.06, 280),
    hit: () => tone(200, 0.16, "sawtooth", 0.05, -120),
    bad: () => tone(150, 0.22, "square", 0.04, -60),
    over: () => { tone(420, 0.18, "triangle", 0.07, -150); tone(300, 0.3, "triangle", 0.07, -150, 0.16); },
    win: () => { tone(523, 0.12, "triangle"); tone(659, 0.12, "triangle", 0.07, 0, 0.11); tone(784, 0.25, "triangle", 0.07, 0, 0.22); }
  };

  // ---------- DOM helpers ----------
  function h(tag, props = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "style") Object.assign(el.style, v);
      else el.setAttribute(k, v);
    }
    for (const kid of kids) if (kid != null) el.append(kid);
    return el;
  }

  // ---------- HUD ----------
  const hud = h("div", { class: "gg-hud" });
  const scorePill = h("div", { class: "gg-pill" });
  const bestPill = h("div", { class: "gg-pill muted" });
  const infoPill = h("div", { class: "gg-pill muted" });
  infoPill.hidden = true;
  const muteBtn = h("button", { class: "gg-pill", type: "button", "aria-label": "Toggle sound" });
  const pauseBtn = h("button", { class: "gg-pill", type: "button", "aria-label": "Pause", text: "❚❚" });
  hud.append(scorePill, bestPill, infoPill, h("div", { class: "spacer" }), pauseBtn, muteBtn);
  document.body.append(hud);
  function paintMute() { muteBtn.textContent = muted ? "🔇" : "🔊"; }
  paintMute();
  muteBtn.addEventListener("click", () => { muted = !muted; store.set("ggmath.muted", muted); paintMute(); muteBtn.blur(); });

  // ---------- Overlay ----------
  const overlay = h("div", { class: "gg-overlay" });
  document.body.append(overlay);
  let primaryAction = null;
  function showOverlay({ icon, title, text, big, best, buttons = [], keys }) {
    const card = h("div", { class: "gg-card", role: "dialog", "aria-live": "polite" });
    if (icon) card.append(h("div", { class: "icon", text: icon }));
    if (title) card.append(h("h1", { text: title }));
    if (big != null) card.append(h("div", { class: "big", text: big }));
    if (text) card.append(h("p", { text }));
    if (best) card.append(h("div", { class: "best", text: best }));
    const row = h("div", { class: "gg-row" });
    primaryAction = null;
    buttons.forEach((b, i) => {
      const btn = h("button", { class: `gg-btn${i ? " ghost" : ""}`, type: "button", text: b.label });
      btn.addEventListener("click", (e) => { e.stopPropagation(); b.onClick(); });
      if (i === 0) primaryAction = b.onClick;
      row.append(btn);
    });
    card.append(row);
    if (keys) card.append(h("div", { class: "gg-keys", text: keys }));
    overlay.replaceChildren(card);
    overlay.hidden = false;
    const first = row.querySelector("button");
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 30);
  }
  function hideOverlay() { overlay.hidden = true; overlay.replaceChildren(); primaryAction = null; }

  // ---------- Public kit ----------
  const GG = (window.GG = { sfx, store, h, meta });

  GG.rand = (a, b) => a + Math.random() * (b - a);
  GG.randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  GG.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  GG.shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  GG.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  GG.rrect = (ctx, x, y, w, hgt, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, hgt, r) : ctx.rect(x, y, w, hgt); };
  // Glossy "glass" block used by several canvas games.
  GG.glassRect = (ctx, x, y, w, hgt, r, color) => {
    ctx.save();
    GG.rrect(ctx, x, y, w, hgt, r);
    ctx.fillStyle = color;
    ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + hgt);
    g.addColorStop(0, "rgba(255,255,255,0.55)");
    g.addColorStop(0.45, "rgba(255,255,255,0.08)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  };

  GG.start = function (opts) {
    const id = gameId;
    const title = opts.title || meta.title || "Game";
    const icon = opts.icon || meta.emoji || "🎮";
    const lower = !!opts.lowerIsBetter;
    const bestKey = `ggmath.best.${id}`;
    const fmt = opts.formatScore || ((n) => String(n));
    const label = opts.scoreLabel || "Score";

    const api = {
      W: opts.W || 0,
      H: opts.H || 0,
      ctx: null,
      canvas: null,
      el: null,
      keys: new Set(),
      pointer: { x: 0, y: 0, down: false },
      score: 0,
      state: "menu",
      time: 0,
      sfx,
      timers: [],
      setScore(n) { api.score = n; paintScore(); },
      add(n = 1) { api.score += n; paintScore(); },
      info(text) { infoPill.hidden = !text; infoPill.textContent = text || ""; },
      every(fn, ms) { const t = setInterval(() => { if (api.state === "play") fn(); }, ms); api.timers.push(t); return t; },
      later(fn, ms) { const t = setTimeout(fn, ms); api.timers.push(t); return t; },
      over: (o) => endGame(o || {}),
      restart: () => startGame(),
      best: () => store.get(bestKey, null)
    };

    function clearTimers() { api.timers.forEach((t) => { clearInterval(t); clearTimeout(t); }); api.timers = []; }
    function bestText() {
      const b = api.best();
      return b == null ? "No best yet" : `Best: ${fmt(b)}`;
    }
    function paintScore() {
      scorePill.textContent = `${label}: ${fmt(api.score)}`;
      bestPill.textContent = bestText();
    }

    // Canvas or DOM panel
    if (opts.dom) {
      api.el = h("div", { class: "gg-panel" });
      stage.append(api.el);
    } else {
      const cv = h("canvas", { class: "gg-canvas", "aria-label": title, role: "img" });
      stage.append(cv);
      api.canvas = cv;
      api.ctx = cv.getContext("2d");
      const fit = () => {
        const r = stage.getBoundingClientRect();
        const cs = getComputedStyle(stage);
        const aw = r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const ah = r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        const s = Math.max(0.1, Math.min(aw / api.W, ah / api.H));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.style.width = `${Math.floor(api.W * s)}px`;
        cv.style.height = `${Math.floor(api.H * s)}px`;
        cv.width = Math.floor(api.W * s * dpr);
        cv.height = Math.floor(api.H * s * dpr);
        api.ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
      };
      fit();
      window.addEventListener("resize", fit);

      const toLocal = (e) => {
        const r = cv.getBoundingClientRect();
        return { x: ((e.clientX - r.left) / r.width) * api.W, y: ((e.clientY - r.top) / r.height) * api.H };
      };
      cv.addEventListener("pointerdown", (e) => {
        const p = toLocal(e);
        Object.assign(api.pointer, p, { down: true });
        try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        if (api.state === "play" && opts.onPointerDown) opts.onPointerDown(p.x, p.y, api, e);
      });
      cv.addEventListener("pointermove", (e) => {
        const p = toLocal(e);
        Object.assign(api.pointer, p);
        if (api.state === "play" && opts.onPointerMove) opts.onPointerMove(p.x, p.y, api, e);
      });
      const up = (e) => {
        const p = toLocal(e);
        Object.assign(api.pointer, p, { down: false });
        if (api.state === "play" && opts.onPointerUp) opts.onPointerUp(p.x, p.y, api, e);
      };
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", up);
      cv.addEventListener("contextmenu", (e) => e.preventDefault());
    }

    // Keyboard
    const GAME_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "KeyW", "KeyA", "KeyS", "KeyD"]);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (window.parent !== window) window.parent.postMessage("gg:close", location.origin);
        return;
      }
      if (!overlay.hidden) {
        if ((e.code === "Enter" || e.code === "Space") && primaryAction && document.activeElement?.tagName !== "BUTTON") {
          e.preventDefault();
          primaryAction();
        }
        return;
      }
      if (e.code === "KeyP" && !opts.noPause) { pause(); return; }
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (api.state !== "play") return;
      const first = !api.keys.has(e.code);
      api.keys.add(e.code);
      if (opts.onKey && (first || opts.keyRepeat)) opts.onKey(e.code, api, e);
    });
    window.addEventListener("keyup", (e) => {
      api.keys.delete(e.code);
      if (api.state === "play" && opts.onKeyUp) opts.onKeyUp(e.code, api, e);
    });
    window.addEventListener("blur", () => { api.keys.clear(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
    pauseBtn.addEventListener("click", () => { pauseBtn.blur(); pause(); });
    pauseBtn.hidden = !!opts.noPause;
    bestPill.hidden = !!opts.hideBest;

    function startGame() {
      hideOverlay();
      clearTimers();
      api.keys.clear();
      api.score = 0;
      api.time = 0;
      api.info("");
      opts.reset(api);
      paintScore();
      api.state = "play";
      last = performance.now();
      sfx.tap();
      if (opts.onStart) opts.onStart(api);
    }
    function pause() {
      if (api.state !== "play") return;
      api.state = "paused";
      showOverlay({ icon: "⏸", title: "Paused", buttons: [{ label: "Resume", onClick: resume }, { label: "Restart", onClick: startGame }], keys: "Space to resume" });
    }
    function resume() { hideOverlay(); api.state = "play"; last = performance.now(); }

    function endGame({ title: t, text, win = false, noScore = false }) {
      if (api.state !== "play") return;
      api.state = "over";
      clearTimers();
      let isBest = false;
      // Time-based games ("lower is better") only record a best on a win.
      const counts = !noScore && api.score > 0 && (lower ? win : true);
      if (counts) {
        const b = api.best();
        if (b == null || (lower ? api.score < b : api.score > b)) {
          store.set(bestKey, api.score);
          isBest = b != null;
        }
      }
      paintScore();
      win ? sfx.win() : sfx.over();
      setTimeout(() => {
        showOverlay({
          icon: win ? "🏆" : icon,
          title: t || (win ? "You win!" : "Game over"),
          big: noScore ? null : fmt(api.score),
          text: isBest ? "New best score! ✨" : text,
          best: noScore ? null : bestText(),
          buttons: startButtons("Play again"),
          keys: "Space to play again · Esc to close"
        });
      }, 450);
    }

    // Start buttons: one "Play" button, or one button per mode (e.g. 1 Player / 2 Players).
    function startButtons(label) {
      if (!opts.modes) return [{ label, onClick: startGame }];
      return opts.modes.map((m) => ({ label: m.label, onClick: () => { m.pick(api); startGame(); } }));
    }

    // Main loop (canvas games only)
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (api.state === "play") {
        api.time += dt;
        if (opts.update) opts.update(dt, api);
      }
      if (api.ctx && opts.draw) {
        api.ctx.clearRect(0, 0, api.W, api.H);
        opts.draw(api.ctx, api);
      }
      requestAnimationFrame(frame);
    }

    // First frame behind the menu, then the start screen.
    opts.reset(api);
    paintScore();
    requestAnimationFrame(frame);
    showOverlay({
      icon,
      title,
      text: opts.help || meta.desc,
      best: bestText(),
      buttons: startButtons("Play"),
      keys: opts.keys
    });
    return api;
  };
})();
