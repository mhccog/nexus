/* Nexus shared helpers: layout chrome, safe markdown-lite rendering, data loading, service worker. */
(function () {
  "use strict";
  const N = (window.Nexus = window.Nexus || {});

  N.DOMAINS = [
    "Money & Markets", "Supply Chains & Trade", "Everyday Life", "Tech & AI",
    "History & Geopolitics", "Energy & Resources", "Politics & Law", "Human Behaviour", "Science & Nature"
  ];
  N.DOMAIN_COLORS = {
    "Money & Markets": "#059669",
    "Supply Chains & Trade": "#0284C7",
    "Everyday Life": "#DB2777",
    "Tech & AI": "#4F46E5",
    "History & Geopolitics": "#B45309",
    "Energy & Resources": "#EA580C",
    "Politics & Law": "#7C3AED",
    "Human Behaviour": "#0D9488",
    "Science & Nature": "#65A30D"
  };
  N.domainColor = (d) => N.DOMAIN_COLORS[d] || "#64748B";

  N.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Minimal inline markdown: **bold** and *italic*, after escaping. Keeps the source text intact.
  N.md = (s) => N.esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");
  N.cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

  N.sayBox = (sb) => sb ? `<div class="say"><div class="say-h">✦ Say it better</div>
      <p><span class="k">Quick version:</span> ${N.md(sb.quick)}</p>
      <p class="clearer"><span class="k">Clearer version:</span> ${N.md(sb.clearer)}</p>
      <p class="why"><span class="k">Why:</span> ${N.md(sb.why)}</p></div>` : "";

  N.wordsList = (words) => `<div class="words">${words.map((w) => `<div class="word"><b>${N.esc(w.term)}</b><span class="m">${N.md(w.meaning)}</span><span class="s">Say it: “${N.esc(w.say)}”</span></div>`).join("")}</div>`;

  N.domainBadge = (d) => `<span class="badge dom" style="--dc:${N.domainColor(d)}"><span class="dot"></span>${N.esc(d)}</span>`;
  N.orderLabel = (o) => ({ 1: "1st order", 2: "2nd order", 3: "3rd order" }[o] || `Order ${o}`);
  N.orderBadge = (o) => `<span class="badge order o${Number(o)}">${N.orderLabel(o)}</span>`;
  N.evidenceBadge = (s) => `<span class="badge ${s === "mixed-evidence" ? "mixed" : "good"}">${s === "mixed-evidence" ? "◐" : "✓"} ${N.esc(s)}</span>`;

  const cache = {};
  N.load = (name) => {
    if (!cache[name]) {
      cache[name] = fetch(`./data/${name}.json`).then((r) => { if (!r.ok) throw new Error(`Could not load ${name}.json (${r.status})`); return r.json(); });
    }
    return cache[name];
  };

  N.fail = (el, err) => {
    if (el) el.innerHTML = `<div class="card empty">Couldn't load this section. ${N.esc(err && err.message ? err.message : err)}</div>`;
    console.error(err);
  };

  // Chrome: top bar, bottom tab bar, footer
  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/></svg>',
    drills: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/></svg>',
    chain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 14.5 14.5 9.5"/><path d="M8 12 6 14a3.5 3.5 0 0 0 5 5l2-2"/><path d="M16 12l2-2a3.5 3.5 0 0 0-5-5l-2 2"/></svg>',
    web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="17" r="2.2"/><circle cx="19" cy="17" r="2.2"/><circle cx="12" cy="12.5" r="1.6"/><path d="M12 7.2v3.7M10.6 13.4 6.6 15.6M13.4 13.4l4 2.2"/></svg>',
    models: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12.5 9 5 9-5"/><path d="m3 16.5 9 5 9-5"/></svg>',
    learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10.5 9.5 4.5 2.5-4.5 2.5z"/></svg>'
  };
  const NAV = [
    ["home", "./index.html", "Home"],
    ["drills", "./drills.html", "Drills"],
    ["chain", "./chain.html", "Trace"],
    ["web", "./web.html", "Web"],
    ["models", "./models.html", "Models"],
    ["learn", "./learn.html", "Learn"]
  ];
  const NAV_FULL = { home: "Home", drills: "Drills", chain: "Trace the Chain", web: "Connection Web", models: "Models", learn: "Learn & Watch" };

  N.mountChrome = () => {
    const page = document.body.dataset.page;
    const top = document.querySelector("[data-top]");
    if (top) {
      top.className = "top";
      top.innerHTML = `<div class="top-in"><a class="brand" href="./index.html"><img src="./favicon.svg" alt="" width="30" height="30">Nexus<small>how things connect</small></a>
        <nav class="top-nav" aria-label="Main">${NAV.map(([k, href]) => `<a href="${href}"${k === page ? ' aria-current="page"' : ""}>${NAV_FULL[k]}</a>`).join("")}</nav></div>`;
    }
    const tabs = document.querySelector("[data-tabs]");
    if (tabs) {
      tabs.className = "tabs";
      tabs.setAttribute("aria-label", "Main");
      tabs.innerHTML = NAV.map(([k, href, label]) => `<a href="${href}"${k === page ? ' aria-current="page"' : ""}>${ICONS[k]}<span>${label}</span></a>`).join("");
    }
    const foot = document.querySelector("[data-foot]");
    if (foot) {
      foot.className = "site";
      foot.innerHTML = `Nexus · learn how everything connects. Every chain carries its evidence rating and sources. Works offline once loaded. <a href="./drills.html#credits-fold">Picture credits</a>`;
    }
  };

  N.registerSW = () => {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch((e) => console.warn("Service worker not registered:", e));
    });
  };

  document.addEventListener("DOMContentLoaded", () => { N.mountChrome(); N.registerSW(); });
})();
