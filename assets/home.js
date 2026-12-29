(function () {
  "use strict";
  const N = window.Nexus;
  const quick = [
    ["./drills.html", "./img/pic-01.webp", "Picture drills", "20 rounds. The picture is the puzzle."],
    ["./chain.html", "./img/pic-10.webp", "Trace the Chain", "24 ripple chains, one step at a time."],
    ["./web.html", "./img/pic-17.webp", "Connection Web", "9 domains, 24 chains and 15 models in one graph."],
    ["./models.html", "./img/pic-11.webp", "Models Library", "15 patterns, linked to the chains that use them."],
    ["./learn.html", "./img/pic-20.webp", "Learn & Watch", "Free tools, channels and sites, cautions kept."],
    ["./index.html#method", "./img/pic-06.webp", "The 6-step method", "Ripples, loops, bottlenecks, payers, patterns, delays."]
  ];
  document.getElementById("quick").innerHTML = quick.map(([href, img, t, d]) => `<a class="pic-card" href="${href}"><img src="${img}" alt="" loading="lazy" decoding="async"><span class="pc-body"><b>${t}</b><span>${d}</span></span></a>`).join("");

  const svg = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const STEP_ICONS = [
    svg('<circle cx="5" cy="12" r="2"/><circle cx="12" cy="7" r="2"/><circle cx="12" cy="17" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 11l3-3M7 13l3 3M14 8l3 3M14 16l3-3"/>'),
    svg('<path d="M7 8a6 6 0 0 1 10 1"/><path d="m17 5 .3 4-4-.6"/><path d="M17 16a6 6 0 0 1-10-1"/><path d="m7 19-.3-4 4 .6"/>'),
    svg('<path d="M4 6h6l2 4h0l-2 4H4"/><path d="M20 6h-6l-2 4 2 4h6"/>'),
    svg('<circle cx="12" cy="8" r="3"/><path d="M6 19a6 6 0 0 1 12 0"/><path d="M18 5.5h3M19.5 4v3"/>'),
    svg('<rect x="3" y="4" width="7" height="7" rx="2"/><rect x="14" y="13" width="7" height="7" rx="2"/><path d="M10 8h4a3 3 0 0 1 3 3v2"/>'),
    svg('<circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 2M9 3h6"/>')
  ];
  const STEP_SHORT = ["Follow the ripples", "Feedback loops", "Bottlenecks", "Hidden payers", "Shared patterns", "Lags and side effects"];
  const STEP_PIC = ["./img/pic-02.webp", "./img/pic-11.webp", "./img/pic-06.webp", "./img/pic-13.webp", "./img/pic-17.webp", "./img/pic-19.webp"];

  N.load("method").then((m) => {
    document.getElementById("method-intro").innerHTML = `<b>The point:</b> ${N.md(m.intro_point)} ${N.esc(m.intro_line)}`;
    document.getElementById("method-path").innerHTML = m.steps.map((s, i) => `<a class="mstep" href="#step-${s.n}"><span class="mi" aria-hidden="true">${STEP_ICONS[i]}</span><span class="mn">Step ${s.n}</span><b>${STEP_SHORT[i]}</b></a>`).join("");
    document.getElementById("steps").innerHTML = m.steps.map((s, i) => `<article class="card step-card" id="step-${s.n}">
        <div class="step-visual"><img src="${STEP_PIC[i]}" alt="" loading="lazy" decoding="async"></div>
        <div class="step-num" aria-hidden="true">${s.n}</div>
        <div><h3>Step ${s.n}. ${N.esc(s.title)}</h3>
          <p class="point"><b class="lbl">The point:</b> ${N.md(s.point)}</p>
          <details class="fold"><summary>More on this step</summary><div class="fold-body">
          <ul>${s.bullets.map((b) => `<li>${N.md(b)}</li>`).join("")}</ul>
          ${N.sayBox(s.say_better)}</div></details>
          ${s.watch_out ? `<div class="watch"><b>Watch out:</b> ${N.md(s.watch_out)}</div>` : ""}</div></article>`).join("");
    document.getElementById("cheat").innerHTML = `<p class="point"><b class="lbl">The point:</b> ${N.md(m.cheat.point)}</p>
      <ol>${m.cheat.items.map((it, i) => `<li><span class="n">${i + 1}</span><span>${N.md(it)}</span></li>`).join("")}</ol>
      <p class="todo"><b>What to do with it:</b> ${N.md(m.cheat.what_to_do)}</p>`;
    document.getElementById("words").innerHTML = N.wordsList(m.words);
    document.getElementById("method-sources").innerHTML = m.sources.map((s) => `<li><a href="${N.esc(s.url)}" target="_blank" rel="noopener">${N.esc(s.title)}</a></li>`).join("");
  }).catch((e) => N.fail(document.getElementById("steps"), e));

  document.getElementById("method").id = "method";
})();
