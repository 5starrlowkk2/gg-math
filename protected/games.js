// gg math game library: catalog, search, categories, recent games and player.

// GameDistribution games get the current page as their referrer.
function gameDistributionUrl(gameId) {
  const url = new URL(`https://html5.gamedistribution.com/${gameId}/`);
  url.searchParams.set("gd_sdk_referrer_url", window.location.href);
  return url.toString();
}

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "arcade", label: "Arcade" },
  { id: "action", label: "Action" },
  { id: "puzzle", label: "Puzzle" },
  { id: "racing", label: "Racing" },
  { id: "sports", label: "Sports" },
  { id: "math", label: "Math & Brain" },
  { id: "board", label: "Board & 2 Player" }
];

// Built-in games run from /app/play.html. Embedded games load from their publisher.
// To add a game: add an entry here (and, for a built-in one, a file in /protected/games).
const GAMES = [
  // Embedded from publishers
  { id: "moto", title: "Moto X3M", emoji: "🏍️", cat: "racing", desc: "Race through stunt-filled motorcycle courses.", tags: "bike motorcycle stunt", art: "linear-gradient(135deg,#ff9a3c,#ff4f6d)", url: () => gameDistributionUrl("5b0abd4c0faa4f5eb190a9a16d5a1b4c") },
  { id: "slope", title: "Slope", emoji: "🔵", cat: "arcade", desc: "Roll down an endless neon track.", tags: "ball runner 3d", art: "linear-gradient(135deg,#1fd1a5,#0b6e4f)", url: () => "https://gamezipper.com/slope/?utm_source=embed" },
  { id: "basketball", title: "Basketball Stars", emoji: "🏀", cat: "sports", desc: "Compete in fast basketball matches.", tags: "basketball hoops 2 player", art: "linear-gradient(135deg,#ff8a3d,#b8410f)", url: () => gameDistributionUrl("69d78d071f704fa183d75b4114ae40ec") },
  { id: "vex", title: "Vex X3M", emoji: "🚵", cat: "racing", desc: "Ride a stunt bike through trap-filled courses.", tags: "vex bike stunt stickman", art: "linear-gradient(135deg,#8e7dff,#3c2f9e)", url: () => gameDistributionUrl("0a3c55fe33ba415f9b761b5831e75b27") },
  { id: "snowRider", title: "Snow Rider 3D", emoji: "❄️", cat: "racing", desc: "Sled down snowy slopes and dodge obstacles.", tags: "sled snow winter 3d", art: "linear-gradient(135deg,#8fd3ff,#3a7bd5)", url: () => gameDistributionUrl("3b79a8537ebc414fb4f9672a9b8c68c8") }
];

// Built-in games (registered by window.GG_BUILTIN in builtins.js, loaded below).
for (const g of window.GG_BUILTIN || []) {
  GAMES.push({ ...g, isNew: true, url: () => `/app/play.html?g=${encodeURIComponent(g.id)}` });
}

const byId = Object.fromEntries(GAMES.map((g) => [g.id, g]));

// ---------- DOM ----------
const grid = document.querySelector("#game-grid");
const recentGrid = document.querySelector("#recent-grid");
const recentSection = document.querySelector("#recent-section");
const searchInput = document.querySelector("#game-search");
const filtersEl = document.querySelector("#game-filters");
const noResults = document.querySelector("#no-results");
const gridTitle = document.querySelector("#grid-title");
const gridCount = document.querySelector("#grid-count");
document.querySelector("#library-count").textContent =
  `${GAMES.length} games to play right here. Search or pick a category.`;

let activeFilter = "all";

function card(game) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "game-card glass";
  el.dataset.game = game.id;
  el.setAttribute("aria-label", `Play ${game.title}`);

  const art = document.createElement("div");
  art.className = "game-art";
  art.style.setProperty("--art", game.art);
  if (game.isNew) {
    const badge = document.createElement("span");
    badge.className = "badge new";
    badge.textContent = "gg original";
    art.append(badge);
  }
  const emoji = document.createElement("span");
  emoji.className = "emoji";
  emoji.textContent = game.emoji;
  art.append(emoji);

  const info = document.createElement("div");
  info.className = "game-info";
  const h3 = document.createElement("h3");
  h3.textContent = game.title;
  const p = document.createElement("p");
  p.textContent = game.desc;
  info.append(h3, p);

  el.append(art, info);
  el.addEventListener("click", () => openGame(game.id));
  return el;
}

