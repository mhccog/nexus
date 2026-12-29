(function () {
  "use strict";
  const N = window.Nexus;
  const home = document.getElementById("drill-home");
  const play = document.getElementById("drill-play");
  const KEY = "nexus-drills-v1";
  let D = null;
  let run = null;

  const loadProgress = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } };
  const saveProgress = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} };

  const picNote = (img) => {
    const c = D.credits[img];
    if (!c) return `<span class="pic-kind">Illustration made for Nexus · not a real place</span>`;
    return `<span class="pic-kind">Real photo · ${N.esc(c.author)} · <a href="${N.esc(c.licence_url)}" target="_blank" rel="noopener">${N.esc(c.licence)}</a> · <a href="${N.esc(c.source)}" target="_blank" rel="noopener">source</a></span>`;
  };

  function roundsOf(sid) { return D.rounds.filter((r) => r.session === sid); }

  function renderHome() {
    const p = loadProgress();
    const solved = D.rounds.filter((r) => p[r.id] === "solved").length;
    const tried = D.rounds.filter((r) => p[r.id]).length;
    const map = D.sessions.map((s, si) => {
      const rs = roundsOf(s.id);
      return `<div class="pmap-row"><span class="pmap-name">${si + 1}. ${N.esc(s.title)}</span><span class="pmap-dots">${rs.map((r, i) => {
        const st = p[r.id] || "";
        return `<button type="button" class="pdot ${st}" data-start="${s.id}" data-at="${i}" aria-label="Session ${si + 1}, round ${i + 1}${st ? ": " + st : ""}">${st === "solved" ? "✓" : st === "missed" ? "·" : ""}</button>`;
      }).join("")}</span></div>`;
    }).join("");
    document.getElementById("progress-map").innerHTML = `<div class="row-between"><h2 class="sec-title" style="font-size:19px;margin:0">Your progress</h2><span class="count">${solved} of ${D.rounds.length} solved</span></div>
      <div class="pmap-bar" aria-hidden="true"><span style="width:${(solved / D.rounds.length) * 100}%"></span></div>
      ${map}
      <p class="pmap-key"><span><i class="pdot solved"></i> solved</span><span><i class="pdot missed"></i> tried, not yet</span><span><i class="pdot"></i> not tried</span>${tried ? ` <button type="button" class="linkbtn" id="reset-progress">Reset</button>` : ""}</p>`;

    document.getElementById("session-list").innerHTML = D.sessions.map((s, si) => {
      const rs = roundsOf(s.id);
      const done = rs.filter((r) => p[r.id] === "solved").length;
      const thumbs = rs.map((r) => `<img src="./img/${r.img}.webp" alt="" loading="lazy" decoding="async">`).join("");
      return `<article class="card session-card">
        <div class="session-thumbs" aria-hidden="true">${thumbs}</div>
        <div class="session-body">
          <span class="eyebrow">Session ${si + 1} · ${done}/${rs.length} solved</span>
          <h3>${N.esc(s.title)}</h3>
          <p>${N.esc(s.blurb)}</p>
          <button type="button" class="btn primary" data-start="${s.id}">${done ? "Play again" : "Start"} ›</button>
        </div></article>`;
    }).join("");

    const photos = Object.entries(D.credits);
    document.getElementById("credits").innerHTML = `<p>Real photos, stored on this site:</p><ul class="sources-list">${photos.map(([k, c]) => `<li><b>${N.esc(c.title)}</b>: ${N.esc(c.author)}, <a href="${N.esc(c.licence_url)}" target="_blank" rel="noopener">${N.esc(c.licence)}</a>, via <a href="${N.esc(c.source)}" target="_blank" rel="noopener">Wikimedia Commons</a>. ${N.esc(c.note)}</li>`).join("")}</ul>
      <p>All other pictures on this site are illustrations made for Nexus. They are not photos of real events or real places.</p>`;
  }

  function startSession(sid, at) {
    const rs = roundsOf(sid);
    run = { session: sid, ids: rs.map((r) => r.id), i: Math.max(0, Math.min(at || 0, rs.length - 1)), results: {}, answered: false };
    home.hidden = true; play.hidden = false;
    renderRound();
    window.scrollTo({ top: 0 });
  }

  function current() { return D.rounds.find((r) => r.id === run.ids[run.i]); }

  function stageHTML(r) {
    const marks = (r.mode === "order") ? r.markers.map((m, i) => `<button type="button" class="marker" data-marker="${i}" style="left:${m.x}%;top:${m.y}%" aria-label="Marker ${m.label || String.fromCharCode(65 + i)}">${m.label || String.fromCharCode(65 + i)}</button>`).join("") : "";
    return `<div class="stage${r.mode === "tap" || r.mode === "match" ? " tappable" : ""}" id="stage">
      <img src="./img/${r.img}.webp" alt="${N.esc(r.alt)}" decoding="async" draggable="false">
      ${marks}<div class="marks" id="marks"></div></div>
      <div class="pic-note">${picNote(r.img)}</div>`;
  }

  function answerHTML(r) {
    if (r.mode === "choice" || r.mode === "reveal") {
      return `<div class="choices" id="choices">${r.options.map((o, i) => `<button type="button" class="choice" data-choice="${i}">${N.esc(o.t)}</button>`).join("")}</div>`;
    }
    if (r.mode === "order") return `<div class="order-line" id="order-line" aria-live="polite">Your order: <span class="muted">tap the markers</span></div><button type="button" class="linkbtn" id="order-clear">Clear order</button>`;
    if (r.mode === "match") return `<div class="order-line" id="match-line" aria-live="polite">Tapped: <span class="muted">none yet</span></div>`;
    return `<p class="tap-hint">Tap the picture.</p>`;
  }

  function renderRound() {
    const r = current();
    const s = D.sessions.find((x) => x.id === run.session);
    run.answered = false;
    run.order = [];
    run.match = [];
    play.innerHTML = `<div class="viewer-top"><button class="back" id="quit" type="button">‹ Sessions</button><span class="step-label">${N.esc(s.title)} · ${run.i + 1} of ${run.ids.length}</span></div>
      <div class="progress run-progress" aria-hidden="true">${run.ids.map((id, i) => `<span class="${run.results[id] ? run.results[id] : ""}${i === run.i ? " cur" : ""}"></span>`).join("")}</div>
      <p class="skill-tag">${N.esc(r.skill)}</p>
      <h2 class="drill-prompt">${N.esc(r.prompt)}</h2>
      ${stageHTML(r)}
      ${answerHTML(r)}
      <div id="feedback" aria-live="polite"></div>
      <div class="controls" id="after" hidden>
        <button type="button" class="btn" id="retry">Try again</button>
        <button type="button" class="btn primary" id="next-round">${run.i === run.ids.length - 1 ? "See session result" : "Next round"} ›</button>
      </div>`;
  }

  function mark(x, y, cls, text) {
    const m = document.createElement("span");
    m.className = "tapmark " + cls;
    m.style.left = x + "%"; m.style.top = y + "%";
    m.textContent = text || "";
    document.getElementById("marks").appendChild(m);
  }

  function showTargets(r) {
    (r.targets || []).forEach((t) => {
      const ring = document.createElement("span");
      ring.className = "target-ring";
      ring.style.left = t.x + "%"; ring.style.top = t.y + "%";
      ring.style.width = (t.r * 2) + "%";
      
      document.getElementById("marks").appendChild(ring);
    });
  }

  function finish(r, ok, extra) {
    if (run.answered) return;
    run.answered = true;
    run.results[r.id] = ok ? "solved" : "missed";
    const p = loadProgress();
    if (ok) p[r.id] = "solved"; else if (p[r.id] !== "solved") p[r.id] = "missed";
    saveProgress(p);
    if (r.mode === "tap" || r.mode === "match") showTargets(r);
    if (r.mode === "order") {
      document.querySelectorAll(".marker").forEach((b, i) => { b.disabled = true; b.classList.add("show-order"); b.dataset.pos = String(i + 1); });
    }
    document.querySelectorAll(".choice").forEach((b) => { b.disabled = true; });
    const fb = document.getElementById("feedback");
    fb.innerHTML = `<div class="feedback ${ok ? "ok" : "no"}"><b>${ok ? "✓ That's it." : "Not quite."}</b>${extra ? ` ${extra}` : ""}
      <p>${N.esc(r.explain)}</p>
      ${r.word ? `<p class="word-own">Word to own: <b>${N.esc(r.word)}</b></p>` : ""}</div>`;
    document.getElementById("after").hidden = false;
    document.querySelectorAll(".run-progress span").forEach((el, i) => { const st = run.results[run.ids[i]]; if (st) { el.classList.add(st); } });
    fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function stagePoint(e) {
    const stage = document.getElementById("stage");
    const rect = stage.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100, rect };
  }
  function hit(pt, t, rect) {
    const dx = ((pt.x - t.x) / 100) * rect.width;
    const dy = ((pt.y - t.y) / 100) * rect.height;
    const rad = (t.r / 100) * rect.width;
    return Math.hypot(dx, dy) <= Math.max(rad, 22);
  }

  play.addEventListener("click", (e) => {
    if (!run) return;
    const r = current();
    if (e.target.closest("#quit")) { run = null; play.hidden = true; home.hidden = false; renderHome(); window.scrollTo({ top: 0 }); return; }
    if (e.target.closest("#retry")) { renderRound(); return; }
    if (e.target.closest("#next-round")) {
      if (run.i < run.ids.length - 1) { run.i++; renderRound(); window.scrollTo({ top: 0 }); }
      else renderResult();
      return;
    }
    if (e.target.closest("#again")) { startSession(run.session, 0); return; }
    if (e.target.closest("#to-sessions")) { run = null; play.hidden = true; home.hidden = false; renderHome(); window.scrollTo({ top: 0 }); return; }
    const nx = e.target.closest("[data-next-session]");
    if (nx) { startSession(nx.dataset.nextSession, 0); return; }

    const ch = e.target.closest("[data-choice]");
    if (ch && !run.answered) {
      const i = Number(ch.dataset.choice);
      const ok = !!r.options[i].ok;
      document.querySelectorAll(".choice").forEach((b, j) => {
        if (r.options[j].ok) b.classList.add("right");
        else if (j === i) b.classList.add("wrong");
      });
      finish(r, ok);
      return;
    }

    const mk = e.target.closest("[data-marker]");
    if (mk && !run.answered) {
      const i = Number(mk.dataset.marker);
      if (run.order.includes(i)) return;
      run.order.push(i);
      mk.classList.add("picked");
      mk.dataset.seq = String(run.order.length);
      const line = document.getElementById("order-line");
      line.innerHTML = "Your order: " + run.order.map((k) => `<b>${r.markers[k].label || String.fromCharCode(65 + k)}</b>`).join(" → ");
      if (run.order.length === r.markers.length) {
        const ok = run.order.every((k, j) => k === j);
        const right = r.markers.map((m, j) => m.label || String.fromCharCode(65 + j)).join(" → ");
        finish(r, ok, ok ? "" : `The order is ${right}.`);
      }
      return;
    }
    if (e.target.closest("#order-clear") && !run.answered) {
      run.order = [];
      document.querySelectorAll(".marker").forEach((b) => { b.classList.remove("picked"); delete b.dataset.seq; });
      document.getElementById("order-line").innerHTML = `Your order: <span class="muted">tap the markers</span>`;
      return;
    }

    const stage = e.target.closest("#stage");
    if (stage && !run.answered && (r.mode === "tap" || r.mode === "match")) {
      const pt = stagePoint(e);
      if (r.mode === "tap") {
        const ok = r.targets.some((t) => hit(pt, t, pt.rect));
        mark(pt.x, pt.y, ok ? "good" : "bad", ok ? "✓" : "✕");
        finish(r, ok);
      } else {
        const idx = r.targets.findIndex((t) => hit(pt, t, pt.rect));
        if (idx >= 0 && !run.match.includes(idx)) {
          run.match.push(idx);
          mark(r.targets[idx].x, r.targets[idx].y, "good", "✓");
        } else if (idx < 0) {
          mark(pt.x, pt.y, "bad", "✕");
          finish(r, false, "That spot isn't one of the pair.");
          return;
        }
        const line = document.getElementById("match-line");
        if (line) line.textContent = `Tapped: ${run.match.length} of 2`;
        if (run.match.length === r.targets.length) finish(r, true);
      }
    }
  });

  function renderResult() {
    const s = D.sessions.find((x) => x.id === run.session);
    const solved = run.ids.filter((id) => run.results[id] === "solved").length;
    const si = D.sessions.indexOf(s);
    const nextS = D.sessions[si + 1];
    play.innerHTML = `<div class="viewer-top"><button class="back" id="to-sessions" type="button">‹ Sessions</button><span class="step-label">${N.esc(s.title)}</span></div>
      <section class="card result-card">
        <div class="result-ring" style="--p:${(solved / run.ids.length) * 100}"><span>${solved}/${run.ids.length}</span></div>
        <h2>${solved === run.ids.length ? "All five solved." : `${solved} of ${run.ids.length} solved this time.`}</h2>
        <div class="result-dots">${run.ids.map((id, i) => `<span class="pdot ${run.results[id] || ""}" title="Round ${i + 1}">${run.results[id] === "solved" ? "✓" : "·"}</span>`).join("")}</div>
        <p>${solved === run.ids.length ? "You read every picture in this session." : "Replay the ones you missed. The reason under each answer is the part worth keeping."}</p>
        <div class="controls">
          <button type="button" class="btn" id="again">Play this session again</button>
          ${nextS ? `<button type="button" class="btn primary" data-next-session="${nextS.id}">Next session ›</button>` : `<button type="button" class="btn primary" id="to-sessions">Back to sessions</button>`}
        </div>
      </section>`;
    window.scrollTo({ top: 0 });
  }

  home.addEventListener("click", (e) => {
    const b = e.target.closest("[data-start]");
    if (b) { startSession(b.dataset.start, Number(b.dataset.at || 0)); return; }
    if (e.target.closest("#reset-progress")) { saveProgress({}); renderHome(); }
  });

  N.load("drills").then((d) => {
    D = d;
    renderHome();
    if (location.hash === "#credits-fold") { const f = document.getElementById("credits-fold"); f.open = true; f.scrollIntoView(); }
    const want = new URLSearchParams(location.search).get("session");
    const wantRound = new URLSearchParams(location.search).get("round");
    const rr = wantRound && D.rounds.find((r) => r.id === wantRound);
    if (rr) startSession(rr.session, roundsOf(rr.session).indexOf(rr));
    else if (want && D.sessions.some((s) => s.id === want)) startSession(want, 0);
  }).catch((e) => N.fail(document.getElementById("session-list"), e));
})();
