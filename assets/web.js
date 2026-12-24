(function () {
  "use strict";
  const N = window.Nexus;
  const statusEl = document.getElementById("web-status");
  const qEl = document.getElementById("web-q");
  const sheet = document.getElementById("sheet");
  const sheetBody = document.getElementById("sheet-body");
  let cy = null, chains = [], models = [], view = "all", labelZoom = 1;
  const chainById = {}, modelById = {};

  function buildElements() {
    const els = [];
    N.DOMAINS.forEach((d) => els.push({ data: { id: "domain:" + d, label: d, kind: "domain", color: N.domainColor(d) } }));
    chains.forEach((c) => {
      els.push({ data: { id: "chain:" + c.id, label: c.title, kind: "chain" } });
      c.domains.forEach((d) => els.push({ data: { id: `e:${c.id}:${d}`, source: "chain:" + c.id, target: "domain:" + d, kind: "dc" } }));
      c.shared_models.forEach((m) => { if (modelById[m]) els.push({ data: { id: `e:${c.id}:${m}`, source: "chain:" + c.id, target: "model:" + m, kind: "cm" } }); });
    });
    models.forEach((m) => els.push({ data: { id: "model:" + m.id, label: m.name, kind: "model" } }));
    return els;
  }

  const style = [
    { selector: "node", style: { "label": "data(label)", "font-family": '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif', "font-size": 10, "color": "#3F4759", "text-wrap": "wrap", "text-max-width": 90, "text-valign": "bottom", "text-margin-y": 5, "overlay-opacity": 0, "transition-property": "opacity", "transition-duration": "0.15s" } },
    { selector: 'node[kind = "domain"]', style: { "shape": "round-diamond", "width": 34, "height": 34, "background-color": "data(color)", "border-width": 3, "border-color": "#FFFFFF", "font-size": 12, "font-weight": 700, "color": "#0F172A", "z-index": 10 } },
    { selector: 'node[kind = "chain"]', style: { "shape": "ellipse", "width": 20, "height": 20, "background-color": "#FFFFFF", "border-width": 3, "border-color": "#4F46E5", "text-opacity": 0 } },
    { selector: 'node[kind = "chain"].lbl, node[kind = "chain"].hit, node[kind = "chain"].selected-node', style: { "text-opacity": 1, "z-index": 20, "text-background-color": "#FFFFFF", "text-background-opacity": 0.88, "text-background-padding": 2, "text-background-shape": "roundrectangle" } },
    { selector: 'node[kind = "model"]', style: { "shape": "round-rectangle", "width": 22, "height": 22, "background-color": "#F59E0B", "border-width": 3, "border-color": "#FFFFFF", "font-weight": 600, "color": "#92400E" } },
    { selector: "edge", style: { "width": 1.2, "line-color": "#C7D2FE", "curve-style": "haystack", "haystack-radius": 0, "opacity": 0.9 } },
    { selector: 'edge[kind = "cm"]', style: { "line-color": "#FDE68A" } },
    { selector: ".faded", style: { "opacity": 0.12 } },
    { selector: "node.hit", style: { "border-color": "#4338CA", "border-width": 4 } },
    { selector: "node.selected-node", style: { "border-color": "#0F172A", "border-width": 4 } },
    { selector: "edge.near", style: { "line-color": "#4F46E5", "width": 2.4, "opacity": 1 } }
  ];

  // Deterministic "web" layout: domains on an inner ring, chains around the domains they touch,
  // models on an outer ring. Positions are computed once, so view filters keep nodes in place.
  function computePositions() {
    const pos = {};
    const n = N.DOMAINS.length;
    const DR = 190, CR = 350, MR = 520;
    const ang = {};
    N.DOMAINS.forEach((d, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      ang[d] = a;
      pos["domain:" + d] = { x: DR * Math.cos(a), y: DR * Math.sin(a) };
    });
    const items = chains.map((c) => {
      let sx = 0, sy = 0;
      c.domains.forEach((d) => { sx += Math.cos(ang[d]); sy += Math.sin(ang[d]); });
      const a = Math.atan2(sy, sx);
      const spread = Math.hypot(sx, sy) / c.domains.length;
      return { c, a, r: CR - 50 * (1 - spread) };
    }).sort((p, q) => p.a - q.a);
    const m = items.length;
    const base = m ? items[0].a : 0;
    items.forEach((it, i) => {
      const even = base + (i * 2 * Math.PI) / m;
      const a = it.a * 0.4 + even * 0.6;
      const r = it.r + (i % 2 ? 36 : -24);
      pos["chain:" + it.c.id] = { x: r * Math.cos(a), y: r * Math.sin(a), a };
    });
    const used = [], unused = [];
    models.forEach((mo) => {
      const cs = items.filter((it) => it.c.shared_models.includes(mo.id));
      if (!cs.length) { unused.push(mo); return; }
      let sx = 0, sy = 0;
      cs.forEach((it) => { const p = pos["chain:" + it.c.id]; sx += Math.cos(p.a); sy += Math.sin(p.a); });
      used.push({ mo, a: Math.atan2(sy, sx) });
    });
    used.sort((p, q) => p.a - q.a);
    const start = used.length ? used[0].a : 0;
    used.forEach((u, i) => {
      const even = start + (i * 2 * Math.PI) / used.length;
      const a = u.a * 0.35 + even * 0.65;
      const r = MR + (i % 2 ? 44 : 0);
      pos["model:" + u.mo.id] = { x: r * Math.cos(a), y: r * Math.sin(a), a };
    });
    if (unused.length) {
      const as = used.map((u) => u.a).sort((x, y) => x - y);
      let gap = 2 * Math.PI, g0 = 0;
      if (as.length > 1) as.forEach((a, i) => { const b = i + 1 < as.length ? as[i + 1] : as[0] + 2 * Math.PI; if (b - a > gap) { gap = b - a; g0 = a; } });
      unused.forEach((mo, j) => { const a = g0 + (gap * (j + 1)) / (unused.length + 1); pos["model:" + mo.id] = { x: (MR + 22) * Math.cos(a), y: (MR + 22) * Math.sin(a) }; });
    }
    return pos;
  }

  function updateLabels() {
    const show = view !== "all" || cy.zoom() >= labelZoom * 1.6;
    cy.nodes('[kind = "chain"]').toggleClass("lbl", show);
  };

  let positions = null;
  function applyLayout() {
    if (!cy) return;
    if (!positions) positions = computePositions();
    cy.layout({ name: "preset", positions: (node) => positions[node.id()] || { x: 0, y: 0 }, fit: true, padding: 24, animate: false }).run();
  }

  function applyView() {
    if (!cy) return;
    cy.batch(() => {
      cy.elements().removeClass("hidden-view");
      if (view === "dc") { cy.nodes('[kind = "model"]').style("display", "none"); cy.edges('[kind = "cm"]').style("display", "none"); cy.nodes('[kind != "model"]').style("display", "element"); cy.edges('[kind = "dc"]').style("display", "element"); }
      else if (view === "cm") { cy.nodes('[kind = "domain"]').style("display", "none"); cy.edges('[kind = "dc"]').style("display", "none"); cy.nodes('[kind != "domain"]').style("display", "element"); cy.edges('[kind = "cm"]').style("display", "element"); }
      else { cy.elements().style("display", "element"); }
    });
    applySearch();
    const vis = cy.nodes(":visible");
    statusEl.textContent = `${vis.filter('[kind = "domain"]').length} domains · ${vis.filter('[kind = "chain"]').length} chains · ${vis.filter('[kind = "model"]').length} models · ${cy.edges(":visible").length} links`;
    renderNodeList();
    updateLabels();
  }

  function applySearch() {
    if (!cy) return;
    const q = qEl.value.trim().toLowerCase();
    cy.batch(() => {
      cy.elements().removeClass("faded hit");
      if (!q) return;
      const hits = cy.nodes(":visible").filter((n) => n.data("label").toLowerCase().includes(q));
      const keep = hits.union(hits.neighborhood());
      cy.elements(":visible").difference(keep).addClass("faded");
      hits.addClass("hit");
    });
  }

  function fit(relayout) {
    if (!cy) return;
    if (relayout) { applyLayout(); }
    cy.fit(cy.elements(":visible"), 24);
  }

  // ---- detail sheet ----
  function openSheet(node) {
    const kind = node.data("kind");
    cy.nodes().removeClass("selected-node"); cy.edges().removeClass("near");
    node.addClass("selected-node"); node.connectedEdges(":visible").addClass("near");
    let html = "";
    if (kind === "chain") {
      const c = chainById[node.id().slice(6)];
      const mods = c.shared_models.filter((m) => modelById[m]).map((m) => `<a class="mchip" href="./models.html#${encodeURIComponent(m)}">${N.esc(modelById[m].name)}</a>`).join("");
      html = `<div class="kind">Chain</div><h2 id="sheet-title">${N.esc(c.title)}</h2>
        <p>${N.esc(c.trigger)}</p>
        <div class="evidence-line" style="margin-top:8px">${c.domains.map(N.domainBadge).join("")}${N.evidenceBadge(c.strength)}</div>
        <div class="model-chips" style="margin-top:10px">${mods}</div>
        <div class="actions"><a class="btn primary" href="./chain.html#chain=${encodeURIComponent(c.id)}">Open in Trace the Chain ›</a></div>`;
    } else if (kind === "model") {
      const m = modelById[node.id().slice(6)];
      const used = chains.filter((c) => c.shared_models.includes(m.id));
      html = `<div class="kind">Model</div><h2 id="sheet-title">${N.esc(m.name)}</h2>
        <p><b>The point:</b> ${N.md(m.point)}</p>
        <p>${used.length ? `Used in ${used.length} chain${used.length === 1 ? "" : "s"}.` : "None of the 24 chains uses this model yet."}</p>
        <div class="actions"><a class="btn primary" href="./models.html#${encodeURIComponent(m.id)}">Open in Models Library ›</a></div>`;
    } else {
      const d = node.data("label");
      const list = chains.filter((c) => c.domains.includes(d));
      html = `<div class="kind">Domain</div><h2 id="sheet-title">${N.esc(d)}</h2>
        <p>${list.length} of ${chains.length} chains touch this domain.</p>
        <div class="model-chips">${list.map((c) => `<a class="cchip" href="./chain.html#chain=${encodeURIComponent(c.id)}">${N.esc(c.title)}</a>`).join("")}</div>
        <div class="actions"><a class="btn primary" href="./chain.html#domain=${encodeURIComponent(d)}">Filter chains by this domain ›</a></div>`;
    }
    sheetBody.innerHTML = html;
    document.body.classList.add("sheet-open");
    sheet.focus({ preventScroll: true });
  }
  function closeSheet() {
    document.body.classList.remove("sheet-open");
    if (cy) { cy.nodes().removeClass("selected-node"); cy.edges().removeClass("near"); }
  }
  document.getElementById("sheet-close").addEventListener("click", closeSheet);
  document.getElementById("sheet-backdrop").addEventListener("click", closeSheet);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });

  function renderNodeList() {
    const groups = [["domain", "Domains"], ["chain", "Chains"], ["model", "Models"]];
    document.getElementById("node-list").innerHTML = groups.map(([k, label]) => {
      const ns = cy.nodes(`[kind = "${k}"]`).filter((n) => n.visible());
      if (!ns.length) return "";
      return `<div><span class="lbl" style="font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em">${label}</span><div class="model-chips" style="margin-top:6px">${ns.map((n) => `<button type="button" class="chip" data-node="${N.esc(n.id())}">${N.esc(n.data("label"))}</button>`).join("")}</div></div>`;
    }).join("");
  }
  document.getElementById("node-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-node]"); if (!b || !cy) return;
    const n = cy.getElementById(b.dataset.node); if (n.nonempty()) { openSheet(n); cy.animate({ center: { eles: n } }, { duration: 250 }); }
  });

  document.getElementById("view-pills").addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]"); if (!b) return;
    view = b.dataset.view;
    document.querySelectorAll("#view-pills .pill").forEach((p) => p.setAttribute("aria-pressed", String(p === b)));
    closeSheet(); applyView(); fit(false);
  });
  qEl.addEventListener("input", applySearch);
  document.getElementById("fit").addEventListener("click", () => { qEl.value = ""; applySearch(); closeSheet(); fit(true); });

  function openFromHash() {
    const h = decodeURIComponent(location.hash.replace(/^#/, ""));
    const m = /node=([^&]+)/.exec(h);
    if (!m || !cy) return;
    const n = cy.getElementById(m[1]);
    if (n.nonempty()) { openSheet(n); cy.center(n); }
  }
  window.addEventListener("hashchange", openFromHash);

  Promise.all([N.load("chains"), N.load("models")]).then(([ch, mo]) => {
    chains = ch; models = mo.models;
    chains.forEach((c) => { chainById[c.id] = c; });
    models.forEach((m) => { modelById[m.id] = m; });
    if (typeof cytoscape !== "function") throw new Error("Graph library didn't load.");
    cy = window.__nexusCy = cytoscape({
      container: document.getElementById("cy"), elements: buildElements(), style,
      minZoom: 0.25, maxZoom: 3, wheelSensitivity: 0.25, boxSelectionEnabled: false
    });
    cy.on("tap", "node", (e) => openSheet(e.target));
    cy.on("zoom", updateLabels);
    cy.on("layoutstop", () => { labelZoom = cy.zoom(); updateLabels(); });
    cy.on("tap", (e) => { if (e.target === cy) closeSheet(); });
    cy.one("layoutstop", () => { cy.fit(cy.elements(":visible"), 24); openFromHash(); });
    applyLayout();
    applyView();
    window.addEventListener("resize", () => { cy.resize(); });
  }).catch((e) => N.fail(document.getElementById("cy"), e));
})();
