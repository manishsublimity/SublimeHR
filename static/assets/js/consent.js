/* Cookie notice. Google Analytics, the Meta Pixel and any extra head script load only after the visitor accepts.
   The settings come from the page (#ck-cfg, written by headExtra in src/cms.mjs). The answer is kept for a year. */
(function () {
  "use strict";
  var el = document.getElementById("ck-cfg"); if (!el) return;
  var cfg = JSON.parse(el.textContent), KEY = "shr-consent", YEAR = 365 * 864e5, loaded = false, box = null;
  function saved() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && Date.now() - v.at < YEAR ? v.a : ""; } catch (e) { return ""; }
  }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify({ a: a, at: Date.now() })); } catch (e) { /* private window */ } }
  // the forms ask this before they pass anything on for ads
  window.shrConsent = function () { return loaded && saved() !== "no" ? "yes" : "no"; };

  function script(src) { var s = document.createElement("script"); s.async = true; s.src = src; document.head.appendChild(s); }
  function load() {
    if (loaded) return; loaded = true;
    if (cfg.ga4) {
      window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date()); window.gtag("config", cfg.ga4);
      script("https://www.googletagmanager.com/gtag/js?id=" + cfg.ga4);
    }
    if (cfg.pixel && !window.fbq) {
      var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!window._fbq) window._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      script("https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", cfg.pixel); window.fbq("track", "PageView");
    }
    if (cfg.head) document.head.appendChild(document.createRange().createContextualFragment(cfg.head));
  }
  function forget() {
    var host = location.hostname.replace(/^www\./, "");
    document.cookie.split("; ").forEach(function (c) {
      var name = c.split("=")[0]; if (!/^(_ga|_gid|_gat|_fbp|_fbc)/.test(name)) return;
      ["", "; domain=" + host, "; domain=." + host].forEach(function (d) { document.cookie = name + "=; max-age=0; path=/" + d; });
    });
  }
  function answer(a) {
    save(a); close();
    if (a === "yes") load();
    else { forget(); if (loaded) location.reload(); } // a script that already runs only stops with a fresh page
  }
  function close() { if (box) { box.remove(); box = null; } }
  function make(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function open(focus) {
    if (box) return;
    box = make("section", "cookienote"); box.setAttribute("aria-label", cfg.title);
    var p = make("p", "cookienote__text", cfg.text + " "), a = make("a", "", cfg.link); a.href = "/privacy/"; p.appendChild(a);
    var row = make("div", "cookienote__row"), no = make("button", "cookienote__btn", cfg.no), yes = make("button", "cookienote__btn cookienote__btn--yes", cfg.yes);
    no.type = yes.type = "button"; no.onclick = function () { answer("no"); }; yes.onclick = function () { answer("yes"); };
    row.appendChild(no); row.appendChild(yes);
    box.appendChild(make("h2", "cookienote__title", cfg.title)); box.appendChild(p); box.appendChild(row);
    document.body.appendChild(box);
    if (focus) no.focus();
  }
  // "Cookie settings" beside Privacy and Terms, so an answer can be changed at any time
  var nav = document.querySelector('.footer__bar nav, .foot2__bar nav');
  if (nav) {
    var link = make("a", "", cfg.settings); link.href = "#cookie-settings"; link.setAttribute("role", "button");
    link.addEventListener("click", function (e) { e.preventDefault(); open(true); }); nav.appendChild(link);
  }
  var was = saved();
  if (was === "yes") load();
  else if (!was && !navigator.globalPrivacyControl) open(false); // a browser that says "do not share" is not asked
})();
