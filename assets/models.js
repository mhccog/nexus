(function () {
  "use strict";
  const N = window.Nexus;
  const wrap = document.getElementById("models");
  const index = document.getElementById("model-index");
  const qEl = document.getElementById("model-q");
  let models = [], chains = [];

  // Small diagrams that show each model's mechanism. Labels name the parts of the pattern, not a quiz answer.
  const A = "#4F46E5", INK = "#1F2937", MUT = "#6B7280";
  const arrow = (x1, y1, x2, y2, c) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c || A}" stroke-width="2.2" marker-end="url(#ah)"/>`;
  const txt = (x, y, t, o) => `<text x="${x}" y="${y}" font-size="${(o && o.s) || 11}" text-anchor="${(o && o.a) || "middle"}" fill="${(o && o.c) || INK}" font-weight="${(o && o.w) || 600}" font-family="-apple-system, system-ui, sans-serif">${t}</text>`;
  const node = (x, y, t, c) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff" stroke="${c || A}" stroke-width="2.5"/>${txt(x, y + 4, t, { c: c || A, w: 700 })}`;
  const wrapSvg = (body, label) => { const id = "ah" + label.replace(/[^a-z]/gi, "").slice(0, 12); return `<div class="model-visual"><svg viewBox="0 0 320 120" role="img" aria-label="${label}"><defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="${A}"/></marker></defs>${body.split("url(#ah)").join("url(#" + id + ")")}</svg></div>`; };
  const DIAGRAMS = {
    "feedback-loops": () => wrapSvg(`${node(90, 60, "A")}${node(230, 60, "B")}<path d="M106 50 C140 22, 180 22, 214 50" fill="none" stroke="${A}" stroke-width="2.2" marker-end="url(#ah)"/><path d="M214 70 C180 98, 140 98, 106 70" fill="none" stroke="${A}" stroke-width="2.2" marker-end="url(#ah)"/>${txt(160, 20, "A changes B")}${txt(160, 112, "B changes A")}`, "Two nodes, each arrow leading back to the other"),
    "second-order-thinking": () => wrapSvg(`${node(40, 60, "1")}${arrow(58, 60, 124, 60)}${node(144, 60, "2")}${arrow(162, 60, 228, 60)}${node(248, 60, "3")}${txt(40, 98, "first")}${txt(144, 98, "then")}${txt(248, 98, "then")}${txt(160, 22, "Look past the first effect")}`, "A chain of three effects in a row"),
    "goodharts-law": () => wrapSvg(`<rect x="30" y="40" width="90" height="40" rx="10" fill="#fff" stroke="${A}" stroke-width="2"/>${txt(75, 64, "Measure")}${arrow(122, 60, 190, 60)}<rect x="192" y="40" width="100" height="40" rx="10" fill="#fff" stroke="#D97706" stroke-width="2"/>${txt(242, 58, "Becomes", { c: "#92400E" })}${txt(242, 72, "a target", { c: "#92400E" })}${txt(160, 108, "People steer towards the number", { c: MUT })}`, "A measure that becomes a target"),
    "jevons-paradox": () => wrapSvg(`${txt(70, 30, "More efficient")}<rect x="40" y="40" width="60" height="50" rx="8" fill="#E0E7FF"/>${arrow(110, 64, 180, 64)}${txt(245, 30, "More use")}<rect x="190" y="22" width="28" height="68" rx="6" fill="#C7D2FE"/><rect x="226" y="34" width="28" height="56" rx="6" fill="#A5B4FC"/><rect x="262" y="46" width="28" height="44" rx="6" fill="${A}"/>${txt(160, 112, "Savings can be used up by extra use", { c: MUT })}`, "Efficiency leading to more use"),
    "comparative-advantage": () => wrapSvg(`<circle cx="80" cy="58" r="26" fill="#fff" stroke="${A}" stroke-width="2.5"/>${txt(80, 62, "A")}<circle cx="240" cy="58" r="26" fill="#fff" stroke="#0284C7" stroke-width="2.5"/>${txt(240, 62, "B", { c: "#0284C7" })}<path d="M108 48 H212" stroke="${A}" stroke-width="2.2" marker-end="url(#ah)"/><path d="M212 70 H108" stroke="#0284C7" stroke-width="2.2" marker-end="url(#ah)"/>${txt(160, 40, "trade")}${txt(160, 108, "Each focuses where its cost is lower", { c: MUT })}`, "Two sides trading with each other"),
    "bottlenecks-and-chokepoints": () => wrapSvg(`<path d="M20 30 H120 L150 52 H170 L200 30 H300 V90 H200 L170 68 H150 L120 90 H20 Z" fill="#E0E7FF" stroke="${A}" stroke-width="2"/>${arrow(40, 60, 110, 60)}${txt(160, 22, "Narrowest point")}${txt(160, 112, "Flow is limited here", { c: MUT })}`, "A wide flow squeezed through a narrow point"),
    "network-effects": () => { let b = ""; const pts = [[160,60],[110,34],[210,34],[110,86],[210,86],[70,60],[250,60],[160,22],[160,98]]; pts.forEach((p, i) => { if (i) b += `<line x1="160" y1="60" x2="${p[0]}" y2="${p[1]}" stroke="#C7D2FE" stroke-width="2"/>`; }); pts.forEach((p, i) => { b += `<circle cx="${p[0]}" cy="${p[1]}" r="${i ? 9 : 13}" fill="${i ? "#fff" : A}" stroke="${A}" stroke-width="2"/>`; }); return wrapSvg(b + txt(160, 116, "Each new member adds links", { c: MUT }), "A network growing around a centre"); },
    "path-dependence": () => wrapSvg(`<path d="M20 100 C80 100, 90 40, 150 40 H300" fill="none" stroke="${A}" stroke-width="3"/><path d="M150 40 C200 40, 210 90, 300 92" fill="none" stroke="#CBD5E1" stroke-width="3" stroke-dasharray="6 5"/><circle cx="150" cy="40" r="6" fill="${A}"/>${txt(150, 24, "Early choice")}${txt(250, 30, "Path taken")}${txt(262, 110, "Path not taken", { c: MUT })}`, "A path that forks, with one route followed"),
    "tipping-points": () => wrapSvg(`<path d="M20 90 C90 88, 130 84, 160 60 C190 36, 230 30, 300 28" fill="none" stroke="${A}" stroke-width="3"/><circle cx="160" cy="60" r="6" fill="#fff" stroke="#D97706" stroke-width="3"/>${txt(160, 108, "Small push, sudden shift", { c: MUT })}${txt(160, 20, "Tipping point", { c: "#92400E" })}`, "A curve that stays flat, then shifts sharply"),
    "unintended-consequences": () => wrapSvg(`<rect x="20" y="42" width="80" height="36" rx="10" fill="#fff" stroke="${A}" stroke-width="2"/>${txt(60, 64, "Action")}${arrow(102, 54, 190, 36)}<rect x="192" y="18" width="108" height="32" rx="10" fill="#F0FDF4" stroke="#16A34A" stroke-width="2"/>${txt(246, 38, "Intended", { c: "#166534" })}${arrow(102, 68, 190, 88)}<rect x="192" y="72" width="108" height="32" rx="10" fill="#FFFBEB" stroke="#D97706" stroke-width="2"/>${txt(246, 92, "Side effect", { c: "#92400E" })}`, "One action leading to an intended result and a side effect"),
    "tragedy-of-the-commons": () => { let b = `<ellipse cx="160" cy="62" rx="70" ry="40" fill="#ECFCCB" stroke="#65A30D" stroke-width="2"/>${txt(160, 66, "Shared", { c: "#3F6212" })}`; [[60,30],[260,30],[60,96],[260,96]].forEach((p) => { b += `<circle cx="${p[0]}" cy="${p[1]}" r="12" fill="#fff" stroke="${A}" stroke-width="2"/>`; b += `<line x1="${p[0] + (p[0] < 160 ? 12 : -12)}" y1="${p[1]}" x2="${p[0] < 160 ? 100 : 220}" y2="62" stroke="${A}" stroke-width="2" marker-end="url(#ah)"/>`; }); return wrapSvg(b + txt(160, 116, "Each user gains, the shared stock shrinks", { c: MUT }), "Several users drawing on one shared resource"); },
    "schelling-points": () => wrapSvg(`<circle cx="160" cy="58" r="22" fill="#EEF2FF" stroke="${A}" stroke-width="2.5"/>${txt(160, 62, "Meet")}${arrow(40, 30, 134, 50)}${arrow(280, 30, 186, 50)}${arrow(40, 96, 134, 70)}${arrow(280, 96, 186, 70)}${txt(160, 112, "People converge without talking", { c: MUT })}`, "Arrows from four sides meeting at one point"),
    "lindy-effect": () => wrapSvg(`<line x1="30" y1="90" x2="300" y2="90" stroke="#CBD5E1" stroke-width="2"/><rect x="40" y="70" width="50" height="20" rx="4" fill="#C7D2FE"/><rect x="110" y="52" width="50" height="38" rx="4" fill="#A5B4FC"/><rect x="180" y="34" width="50" height="56" rx="4" fill="#818CF8"/><rect x="250" y="18" width="50" height="72" rx="4" fill="${A}"/>${txt(160, 112, "Longer survival, longer expected future", { c: MUT })}`, "Bars growing taller over time"),
    "emergence": () => { let b = ""; for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) b += `<circle cx="${60 + c * 50}" cy="${30 + r * 28}" r="8" fill="${(r + c) % 2 ? "#C7D2FE" : A}"/>`; return wrapSvg(b + txt(160, 116, "Simple parts, a pattern none has alone", { c: MUT }), "Many small dots forming a larger pattern"); },
    "leverage-points": () => wrapSvg(`<line x1="40" y1="80" x2="280" y2="40" stroke="${A}" stroke-width="5" stroke-linecap="round"/><polygon points="150,78 170,78 160,58" fill="#D97706"/><circle cx="70" cy="75" r="7" fill="#fff" stroke="${A}" stroke-width="2"/>${txt(70, 104, "Small push")}${txt(250, 24, "Big shift")}${txt(160, 112, "A small change in the right place", { c: MUT })}`, "A lever resting on a pivot")
  };
  const diagram = (id) => (DIAGRAMS[id] ? DIAGRAMS[id]() : "");

  function usedBy(id) { return chains.filter((c) => c.shared_models.includes(id)); }

  function render() {
    const q = qEl.value.trim().toLowerCase();
    const list = models.filter((m) => !q || [m.name, m.point, m.how, m.example, m.id].join(" ").toLowerCase().includes(q));
    wrap.innerHTML = list.length ? list.map((m) => {
      const used = usedBy(m.id);
      return `<article class="card model-card" id="${N.esc(m.id)}" data-model="${N.esc(m.id)}">
        <div class="row-between"><h3 style="margin:0">${N.esc(m.name)}</h3></div>
        ${diagram(m.id)}
        <p class="point" style="margin-top:8px"><b class="lbl">The point:</b> ${N.md(m.point)}</p>
        <details class="fold"><summary>How it works, example and wording</summary><div class="fold-body">
        <p class="kv"><b class="lbl">How it works:</b> ${N.md(m.how)}</p>
        <p class="kv"><b class="lbl">Real example:</b> ${N.md(m.example)}</p>
        ${N.sayBox(m.say_better)}</div></details>
        <p class="kv" style="font-size:15px"><b class="lbl">Source:</b> <a href="${N.esc(m.source.url)}" target="_blank" rel="noopener">${N.esc(m.source.title)}</a></p>
        <div class="used"><span class="lbl">${used.length ? `Used in ${used.length} chain${used.length === 1 ? "" : "s"}` : "Chains that use it"}</span>
          ${used.length ? `<div class="model-chips">${used.map((c) => `<a class="cchip" href="./chain.html#chain=${encodeURIComponent(c.id)}">${N.esc(c.title)}</a>`).join("")}</div>` : `<span class="none">None of the 24 chains uses this model yet. Keep it as a lens for your own stories.</span>`}</div>
        <div style="margin-top:12px"><a class="mchip" href="./web.html#node=model:${encodeURIComponent(m.id)}">See it in the Connection Web ›</a></div>
      </article>`;
    }).join("") : `<div class="card empty">No models match “${N.esc(qEl.value)}”.</div>`;
  }

  function focusHash() {
    const id = decodeURIComponent(location.hash.replace(/^#/, "")).replace(/^model=/, "");
    if (!id) return;
    let el = document.getElementById(id);
    if (!el && models.some((m) => m.id === id)) { qEl.value = ""; render(); el = document.getElementById(id); }
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  }

  index.addEventListener("click", (e) => {
    const b = e.target.closest("[data-jump]"); if (!b) return;
    if (qEl.value) { qEl.value = ""; render(); }
    history.replaceState(null, "", "#" + b.dataset.jump);
    focusHash();
  });
  qEl.addEventListener("input", render);
  window.addEventListener("hashchange", focusHash);

  Promise.all([N.load("models"), N.load("chains")]).then(([mo, ch]) => {
    models = mo.models; chains = ch;
    index.innerHTML = models.map((m) => `<button type="button" class="chip" data-jump="${N.esc(m.id)}">${N.esc(m.name)}</button>`).join("");
    render();
    document.getElementById("model-words").innerHTML = N.wordsList(mo.words);
    setTimeout(focusHash, 30);
  }).catch((e) => N.fail(wrap, e));
})();
