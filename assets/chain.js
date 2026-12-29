(function () {
  "use strict";
  const N = window.Nexus;
  const listView = document.getElementById("list-view");
  const chainView = document.getElementById("chain-view");
  const chipsEl = document.getElementById("domain-chips");
  const qEl = document.getElementById("q");
  const evEl = document.getElementById("evidence");
  const countEl = document.getElementById("match-count");
  const listEl = document.getElementById("chain-list");

  const state = { domains: new Set(), q: "", evidence: "", chain: null, step: 0, reveal: false };
  let chains = [], modelsById = {};

  const EVIDENCE_NOTE = {
    "well-documented": "Strong sources back the main links.",
    "mixed-evidence": "Some links are plausible, projected or debated."
  };

  function readHash() {
    const h = location.hash.replace(/^#/, "");
    const p = new URLSearchParams(h);
    return { chain: p.get("chain"), domains: p.getAll("domain"), step: p.get("step") };
  }
  function writeHash(replace) {
    const p = new URLSearchParams();
    if (state.chain) { p.set("chain", state.chain); if (state.step > 0) p.set("step", String(state.step + 1)); }
    state.domains.forEach((d) => p.append("domain", d));
    const h = p.toString() ? "#" + p.toString() : location.pathname + location.search;
    history[replace ? "replaceState" : "pushState"](null, "", h);
  }

  function matches(c) {
    if (state.domains.size && !c.domains.some((d) => state.domains.has(d))) return false;
    if (state.evidence && c.strength !== state.evidence) return false;
    if (state.q) {
      const hay = [c.title, c.trigger, c.what_people_miss, ...c.domains, ...c.steps.flatMap((s) => [s.event, s.mechanism, s.say_it])].join(" ").toLowerCase();
      if (!hay.includes(state.q.toLowerCase())) return false;
    }
    return true;
  }

  function renderChips() {
    chipsEl.innerHTML = N.DOMAINS.map((d) => {
      const n = chains.filter((c) => c.domains.includes(d)).length;
      return `<button type="button" class="chip" data-domain="${N.esc(d)}" aria-pressed="${state.domains.has(d)}" style="--dc:${N.domainColor(d)}"><span class="dot"></span>${N.esc(d)} <span class="cnt">${n}</span></button>`;
    }).join("");
  }

  function renderList() {
    renderChips();
    const list = chains.filter(matches);
    countEl.textContent = `${list.length} of ${chains.length} chains`;
    listEl.innerHTML = list.length ? list.map((c) => `<button type="button" class="chain-item" data-open="${N.esc(c.id)}">
        <span class="t">${N.esc(c.title)}</span><span class="tr">${N.esc(c.trigger)}</span>
        <span class="mini-path" aria-hidden="true">${c.steps.map((st, i) => `${i ? "<b>›</b>" : ""}<i style="--dc:${N.domainColor(st.domain)}" title="${N.esc(st.domain)}"></i>`).join("")}</span>
        <span class="meta">${c.domains.map(N.domainBadge).join("")}${N.evidenceBadge(c.strength)}<span class="badge">${c.steps.length} steps</span></span></button>`).join("")
      : `<div class="card empty">No chains match. Try removing a domain or clearing the filters.</div>`;
  }

  function stepCard(c, i, mini) {
    const s = c.steps[i];
    return `<article class="ripple${mini ? " mini" : ""}" data-step="${i + 1}">
      <div class="badges"><span class="badge">Step ${s.step} of ${c.steps.length}</span>${N.orderBadge(s.order)}${N.domainBadge(s.domain)}</div>
      <h3>${N.esc(s.event)}</h3>
      <p class="mech"><b>How it links:</b> ${N.esc(s.mechanism)}</p>
      <div class="sayit"><span class="k">Say it</span><p>“${N.esc(s.say_it)}”</p></div>
    </article>`;
  }

  function details(c) {
    const fast = /fast-moving/i.test(c.what_people_miss || "");
    const caveats = [];
    if (EVIDENCE_NOTE[c.strength]) caveats.push(`<b>${N.esc(c.strength)}:</b> ${EVIDENCE_NOTE[c.strength]}`);
    if (fast) caveats.push(`<b>Fast-moving story:</b> ${N.esc(c.what_people_miss)}`);
    const modelChips = c.shared_models.map((id) => `<a class="mchip" href="./models.html#${encodeURIComponent(id)}">${N.esc(modelsById[id] ? modelsById[id].name : id)} ›</a>`).join("");
    return `<div class="detail-grid">
      <div class="card"><h3>Evidence</h3><div class="evidence-line">${N.evidenceBadge(c.strength)}${fast ? '<span class="badge mixed">⏱ fast-moving</span>' : ""}</div>
        ${caveats.map((t) => `<p class="caveat">${t}</p>`).join("")}</div>
      <div class="card miss"><h3>What people miss</h3><p style="margin:0">${N.esc(c.what_people_miss)}</p></div>
      <div class="card"><h3>Shared models</h3><p class="caveat" style="margin-top:0">The patterns at work in this chain. Tap one to open it.</p><div class="model-chips">${modelChips}</div></div>
      <div class="card"><h3>Sources</h3><ul class="sources">${c.sources.map((s) => `<li><a href="${N.esc(s.url)}" target="_blank" rel="noopener">${N.esc(s.title)}</a></li>`).join("")}</ul></div>
    </div>`;
  }


  function ripplePath(c) {
    const total = c.steps.length;
    const nodes = [`<button type="button" class="rp-node spark${state.step === -1 ? " cur" : ""}" data-goto="spark"><span class="rp-k">The spark</span><span class="rp-t">${N.esc(c.trigger)}</span></button>`];
    c.steps.forEach((st, i) => {
      const seen = state.reveal || i <= state.step;
      const cur = !state.reveal && i === state.step;
      nodes.push(`<span class="rp-arrow" aria-hidden="true">›</span><button type="button" class="rp-node${cur ? " cur" : ""}${seen ? "" : " hidden-step"}" data-goto="${i}" ${seen ? "" : "disabled"}>
        <span class="rp-k">${N.esc(N.orderLabel(st.order))}</span>
        <span class="rp-d"><i style="--dc:${N.domainColor(st.domain)}"></i>${seen ? N.esc(st.domain) : "?"}</span>
        <span class="rp-t">${seen ? N.esc(st.event) : "Predict, then reveal"}</span></button>`);
    });
    return `<div class="ripple-path" role="group" aria-label="Ripple path">${nodes.join("")}</div>`;
  }

  function predictBox(c) {
    if (state.reveal || state.step >= c.steps.length - 1) return "";
    const next = c.steps[state.step + 1];
    const pool = [];
    [next.domain, ...c.domains, ...N.DOMAINS].forEach((d) => { if (!pool.includes(d)) pool.push(d); });
    const opts = pool.slice(0, 3);
    // stable shuffle by chain id so the right answer isn't always first
    const seed = (c.id + state.step).split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
    for (let i = opts.length - 1; i > 0; i--) { const j = (seed * (i + 3)) % (i + 1); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    const picked = state.predict;
    return `<section class="card predict" id="predict"><b>Before the next ripple: which domain does it land in?</b>
      <div class="choices">${opts.map((d) => `<button type="button" class="choice${picked ? (d === next.domain ? " right" : (d === picked ? " wrong" : "")) : ""}" data-predict="${N.esc(d)}" ${picked ? "disabled" : ""}><span class="dot" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${N.domainColor(d)};margin-right:7px"></span>${N.esc(d)}</button>`).join("")}</div>
      ${picked ? `<p class="caveat" style="margin-bottom:0">${picked === next.domain ? "Yes. " : "Not this time. "}The next ripple lands in <b>${N.esc(next.domain)}</b>. Tap Next Step to see it.</p>` : `<p class="caveat" style="margin-bottom:0">Guess from the step you're on. Then reveal.</p>`}</section>`;
  }

  function renderChain() {
    const c = chains.find((x) => x.id === state.chain);
    if (!c) { state.chain = null; show(false); return; }
    const total = c.steps.length;
    state.step = Math.max(0, Math.min(state.step, total - 1));
    const last = state.step === total - 1;
    const body = state.reveal
      ? `<div class="stack" id="all-steps">${c.steps.map((_, i) => stepCard(c, i, true)).join("")}</div>`
      : `<div id="current-step">${stepCard(c, state.step, false)}</div>`;
    chainView.innerHTML = `<div class="viewer-top"><button class="back" id="back" type="button">‹ All chains</button><span class="step-label">Chain ${chains.indexOf(c) + 1} of ${chains.length}</span></div>
      <section class="card chain-head"><div class="evidence-line">${c.domains.map(N.domainBadge).join("")}</div>
        <h2>${N.esc(c.title)}</h2>
        <div class="trigger"><span class="k">The spark</span><p>${N.esc(c.trigger)}</p></div></section>
      ${ripplePath(c)}
      <div class="progress" role="group" aria-label="Steps">${c.steps.map((s, i) => `<button type="button" data-goto="${i}" class="${i < state.step || state.reveal ? "done" : ""}${i === state.step && !state.reveal ? " cur" : ""}" aria-label="Go to step ${i + 1}: ${N.esc(N.orderLabel(s.order))}"></button>`).join("")}</div>
      <div class="row-between"><span class="step-label" id="step-label">${state.reveal ? `All ${total} steps shown` : `Step ${state.step + 1} of ${total} · ${N.orderLabel(c.steps[state.step].order)} ripple`}</span></div>
      ${body}
      ${predictBox(c)}
      <div class="controls">
        <button class="btn" id="prev" type="button" ${!state.reveal && state.step === 0 ? "disabled" : ""}>‹ Previous Step</button>
        <button class="btn primary" id="next" type="button" ${!state.reveal && last ? "disabled" : ""}>Next Step ›</button>
        <button class="btn" id="reveal" type="button" aria-pressed="${state.reveal}">${state.reveal ? "Step by step" : "Reveal All"}</button>
        <button class="btn" id="restart" type="button">Restart</button>
      </div>
      ${details(c)}`;
    show(true);
  }

  function show(chain) {
    listView.hidden = chain;
    chainView.hidden = !chain;
    if (!chain) renderList();
  }

  function openChain(id, step) {
    state.chain = id; state.step = step || 0; state.reveal = false; state.predict = null;
    writeHash(false); renderChain(); window.scrollTo({ top: 0 });
  }

  function syncFromHash() {
    const h = readHash();
    state.domains = new Set(h.domains.filter((d) => N.DOMAINS.includes(d)));
    const c = h.chain && chains.find((x) => x.id === h.chain);
    if (c) { if (state.chain !== c.id) state.reveal = false; state.chain = c.id; state.step = Math.max(0, (parseInt(h.step, 10) || 1) - 1); renderChain(); }
    else { state.chain = null; show(false); }
  }

  chipsEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-domain]"); if (!b) return;
    const d = b.dataset.domain;
    state.domains.has(d) ? state.domains.delete(d) : state.domains.add(d);
    writeHash(true); renderList();
  });
  qEl.addEventListener("input", () => { state.q = qEl.value.trim(); renderList(); });
  evEl.addEventListener("change", () => { state.evidence = evEl.value; renderList(); });
  document.getElementById("clear").addEventListener("click", () => {
    state.domains.clear(); state.q = ""; state.evidence = ""; qEl.value = ""; evEl.value = ""; writeHash(true); renderList();
  });
  listEl.addEventListener("click", (e) => { const b = e.target.closest("[data-open]"); if (b) openChain(b.dataset.open, 0); });

  chainView.addEventListener("click", (e) => {
    const c = chains.find((x) => x.id === state.chain); if (!c) return;
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "back") { state.chain = null; writeHash(false); show(false); window.scrollTo({ top: 0 }); return; }
    if (t.id === "next") { if (state.reveal) { state.reveal = false; } else if (state.step < c.steps.length - 1) state.step++; state.predict = null; }
    else if (t.id === "prev") { if (state.reveal) { state.reveal = false; state.step = c.steps.length - 1; } else if (state.step > 0) state.step--; }
    else if (t.id === "reveal") { state.reveal = !state.reveal; }
    else if (t.id === "restart") { state.reveal = false; state.step = 0; }
    else if (t.dataset.goto === "spark") { return; }
    else if (t.dataset.goto != null) { state.reveal = false; state.step = Number(t.dataset.goto); state.predict = null; }
    else if (t.dataset.predict != null) { state.predict = t.dataset.predict; renderChain(); return; }
    else return;
    writeHash(true); renderChain();
  });
  document.addEventListener("keydown", (e) => {
    if (!state.chain || chainView.hidden || /input|select|textarea/i.test(e.target.tagName)) return;
    if (e.key === "ArrowRight") { const n = document.getElementById("next"); if (n && !n.disabled) n.click(); }
    if (e.key === "ArrowLeft") { const p = document.getElementById("prev"); if (p && !p.disabled) p.click(); }
  });
  window.addEventListener("popstate", syncFromHash);
  window.addEventListener("hashchange", syncFromHash);

  Promise.all([N.load("chains"), N.load("models")]).then(([ch, mo]) => {
    chains = ch;
    mo.models.forEach((m) => { modelsById[m.id] = m; });
    syncFromHash();
  }).catch((e) => N.fail(listEl, e));
})();
