// Loads one built-in game, chosen by ?g=<id>, if it is in the catalog.
(function () {
  const id = new URLSearchParams(location.search).get("g") || "";
  const entry = (window.GG_BUILTIN || []).find((g) => g.id === id);
  if (!entry || !/^[a-zA-Z0-9]+$/.test(id)) {
    document.getElementById("stage").textContent = "Game not found.";
    return;
  }
  document.title = `${entry.title} | gg math`;
  const s = document.createElement("script");
  s.src = `/app/games/${id}.js`;
  document.body.append(s);
})();
