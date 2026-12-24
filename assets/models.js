(function () {
  "use strict";
  const N = window.Nexus;
  const wrap = document.getElementById("models");
  const index = document.getElementById("model-index");
  const qEl = document.getElementById("model-q");
  let models = [], chains = [];

  function usedBy(id) { return chains.filter((c) => c.shared_models.includes(id)); }

  function render() {
    const q = qEl.value.trim().toLowerCase();
    const list = models.filter((m) => !q || [m.name, m.point, m.how, m.example, m.id].join(" ").toLowerCase().includes(q));
    wrap.innerHTML = list.length ? list.map((m) => {
      const used = usedBy(m.id);
      return `<article class="card model-card" id="${N.esc(m.id)}" data-model="${N.esc(m.id)}">
        <div class="row-between"><h3 style="margin:0">${N.esc(m.name)}</h3><span class="id">id: ${N.esc(m.id)}</span></div>
        <p class="point" style="margin-top:8px"><b class="lbl">The point:</b> ${N.md(m.point)}</p>
        <p class="kv"><b class="lbl">How it works:</b> ${N.md(m.how)}</p>
        <p class="kv"><b class="lbl">Real example:</b> ${N.md(m.example)}</p>
        ${N.sayBox(m.say_better)}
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
