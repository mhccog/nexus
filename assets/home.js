(function () {
  "use strict";
  const N = window.Nexus;
  const svg = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const quick = [
    ["./chain.html", "Trace the Chain", "Step through 24 ripple chains, one step at a time.", svg('<path d="M9.5 14.5 14.5 9.5"/><path d="M8 12 6 14a3.5 3.5 0 0 0 5 5l2-2"/><path d="M16 12l2-2a3.5 3.5 0 0 0-5-5l-2 2"/>')],
    ["./web.html", "Connection Web", "See 9 domains, 24 chains and 15 models linked in one graph.", svg('<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="17" r="2.2"/><circle cx="19" cy="17" r="2.2"/><circle cx="12" cy="12.5" r="1.6"/><path d="M12 7.2v3.7M10.6 13.4 6.6 15.6M13.4 13.4l4 2.2"/>')],
    ["./models.html", "Models Library", "15 reusable patterns, each linked to the chains that use it.", svg('<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12.5 9 5 9-5"/><path d="m3 16.5 9 5 9-5"/>')],
    ["./learn.html", "Learn & Watch", "Free tools, channels and sites, with cautions kept.", svg('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10.5 9.5 4.5 2.5-4.5 2.5z"/>')]
  ];
  document.getElementById("quick").innerHTML = quick.map(([href, t, d, ic]) => `<a class="quick" href="${href}"><span class="qi">${ic}</span><b>${t}</b><span>${d}</span></a>`).join("");

  N.load("method").then((m) => {
    document.getElementById("method-intro").innerHTML = `<b>The point:</b> ${N.md(m.intro_point)} ${N.esc(m.intro_line)}`;
    document.getElementById("steps").innerHTML = m.steps.map((s) => `<article class="card step-card">
        <div class="step-num" aria-hidden="true">${s.n}</div>
        <div><h3>Step ${s.n}. ${N.esc(s.title)}</h3>
          <p class="point"><b class="lbl">The point:</b> ${N.md(s.point)}</p>
          <ul>${s.bullets.map((b) => `<li>${N.md(b)}</li>`).join("")}</ul>
          ${s.watch_out ? `<div class="watch"><b>Watch out:</b> ${N.md(s.watch_out)}</div>` : ""}
          ${N.sayBox(s.say_better)}</div></article>`).join("");
    document.getElementById("cheat").innerHTML = `<p class="point"><b class="lbl">The point:</b> ${N.md(m.cheat.point)}</p>
      <ol>${m.cheat.items.map((it, i) => `<li><span class="n">${i + 1}</span><span>${N.md(it)}</span></li>`).join("")}</ol>
      <p class="todo"><b>What to do with it:</b> ${N.md(m.cheat.what_to_do)}</p>`;
    document.getElementById("words").innerHTML = N.wordsList(m.words);
    document.getElementById("method-sources").innerHTML = m.sources.map((s) => `<li><a href="${N.esc(s.url)}" target="_blank" rel="noopener">${N.esc(s.title)}</a></li>`).join("");
  }).catch((e) => N.fail(document.getElementById("steps"), e));
})();
