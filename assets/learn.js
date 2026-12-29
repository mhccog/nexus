(function () {
  "use strict";
  const N = window.Nexus;
  const tabsEl = document.getElementById("learn-tabs");
  const noteEl = document.getElementById("learn-note");
  const wrap = document.getElementById("learn");
  let data = null, tab = "all";

  const TABS = [["all", "All"], ["Code & tools", "Code & tools"], ["YouTube channels", "YouTube"], ["Podcasts", "Podcasts"], ["Interactive and data sites", "Interactive sites"], ["Newsletters, communities and X", "Newsletters & communities"]];

  function linkLabel(l, it) {
    if (/github\.com/.test(l.url)) return "GitHub ↗";
    if (it.links.length > 1) return "Website ↗";
    return l.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") + " ↗";
  }
  const has = (v) => v && v !== "–" && v !== "-";

  function repoCard(it) {
    const flags = has(it.flags) ? `<span class="flag ${/DEAD|licence|Quiet|Small/i.test(it.flags) ? "warn" : ""}">${N.esc(it.flags)}</span>` : "";
    return `<article class="res"><h4>${N.esc(it.name)}${it.note_name ? ` <small>${N.esc(it.note_name)}</small>` : ""}</h4>
      <div class="links">${it.links.map((l) => `<a href="${N.esc(l.url)}" target="_blank" rel="noopener">${N.esc(linkLabel(l, it))}</a>`).join("")}</div>
      ${it.best_for ? `<p class="bf">${N.md(it.best_for)}</p>` : ""}
      <div class="facts">${it.stars ? `<span class="badge">★ ${N.esc(it.stars)} stars</span>` : ""}${it.last_push ? `<span class="badge">Last push ${N.esc(it.last_push)}</span>` : ""}${it.licence ? `<span class="badge">${N.esc(it.licence)}</span>` : ""}${flags}</div></article>`;
  }
  function socialCard(it) {
    const watch = has(it.watch_out) ? `<div class="facts"><span class="flag warn">Watch out: ${N.esc(it.watch_out)}</span></div>` : "";
    return `<article class="res"><h4>${N.esc(it.name)}</h4>
      <div class="links">${it.links.length ? it.links.map((l) => `<a href="${N.esc(l.url)}" target="_blank" rel="noopener">${N.esc(linkLabel(l, it))}</a>`).join("") : `<span class="none">${N.esc(it.link_text)}</span>`}</div>
      ${it.best_for ? `<p class="bf">${N.md(it.best_for)}</p>` : ""}
      ${it.note ? `<p class="bf">${N.md(it.note)}</p>` : ""}${watch}</article>`;
  }


  const TILE_ICON = {
    "Code & tools": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13 6l-2 12"/></svg>',
    "YouTube channels": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="3"/><path d="m10.5 9.5 4.5 2.5-4.5 2.5z"/></svg>',
    "Podcasts": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/></svg>',
    "Interactive and data sites": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="6" cy="7" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="12" cy="17" r="2"/><path d="M8 8.5 10.5 15M16 8.5 13.5 15M8 7h8"/></svg>',
    "Newsletters, communities and X": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="8" cy="9" r="2.5"/><circle cx="16" cy="9" r="2.5"/><path d="M4 19a4 4 0 0 1 8 0M12 19a4 4 0 0 1 8 0"/></svg>'
  };
  function renderTiles() {
    const el = document.getElementById("learn-tiles");
    if (!el) return;
    const kinds = TABS.filter(([k]) => k !== "all");
    el.innerHTML = kinds.map(([k, label]) => {
      const n = k === "Code & tools" ? data.groups.filter((g) => g.kind === "repo").reduce((a, g) => a + g.items.length, 0) : data.groups.filter((g) => g.tab === k).reduce((a, g) => a + g.items.length, 0);
      return `<button type="button" class="learn-tile" data-tile="${N.esc(k)}" aria-pressed="${tab === k}"><span class="li">${TILE_ICON[k] || ""}</span><b>${N.esc(label)}</b><span>${n} picks</span></button>`;
    }).join("");
  }

  function render() {
    renderTiles();
    tabsEl.innerHTML = TABS.map(([k, label]) => `<button class="pill" role="tab" type="button" data-tab="${N.esc(k)}" aria-selected="${tab === k}">${label}</button>`).join("");
    const groups = data.groups.filter((g) => tab === "all" || g.tab === tab);
    const showRepos = tab === "all" || tab === "Code & tools";
    const showSocial = tab === "all" || (tab !== "Code & tools");
    noteEl.innerHTML = [showRepos ? `<b>Code & tools:</b> ${N.md(data.repos.point)} ${N.md(data.repos.note)}` : "", showSocial ? `<b>Channels & sites:</b> ${N.md(data.social.point)} ${N.md(data.social.note)}` : ""].filter(Boolean).join("<br>");
    wrap.innerHTML = groups.map((g) => `<section class="res-group" data-group="${N.esc(g.id)}"><h2 class="sec-title" style="font-size:21px">${N.esc(g.title)} <span class="badge">${g.items.length}</span></h2>
      ${g.point ? `<p class="sec-sub"><b>The point:</b> ${N.md(g.point)}</p>` : ""}
      <div class="res-list">${g.items.map(g.kind === "repo" ? repoCard : socialCard).join("")}</div>
      ${g.say_better ? N.sayBox(g.say_better) : ""}
      ${g.what_to_do ? `<p class="todo"><b>What to do with it:</b> ${N.md(g.what_to_do)}</p>` : ""}</section>`).join("");
    const words = tab === "Code & tools" ? data.repos.words : tab === "all" ? data.social.words.concat(data.repos.words.filter((w) => !data.social.words.some((x) => x.term === w.term))) : data.social.words;
    document.getElementById("learn-words").innerHTML = N.wordsList(words);
  }

  document.getElementById("learn-tiles").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tile]"); if (!b) return;
    tab = tab === b.dataset.tile ? "all" : b.dataset.tile;
    history.replaceState(null, "", tab === "all" ? location.pathname : "#" + encodeURIComponent(tab));
    render();
    document.getElementById("learn").scrollIntoView({ block: "start", behavior: "smooth" });
  });
  tabsEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    tab = b.dataset.tab; history.replaceState(null, "", tab === "all" ? location.pathname : "#" + encodeURIComponent(tab)); render();
  });

  N.load("resources").then((r) => {
    data = r;
    const h = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (TABS.some(([k]) => k === h)) tab = h;
    render();
  }).catch((e) => N.fail(wrap, e));
})();