function renderFilters() {
  filtersEl.replaceChildren();
  for (const c of CATEGORIES) {
    const n = c.id === "all" ? GAMES.length : GAMES.filter((g) => g.cat === c.id).length;
    if (n === 0) continue;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.dataset.filter = c.id;
    b.setAttribute("aria-pressed", String(c.id === activeFilter));
    b.textContent = c.label;
    const count = document.createElement("span");
    count.className = "count";
    count.textContent = n;
    b.append(count);
    b.addEventListener("click", () => {
      activeFilter = c.id;
      renderFilters();
      renderGrid();
    });
    filtersEl.append(b);
  }
}

function renderGrid() {
  const q = searchInput.value.toLowerCase().trim();
  const list = GAMES.filter((g) => {
    const inCat = activeFilter === "all" || g.cat === activeFilter;
    const hay = `${g.title} ${g.tags} ${g.desc} ${g.cat}`.toLowerCase();
    return inCat && (!q || q.split(/\s+/).every((w) => hay.includes(w)));
  });
  grid.replaceChildren(...list.map(card));
  noResults.hidden = list.length !== 0;
  const cat = CATEGORIES.find((c) => c.id === activeFilter);
  gridTitle.textContent = q ? `Results for “${searchInput.value.trim()}”` : activeFilter === "all" ? "All games" : cat.label;
  gridCount.textContent = `${list.length} game${list.length === 1 ? "" : "s"}`;
  renderRecent(q);
}

// ---------- Recently played ----------
const RECENT_KEY = "ggmath.recent";
function getRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").filter((id) => byId[id]);
  } catch {
    return [];
  }
}
function addRecent(id) {
  const list = [id, ...getRecent().filter((x) => x !== id)].slice(0, 6);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch { /* storage full or blocked */ }
}
function renderRecent(q) {
  const recent = getRecent();
  const show = !q && activeFilter === "all" && recent.length > 0;
  recentSection.hidden = !show;
  if (show) recentGrid.replaceChildren(...recent.map((id) => card(byId[id])));
}

searchInput.addEventListener("input", renderGrid);

// ---------- Player ----------
const player = document.querySelector("#game-player");
const frame = document.querySelector("#game-frame");
const playerTitle = document.querySelector("#player-title");
const frameContainer = document.querySelector(".game-frame-container");
let current = null;
let lastFocus = null;

function openGame(id) {
  const game = byId[id];
  if (!game) return;
  current = game;
  lastFocus = document.activeElement;
  playerTitle.textContent = game.title;
  frame.src = game.url();
  player.hidden = false;
  document.body.classList.add("no-scroll");
  addRecent(id);
  history.replaceState(null, "", `#${id}`);
  frame.focus();
}

function closeGame() {
  if (player.hidden) return;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  frame.src = "about:blank";
  player.hidden = true;
  current = null;
  document.body.classList.remove("no-scroll");
  history.replaceState(null, "", location.pathname);
  renderRecent(searchInput.value.trim());
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}

document.querySelector("#close-game").addEventListener("click", closeGame);
document.querySelector("#reload-game").addEventListener("click", () => {
  if (current) frame.src = current.url();
  frame.focus();
});
document.querySelector("#fullscreen-game").addEventListener("click", () => {
  if (frameContainer.requestFullscreen) frameContainer.requestFullscreen().catch(() => {});
  frame.focus();
});
player.addEventListener("click", (e) => { if (e.target === player) closeGame(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !document.fullscreenElement) closeGame();
});
// Built-in games ask to close themselves (Esc inside the game frame).
window.addEventListener("message", (e) => {
  if (e.origin === location.origin && e.data === "gg:close") closeGame();
});

renderFilters();
renderGrid();

// Open a game straight from a link like /games#snake
const fromHash = decodeURIComponent(location.hash.slice(1));
if (byId[fromHash]) openGame(fromHash);
