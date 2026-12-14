// SublimeHR admin panel: one small app, hash routes, talks to /admin/api. All user text goes in via textContent.
const app = document.querySelector("[data-app]");
const toastEl = document.querySelector("[data-toast]");
const S = { me: null, icons: null, dirty: false };

/* ---------------- helpers ---------------- */
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
const svg = (name) => { const s = h("span", { html: ICONS[name] || "" }); return s.firstElementChild || s; };
const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/></svg>',
  pages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/></svg>',
  google: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7z"/></svg>',
  photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/></svg>',
  menu: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/></svg>'
};
async function api(path, opts = {}) {
  const res = await fetch("/admin/api" + path, { credentials: "same-origin", headers: opts.body && !(opts.body instanceof Blob) ? { "Content-Type": "application/json" } : opts.headers, ...opts, body: opts.body && !(opts.body instanceof Blob) ? JSON.stringify(opts.body) : opts.body });
  let data = {};
  try { data = await res.json(); } catch { /* not json */ }
  if (res.status === 401 && path !== "/login") { S.me = null; renderLogin(); throw new Error("signed out"); }
  if (!res.ok || data.ok === false) throw new Error(data.error || (data.errors || []).join(" ") || "The server said no (" + res.status + ").");
  return data;
}
let toastT;
function toast(msg, bad = false) {
  toastEl.textContent = msg; toastEl.hidden = false; toastEl.classList.toggle("is-bad", bad);
  clearTimeout(toastT); toastT = setTimeout(() => (toastEl.hidden = true), bad ? 6000 : 3200);
}
const fail = (e) => { if (e.message !== "signed out") toast(e.message, true); };
const when = (d) => { if (!d) return ""; const t = new Date(d), s = (Date.now() - t) / 1000; if (s < 60) return "just now"; if (s < 3600) return Math.floor(s / 60) + " min ago"; if (s < 86400) return Math.floor(s / 3600) + " h ago"; if (s < 86400 * 7) return Math.floor(s / 86400) + " d ago"; return t.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); };
const dateTime = (d) => new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const human = (k) => String(k).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").replace(/^./, (c) => c.toUpperCase());
const clone = (v) => JSON.parse(JSON.stringify(v));
const strip = (s) => String(s ?? "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ");

/* which live page shows a group, for the preview */
const PREVIEW = { "Home page": "/", "Module pages": "/software/payroll/", "Industries page": "/industries/", "Pricing page": "/pricing/", "Integrations page": "/integrations/", "Contact page": "/contact/", "About page": "/about/", "Custom development page": "/custom-development/", "FAQ page": "/faq/", "Book a demo page": "/book-demo/", "Get pricing page": "/get-pricing/", "Features page": "/features/", "Header & footer": "/", Forms: "/contact/", "Site settings": "/", "Privacy & terms": "/privacy/", "Page not found": "/404.html" };
const GROUP_ICON = { "Home page": "home", "Site settings": "gear", Forms: "inbox", "Header & footer": "pages" };
const GROUP_TEXT = {
  "Home page": "Hero, industry stories, dashboard, demos, flip cards, roles, modules, numbers, Subi chat and closing band.",
  "Module pages": "The ten software pages: names, taglines, problems, features, FAQs and the shared section headings.",
  "Site settings": "Company name, phone, WhatsApp, logo, share picture and the form address.",
  "Header & footer": "Menu labels, footer text, footer link columns and legal links.",
  Forms: "Country codes, contact topics and the demo agenda.",
  "Industries page": "The ten industry cards, the hero and the section headings.",
  "Pricing page": "Plans, prices, the comparison table, the cost calculator and the closing band.",
  "Integrations page": "Every integration, the hub, the hero and the closing band.",
  "Contact page": "Hero, form labels and the other ways to reach the team.",
  "About page": "Story, mission, vision, the essentials tiles and the reasons list.",
  "Custom development page": "Areas you build, the process steps, the hero and the closing band.",
  "FAQ page": "Every question and answer, and the ones shown on the home page.",
  "Book a demo page": "Hero, form labels and what happens in the 30 minutes.",
  "Get pricing page": "Hero, form labels and what the quote includes.",
  "Features page": "The modules overview: hero, rows and the closing band.",
  "Privacy & terms": "The privacy policy and the terms of use, section by section.",
  "Page not found": "The text people see on a broken or old address."
};
const SECTION_NAMES = { hero: "Hero", head: "Browser tab", prod: "Dashboard section", rhythm: "Industry rhythm", movie: "Phone walkthrough", day: "One day timeline", lab: "Try it live", peek: "Flip cards", roles: "Role screens", mods: "Modules grid", why: "Why SublimeHR", score: "Numbers", ask: "Ask Subi", meet: "Closing band", subi: "Subi helper", sound: "Sound", letter: "Offer letter demo", ba: "Before and after", cap: "Capabilities", scen: "Where it shines", stack: "Industry cards", glance: "At a glance", cta: "Closing band", calc: "Cost calculator", table: "Comparison table", hub: "Integration hub", form: "Form", more: "More ways to reach us", story: "Our story", offer: "Essentials", mission: "Mission", vision: "Vision", areas: "Areas", process: "Process", explorer: "FAQ explorer", agenda: "Agenda", incl: "Included", rows: "Module rows", reports: "Reports", grid: "Modules grid" };

function confirmLeave() { return !S.dirty || confirm("You have changes that are not saved. Leave without saving?"); }
window.addEventListener("beforeunload", (e) => { if (S.dirty) { e.preventDefault(); e.returnValue = ""; } });

/* ---------------- login ---------------- */
function renderLogin(msg = "") {
  document.title = "Sign in | SublimeHR admin";
  const err = h("p", { class: "adm-err", role: "alert", hidden: !msg }, msg);
  const user = h("input", { class: "adm-in", id: "lg-u", autocomplete: "username", required: true });
  const pw = h("input", { class: "adm-in", id: "lg-p", type: "password", autocomplete: "current-password", required: true });
  const btn = h("button", { class: "adm-btn adm-btn--go adm-btn--lg adm-btn--wide", type: "submit" }, "Sign in");
  const form = h("form", { onsubmit: async (e) => {
    e.preventDefault(); btn.disabled = true; err.hidden = true;
    try { const r = await api("/login", { method: "POST", body: { username: user.value, password: pw.value } }); S.me = r.user; location.hash = location.hash || "#/"; boot(); }
    catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; pw.select(); }
  } },
    h("div", { class: "adm-head__t" }, h("h2", { class: "adm-h1" }, "Sign in"), h("p", { class: "adm-lead" }, "Edit the website, read enquiries and check Google settings.")),
    err,
    h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "lg-u" }, "Username"), user),
    h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "lg-p" }, "Password"), pw),
    btn);
  app.replaceChildren(h("div", { class: "adm-login" },
    h("div", { class: "adm-login__art" },
      h("a", { class: "adm-brand", href: "/" }, h("img", { src: "/assets/img/sublimehr-logo.png", alt: "" }), h("span", {}, "Sublime", h("b", {}, "HR"))),
      h("h1", {}, "Your website, one save away."),
      h("ul", { class: "adm-login__live" }, ["Every heading and paragraph", "Modules, pricing and FAQ", "Google titles for every page", "Enquiries from every form"].map((t) => h("li", {}, h("i"), t))),
      h("p", {}, "Changes go live on sublimehr.com as soon as you save.")),
    h("div", { class: "adm-login__form" }, form)));
  user.focus();
}

/* ---------------- shell ---------------- */
const NAV = [
  ["#/", "home", "Dashboard"], ["#/pages", "pages", "Pages & content"], ["#/seo", "google", "Google & SEO"], ["#/enquiries", "inbox", "Enquiries"], ["#/media", "photo", "Photos"],
  ["#/settings", "gear", "Site settings", true], ["#/users", "users", "Users", true], ["#/activity", "clock", "Activity"]
];
let newCount = 0;
function shell(title, crumb, acts, ...body) {
  const route = location.hash.split("/").slice(0, 2).join("/") || "#/";
  const nav = h("nav", { class: "adm-nav", "aria-label": "Admin" },
    NAV.filter((n) => !n[3] || S.me.role === "admin").map(([href, ic, label]) => h("a", { href, "aria-current": (route === href || (href === "#/" && route === "#")) ? "page" : null }, svg(ic), label, label === "Enquiries" && newCount ? h("em", {}, newCount) : null)));
  const shellEl = h("div", { class: "adm-shell" });
  const brand = () => h("a", { class: "adm-brand", href: "#/" }, h("img", { src: "/assets/img/sublimehr-logo.png", alt: "" }), h("span", {}, "Sublime", h("b", {}, "HR"), h("small", {}, "Admin panel")));
  shellEl.append(
    h("aside", { class: "adm-rail" }, brand(), nav,
      h("div", { class: "adm-rail__foot" },
        h("div", { class: "adm-me" }, h("i", {}, (S.me.name || "?").slice(0, 2).toUpperCase()), h("span", {}, h("b", {}, S.me.name), h("small", {}, S.me.role === "admin" ? "Admin" : "Editor"))),
        h("div", { class: "adm-rail__links" }, h("a", { href: "/", target: "_blank", rel: "noopener" }, "View website"), h("a", { href: "#/account" }, "My account"), h("button", { type: "button", onclick: async () => { await api("/logout", { method: "POST" }); S.me = null; renderLogin(); } }, "Sign out")))),
    h("div", { class: "adm-body" },
      h("div", { class: "adm-top" }, brand(), h("button", { type: "button", "aria-label": "Open the menu", onclick: () => shellEl.classList.toggle("is-menu") }, svg("menu"))),
      h("main", { class: "adm-main", id: "main" },
        h("header", { class: "adm-head" }, h("div", { class: "adm-head__t" }, crumb ? h("p", { class: "adm-crumb" }, crumb) : null, h("h1", { class: "adm-h1" }, title)), acts ? h("div", { class: "adm-head__acts" }, acts) : null),
        ...body)));
  shellEl.addEventListener("click", (e) => { if (e.target.closest(".adm-nav a")) shellEl.classList.remove("is-menu"); });
  document.title = title + " | SublimeHR admin";
  app.replaceChildren(shellEl);
  window.scrollTo(0, 0);
  return shellEl;
}
const crumbs = (...parts) => h("span", {}, parts.map((p, i) => [i ? " / " : "", Array.isArray(p) ? h("a", { href: p[1] }, p[0]) : p]));

/* ---------------- dashboard ---------------- */
async function viewDashboard() {
  let days = +(sessionStorage.getItem("adm-days") || 30);
  const box = h("div", { class: "adm-grid" });
  shell(`Hello, ${S.me.name.split(" ")[0]}`, "Dashboard", h("a", { class: "adm-btn adm-btn--go", href: "#/pages" }, "Edit the website"), box);
  async function load() {
    const d = await api("/overview?days=" + days);
    newCount = (d.byStatus.find((x) => x._id === "new") || {}).n || 0;
    const change = d.inPrev ? Math.round(((d.inPeriod - d.inPrev) / d.inPrev) * 100) : null;
    const seg = h("div", { class: "adm-seg", role: "group", "aria-label": "Period" }, [[7, "7 days"], [30, "30 days"], [90, "90 days"], [365, "1 year"]].map(([n, l]) => h("button", { type: "button", "aria-pressed": String(n === days), onclick: () => { days = n; sessionStorage.setItem("adm-days", n); load().catch(fail); } }, l)));
    // chart: one bar per day
    const map = Object.fromEntries(d.byDay.map((x) => [x._id, x.n]));
    const bars = [], max = Math.max(1, ...d.byDay.map((x) => x.n));
    for (let i = days - 1; i >= 0; i--) { const dt = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10), n = map[dt] || 0; bars.push(h("i", { style: `height:${(n / max) * 100}%`, "data-n": n, title: `${dt}: ${n} enquir${n === 1 ? "y" : "ies"}` })); }
    box.replaceChildren(
      h("div", { class: "adm-grid adm-grid--4" },
        h("div", { class: "adm-card adm-stat adm-stat--sun" }, h("b", {}, newCount), h("span", {}, "Unread enquiries"), h("small", {}, h("a", { href: "#/enquiries?status=new" }, "Open the inbox"))),
        h("div", { class: "adm-card adm-stat" }, h("b", {}, d.inPeriod), h("span", {}, `Enquiries, last ${days === 365 ? "12 months" : days + " days"}`), h("small", { class: change == null ? "" : change >= 0 ? "adm-up" : "adm-down" }, change == null ? `${d.total} in all` : `${change >= 0 ? "+" : ""}${change}% on the period before`)),
        h("div", { class: "adm-card adm-stat adm-stat--mint" }, h("b", {}, `${d.seo.good}/${d.seo.pages}`), h("span", {}, "Pages ready for Google"), h("small", {}, d.seo.bad ? `${d.seo.bad} need attention` : "No page needs attention")),
        h("div", { class: "adm-card adm-stat adm-stat--lilac" }, h("b", {}, d.edited), h("span", {}, "Fields changed in the panel"), h("small", {}, `of ${d.fields} editable fields`))),
      h("div", { class: "adm-grid adm-grid--2" },
        h("section", { class: "adm-card" }, h("div", { class: "adm-card__h" }, h("h2", { class: "adm-h2" }, "Enquiries over time"), seg),
          d.inPeriod ? [
            h("div", { class: "adm-chart", role: "img", "aria-label": `Enquiries per day, last ${days} days, ${d.inPeriod} in all` }, bars),
            h("div", { class: "adm-chart__x" }, h("span", {}, new Date(Date.now() - (days - 1) * 864e5).toLocaleDateString(undefined, { day: "numeric", month: "short" })), h("span", {}, "Today")),
            h("ul", { class: "adm-list" }, d.byForm.map((f) => h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, f._id)), h("span", { class: "adm-pill" }, f.n))))
          ] : h("p", { class: "adm-empty" }, "No enquiries in this period yet. The chart fills in as forms come in.")),
        h("section", { class: "adm-card" }, h("div", { class: "adm-card__h" }, h("h2", { class: "adm-h2" }, "Latest enquiries"), h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "#/enquiries" }, "See all")),
          h("ul", { class: "adm-list" }, d.latest.length ? d.latest.map((e) => h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, e.name + (e.company ? ", " + e.company : "")), h("small", {}, `${e.ref} · ${e.formName} · ${when(e.createdAt)}`)), h("span", { class: "adm-pill adm-pill--" + e.status }, human(e.status)))) : h("li", { class: "adm-empty" }, "Enquiries from the website forms show up here.")))),
      h("div", { class: "adm-grid adm-grid--2" },
        h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "Recent changes"),
          h("ul", { class: "adm-list" }, d.recent.length ? d.recent.map((a) => h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, `${a.by} ${a.action} ${a.target}`), h("small", {}, (a.detail ? a.detail + " · " : "") + when(a.at))))) : h("li", { class: "adm-empty" }, "Nothing changed yet. Edits show up here with who made them."))),
        h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "Website"),
          h("ul", { class: "adm-list" },
            h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, "Last published"), h("small", {}, d.build.last ? `${when(d.build.last.at)}, in ${d.build.last.ms} ms` : "Not since the server started")), h("span", { class: "adm-pill adm-pill--" + (d.build.last?.ok === false ? "bad" : "ok") }, d.build.last?.ok === false ? "Failed" : "Live")),
            h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, "Photos"), h("small", {}, `${d.media} uploaded`)), h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "#/media" }, "Open")),
            h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, "Enquiries in all"), h("small", {}, "Every form on the website")), h("span", { class: "adm-pill" }, d.total))),
          h("button", { class: "adm-btn adm-btn--ghost", type: "button", onclick: async (e) => { e.target.disabled = true; try { await api("/build", { method: "POST" }); toast("Website published again"); load(); } catch (x) { fail(x); } e.target.disabled = false; } }, "Publish the website again"))));
  }
  await load();
}

/* ---------------- pages & content ---------------- */
async function viewPages() {
  const { groups } = await api("/sections");
  const order = Object.keys(PREVIEW);
  groups.sort((a, b) => (order.indexOf(a.name) + 1 || 99) - (order.indexOf(b.name) + 1 || 99));
  const q = h("input", { class: "adm-in", type: "search", placeholder: "Find any text on the website", "aria-label": "Find any text on the website" });
  const hits = h("div", { hidden: true });
  let timer;
  q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(async () => {
    hits.hidden = q.value.trim().length < 2;
    if (hits.hidden) return hits.replaceChildren();
    const r = await api("/search?q=" + encodeURIComponent(q.value.trim()));
    hits.replaceChildren(h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, r.hits.length ? `${r.hits.length} match${r.hits.length > 1 ? "es" : ""}` : "No match"),
      h("ul", { class: "adm-list" }, r.hits.map((x) => h("li", {}, h("a", { class: "adm-list__main", href: x.type === "text" ? `#/page/${encodeURIComponent(x.group)}?f=${encodeURIComponent(x.key)}` : `#/block/${encodeURIComponent(x.key)}` }, h("b", {}, x.type === "text" ? `${x.group}: ${x.key}` : x.label), h("small", {}, strip(x.snippet) || x.group)))))));
  }, 250); });
  shell("Pages & content", "Everything on the website", null,
    h("div", { class: "adm-search" }, svg("google"), q), hits,
    h("div", { class: "adm-pages" }, groups.map((g) => {
      const edited = g.blocks.filter((b) => b.edited).length + g.textsEdited;
      return h("a", { class: "adm-card adm-pg", href: "#/page/" + encodeURIComponent(g.name) },
        h("div", { class: "adm-pg__row" }, h("span", { class: "adm-pg__ic" }, svg(GROUP_ICON[g.name] || "pages")), h("h2", { class: "adm-h3" }, g.name)),
        GROUP_TEXT[g.name] ? h("p", {}, GROUP_TEXT[g.name]) : null,
        h("div", { class: "adm-pg__meta" }, g.texts ? h("span", { class: "adm-pill" }, `${g.texts} texts`) : null, g.blocks.length ? h("span", { class: "adm-pill" }, `${g.blocks.length} block${g.blocks.length > 1 ? "s" : ""}`) : null, edited ? h("span", { class: "adm-pill adm-pill--edited" }, `${edited} changed`) : null));
    })));
}

function previewPane(path, { phone = false } = {}) {
  const frame = h("iframe", { title: "Live preview of " + path, src: path, loading: "lazy" });
  const wrap = h("div", { class: "adm-prev__frame", "data-w": phone ? "phone" : "desk" }, frame, h("div", { class: "adm-prev__busy" }, "Publishing…"));
  const seg = h("div", { class: "adm-seg", role: "group", "aria-label": "Preview size" }, [["desk", "Desktop"], ["phone", "Phone"]].map(([k, l]) => h("button", { type: "button", "aria-pressed": String(wrap.dataset.w === k), onclick: (e) => { wrap.dataset.w = k; seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.target))); } }, l)));
  const el = h("aside", { class: "adm-prev", "aria-label": "Live preview" }, h("div", { class: "adm-prev__bar" }, h("b", {}, "Live page"), seg, h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: path, target: "_blank", rel: "noopener" }, "Open", svg("ext"))), wrap);
  return { el, busy: (on) => wrap.classList.toggle("is-busy", on), reload: () => { try { frame.contentWindow.location.reload(); } catch { frame.src = path; } } };
}

async function viewGroup(name, focusKey) {
  const [{ groups }, { texts }] = await Promise.all([api("/sections"), api("/texts?group=" + encodeURIComponent(name))]);
  const g = groups.find((x) => x.name === name) || { blocks: [] };
  const prev = previewPane(PREVIEW[name] || "/");
  const changes = {};
  const saveMsg = h("span", { class: "adm-save__msg" }, "All changes are live.");
  const saveBtn = h("button", { class: "adm-btn adm-btn--go", type: "button", disabled: true }, "Save and publish");
  const mark = () => { const n = Object.keys(changes).length; S.dirty = n > 0; saveBtn.disabled = !n; saveMsg.textContent = n ? `${n} change${n > 1 ? "s" : ""} not saved yet` : "All changes are live."; saveMsg.classList.toggle("is-dirty", !!n); };
  saveBtn.onclick = async () => {
    saveBtn.disabled = true; prev.busy(true);
    try { const r = await api("/texts", { method: "PUT", body: { group: name, changes } }); for (const k in changes) delete changes[k]; mark(); toast(r.changed ? "Saved. The website is updated." : "Nothing to save"); prev.reload(); route(); }
    catch (e) { fail(e); saveBtn.disabled = false; } finally { prev.busy(false); }
  };
  // texts, grouped by section (the second part of the key)
  const bySec = {};
  for (const t of texts) { const parts = t.key.split("."); const sec = parts.length > 2 ? parts[1] : "general"; (bySec[sec] ||= []).push(t); }
  const field = (t) => {
    const id = "f-" + t.key.replace(/\W/g, "-");
    const long = t.default.length > 70 || t.value.length > 70 || /\n/.test(t.value);
    const inp = h(long ? "textarea" : "input", { class: (long ? "adm-ta" : "adm-in") + (t.edited ? " is-edited" : ""), id, rows: long ? Math.min(8, Math.ceil(t.value.length / 70) + 1) : null });
    inp.value = t.value;
    inp.addEventListener("input", () => { if (inp.value === t.value) delete changes[t.key]; else changes[t.key] = inp.value; inp.classList.toggle("is-edited", inp.value !== t.default); mark(); });
    const last = t.key.split(".").pop();
    const label = human(last.replace(/(\d+)$/, " $1"));
    const acts = h("span", { class: "adm-field__acts" },
      t.edited ? h("button", { class: "adm-link", type: "button", onclick: () => { inp.value = t.default; inp.dispatchEvent(new Event("input")); } }, "Use original") : null,
      h("button", { class: "adm-link", type: "button", onclick: () => historyDialog("t:" + t.key, label) }, "History"));
    const help = [t.plain ? "Plain text only (it sits inside a tooltip or a field)." : "", t.vars.length ? `Keep ${t.vars.map((v) => `{${v}}`).join(" and ")} where the module name or number goes.` : "", t.edited && t.updatedBy ? `Changed by ${t.updatedBy}, ${when(t.updatedAt)}.` : ""].filter(Boolean).join(" ");
    return h("div", { class: "adm-field", "data-key": t.key }, h("div", { class: "adm-field__top" }, h("label", { for: id }, label), t.edited ? h("span", { class: "adm-pill adm-pill--edited" }, "Changed") : null, acts), inp, help ? h("p", { class: "adm-help" }, help) : null);
  };
  const textCard = texts.length ? h("section", { class: "adm-card" },
    h("div", { class: "adm-card__h" }, h("h2", { class: "adm-h2" }, "Headings and text"), h("span", { class: "adm-small" }, `${texts.length} fields`)),
    h("p", { class: "adm-help" }, "Simple HTML works here: <b>bold</b>, <br> for a new line, <a href=\"/contact/\">links</a>."),
    Object.entries(bySec).map(([sec, list]) => h("div", { class: "adm-sect" }, h("h3", { class: "adm-h3" }, SECTION_NAMES[sec] || human(sec)), list.map(field))),
    h("div", { class: "adm-save" }, saveMsg, saveBtn)) : null;
  const blockCard = g.blocks.length ? h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, texts.length ? "Lists, cards and tables" : "Content"),
    h("div", { class: "adm-blocks" }, g.blocks.map((b) => h("a", { class: "adm-blk", href: "#/block/" + encodeURIComponent(b.key) }, h("b", {}, b.label), b.help ? h("small", {}, b.help) : null, b.edited ? h("span", { class: "adm-pill adm-pill--edited" }, `Changed ${when(b.updatedAt)}`) : null)))) : null;
  shell(name, crumbs(["Pages & content", "#/pages"], name), null,
    h("div", { class: "adm-split" }, h("div", { class: "adm-grid" }, blockCard, textCard), prev.el));
  if (focusKey) { const el = document.querySelector(`[data-key="${CSS.escape(focusKey)}"]`); if (el) { el.scrollIntoView({ block: "center" }); el.querySelector("input,textarea")?.focus(); } }
}

/* ---------------- generic block editor ---------------- */
const isImg = (k, v) => typeof v === "string" && (/\.(png|jpe?g|webp|gif|svg|avif)(\?|$)/i.test(v) || /^(logo|ogImage|image|photo)$/i.test(k));
const isColor = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
function blankLike(v) {
  if (Array.isArray(v)) return v.length && !v.every((x) => typeof x !== "object") ? [] : v.map((x) => (typeof x === "number" ? 0 : ""));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === "string" ? "" : typeof x === "number" ? 0 : typeof x === "boolean" ? false : Array.isArray(x) ? [] : x && typeof x === "object" ? blankLike(x) : x]));
  return typeof v === "number" ? 0 : "";
}
function titleOf(v, meta, i) {
  if (v && typeof v === "object" && !Array.isArray(v)) return strip(v[meta.title] || v.name || v.title || v.key || v.slug || v.group || Object.values(v).find((x) => typeof x === "string") || `Item ${i + 1}`);
  if (Array.isArray(v)) { const s = v.find((x) => typeof x === "string" && x.length > 1 && !/^#|^\//.test(x) && x.length < 90 && !/^[a-z-]+$/.test(x)) || v.find((x) => typeof x === "string"); return strip(s || `Row ${i + 1}`); }
  return strip(v);
}
function editor(root, meta, onChange) {
  // renders root (any JSON) into a form; edits write straight into root
  const colsFor = (arr, depth) => (depth <= 1 || arr.length === 2 && typeof arr[0] === "string" && arr[0].endsWith("?") ? meta.cols : null);
  function input(get, set, key, label, id) {
    const v = get();
    const wrapL = (el, extra) => h("div", { class: "adm-field" }, h("div", { class: "adm-field__top" }, h("label", { for: id }, label), extra), el);
    if (typeof v === "boolean") { const c = h("input", { type: "checkbox", id }); c.checked = v; c.onchange = () => { set(c.checked); onChange(); }; return h("label", { class: "adm-check" }, c, label); }
    if (typeof v === "number") { const n = h("input", { class: "adm-in", type: "number", id, step: "any" }); n.value = v; n.oninput = () => { set(n.value === "" ? 0 : +n.value); onChange(); }; return wrapL(n); }
    const s = v == null ? "" : String(v);
    if (/^icon$/i.test(key) || /^icon/i.test(label)) {
      const prevI = h("i", { html: S.icons?.[s] || "" });
      const inp = h("input", { class: "adm-in", id, value: s }); inp.value = s;
      inp.oninput = () => { set(inp.value); prevI.innerHTML = S.icons?.[inp.value] || ""; onChange(); };
      return wrapL(h("div", { class: "adm-iconpick" }, prevI, inp, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => iconDialog(inp.value, (name) => { inp.value = name; inp.dispatchEvent(new Event("input")); }) }, "Choose")));
    }
    if (isColor(s)) {
      const c = h("input", { type: "color", "aria-label": label + " colour" }), t = h("input", { class: "adm-in", id }); c.value = s; t.value = s;
      c.oninput = () => { t.value = c.value.toUpperCase(); set(t.value); onChange(); }; t.oninput = () => { if (isColor(t.value)) c.value = t.value; set(t.value); onChange(); };
      return wrapL(h("div", { class: "adm-color" }, c, t));
    }
    const long = s.length > 70 || /\n/.test(s);
    const el = h(long ? "textarea" : "input", { class: long ? "adm-ta" : "adm-in", id, rows: long ? Math.min(8, Math.ceil(s.length / 70) + 1) : null });
    el.value = s;
    el.oninput = () => { set(v === null && el.value === "" ? null : el.value); onChange(); };
    if (isImg(key, s)) return wrapL(el, h("span", { class: "adm-field__acts" }, h("button", { class: "adm-link", type: "button", onclick: () => mediaDialog((url) => { el.value = url; el.dispatchEvent(new Event("input")); }) }, "Choose photo")));
    return wrapL(el);
  }
  let uid = 0;
  function node(get, set, key, label, depth) {
    const v = get();
    const id = "e" + uid++;
    if (Array.isArray(v)) return list(v, key, label, depth);
    if (v && typeof v === "object") {
      const box = h("div", { class: depth ? "adm-nest" : "adm-items" });
      for (const k of Object.keys(v)) box.append(node(() => v[k], (x) => (v[k] = x), k, human(k), depth + 1));
      return depth ? h("div", { class: "adm-field" }, h("span", { class: "adm-label" }, label), box) : box;
    }
    return input(get, set, key, label, id);
  }
  function list(arr, key, label, depth) {
    const box = h("div", { class: "adm-items" });
    const objs = arr.some((x) => x && typeof x === "object");
    const sample = arr[arr.length - 1];
    function draw() {
      box.replaceChildren();
      arr.forEach((item, i) => {
        const tools = h("span", { class: "adm-tools" },
          h("button", { type: "button", "aria-label": "Move up", title: "Move up", disabled: i === 0, onclick: (e) => { e.preventDefault(); [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; draw(); onChange(); } }, svg("up")),
          h("button", { type: "button", "aria-label": "Move down", title: "Move down", disabled: i === arr.length - 1, onclick: (e) => { e.preventDefault(); [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; draw(); onChange(); } }, svg("down")),
          objs ? h("button", { type: "button", "aria-label": "Duplicate", title: "Duplicate", onclick: (e) => { e.preventDefault(); arr.splice(i + 1, 0, clone(item)); draw(); onChange(); } }, svg("copy")) : null,
          h("button", { type: "button", class: "is-bad", "aria-label": "Remove", title: "Remove", onclick: (e) => { e.preventDefault(); if (objs && !confirm(`Remove "${titleOf(item, meta, i)}"?`)) return; arr.splice(i, 1); draw(); onChange(); } }, svg("trash")));
        if (!objs) { box.append(h("div", { class: "adm-prim" }, input(() => arr[i], (x) => (arr[i] = x), key, `${label ? label.replace(/s$/, "") : "Item"} ${i + 1}`, "e" + uid++), tools)); return; }
        let body;
        if (Array.isArray(item)) {
          const cols = colsFor(item, depth + 1) || (item.length === 2 && typeof item[0] === "string" && item[0].endsWith("?") ? ["Question", "Answer"] : null);
          body = h("div", { class: "adm-tuple" }, item.map((x, j) => node(() => item[j], (y) => (item[j] = y), cols?.[j] || "", cols?.[j] || `Part ${j + 1}`, depth + 2)));
        } else body = node(() => item, () => {}, key, "", 0);
        const det = h("details", { class: "adm-item", open: arr.length <= 3 && depth === 0 ? true : null }, h("summary", {}, h("span", { class: "adm-item__t" }, titleOf(item, meta, i)), tools), h("div", { class: "adm-item__body" }, body));
        box.append(det);
      });
      box.append(h("div", {}, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => { arr.push(sample !== undefined ? blankLike(sample) : ""); draw(); onChange(); const last = box.querySelectorAll(".adm-item, .adm-prim"); const el = last[last.length - 1]; if (el?.tagName === "DETAILS") el.open = true; el?.querySelector("input,textarea")?.focus(); } }, objs ? "Add another" : "Add a line")));
    }
    draw();
    return depth ? h("div", { class: "adm-field" }, h("span", { class: "adm-label" }, label), h("div", { class: "adm-nest" }, box)) : box;
  }
  return node(() => root, () => {}, "", "", 0);
}

async function viewBlock(key) {
  if (!S.icons) S.icons = (await api("/icons")).icons;
  const { block, revisions } = await api("/block/" + encodeURIComponent(key));
  const meta = block.meta || {};
  const draft = clone(block.value);
  const prev = previewPane(PREVIEW[block.group] || "/");
  const saveMsg = h("span", { class: "adm-save__msg" }, "All changes are live.");
  const saveBtn = h("button", { class: "adm-btn adm-btn--go", type: "button", disabled: true }, "Save and publish");
  const onChange = () => { S.dirty = JSON.stringify(draft) !== JSON.stringify(block.value); saveBtn.disabled = !S.dirty; saveMsg.textContent = S.dirty ? "Changes not saved yet" : "All changes are live."; saveMsg.classList.toggle("is-dirty", S.dirty); };
  saveBtn.onclick = async () => {
    saveBtn.disabled = true; prev.busy(true);
    try { await api("/block/" + encodeURIComponent(key), { method: "PUT", body: { value: draft } }); S.dirty = false; toast("Saved. The website is updated."); prev.reload(); route(); }
    catch (e) { fail(e); saveBtn.disabled = false; } finally { prev.busy(false); }
  };
  const reset = block.edited ? h("button", { class: "adm-btn adm-btn--bad adm-btn--sm", type: "button", onclick: async () => {
    if (!confirm("Put this block back to how it was built? The current version stays in History.")) return;
    prev.busy(true); try { await api(`/block/${encodeURIComponent(key)}/reset`, { method: "POST" }); S.dirty = false; toast("Back to the original. The website is updated."); route(); } catch (e) { fail(e); } finally { prev.busy(false); }
  } }, "Reset to original") : null;
  shell(meta.label || key, crumbs(["Pages & content", "#/pages"], [block.group, "#/page/" + encodeURIComponent(block.group)], meta.label || key),
    [h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => historyDialog(block._id, meta.label || key) }, `History (${revisions.length})`), reset],
    h("div", { class: "adm-split" },
      h("section", { class: "adm-card" },
        meta.help ? h("p", { class: "adm-help" }, meta.help) : null,
        block.edited ? h("p", { class: "adm-help" }, `Changed by ${block.updatedBy}, ${when(block.updatedAt)}.`) : null,
        editor(draft, meta, onChange),
        h("div", { class: "adm-save" }, saveMsg, saveBtn)),
      prev.el));
}

/* ---------------- dialogs ---------------- */
function dialog(title, ...body) {
  const d = h("dialog", { class: "adm-dlg" }, h("div", { class: "adm-dlg__in" }, h("div", { class: "adm-dlg__h" }, h("h2", { class: "adm-h2" }, title), h("button", { class: "adm-btn adm-btn--ghost adm-btn--icon", type: "button", "aria-label": "Close", onclick: () => d.close() }, svg("close"))), ...body));
  d.addEventListener("close", () => d.remove());
  document.body.append(d); d.showModal();
  return d;
}
async function historyDialog(ref, label) {
  const { revisions } = await api("/revisions/" + encodeURIComponent(ref));
  const d = dialog("History: " + label,
    h("p", { class: "adm-help" }, "The 25 latest versions before each save. Restoring one publishes it at once."),
    revisions.length ? h("ul", { class: "adm-list" }, revisions.map((r) => h("li", {},
      h("span", { class: "adm-list__main" }, h("b", {}, dateTime(r.at)), h("small", {}, `${r.by === "code" ? "Original" : "Saved by " + r.by}: ${strip(typeof r.value === "string" ? r.value : JSON.stringify(r.value)).slice(0, 140)}`)),
      h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: async () => { if (!confirm("Restore this version and publish it?")) return; try { await api(`/revisions/${r._id}/restore`, { method: "POST" }); d.close(); S.dirty = false; toast("Restored. The website is updated."); route(); } catch (e) { fail(e); } } }, "Restore")))) : h("p", { class: "adm-empty" }, "No earlier versions yet."));
}
function iconDialog(current, pick) {
  const d = dialog("Choose an icon", h("div", { class: "adm-icons" }, Object.entries(S.icons || {}).map(([n, s]) => h("button", { type: "button", "aria-pressed": String(n === current), onclick: () => { pick(n); d.close(); } }, h("span", { html: s }), n))));
}
async function mediaDialog(pick) {
  const { files } = await api("/media");
  const d = dialog("Choose a photo", uploader(async (url) => { pick(url); d.close(); }),
    files.length ? h("div", { class: "adm-media" }, files.map((f) => h("button", { class: "adm-card adm-mf", type: "button", onclick: () => { pick(f.url); d.close(); } }, h("figure", { style: `background-image:url("${f.url}")` }), h("b", {}, f.name)))) : h("p", { class: "adm-empty" }, "No photos uploaded yet. Upload one above."));
}
function uploader(done) {
  const input = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml", multiple: true, class: "adm-vh", id: "up-" + Math.random().toString(36).slice(2) });
  const zone = h("div", { class: "adm-drop" }, h("b", {}, "Drop photos here"), h("span", { class: "adm-small" }, "PNG, JPG, WebP, GIF, AVIF or SVG, up to 10 MB"), input, h("label", { class: "adm-btn adm-btn--go adm-btn--sm", for: input.id }, "Choose files"));
  async function send(files) {
    for (const f of files) {
      try { const r = await api("/media", { method: "POST", body: f, headers: { "Content-Type": f.type, "X-Filename": encodeURIComponent(f.name) } }); toast("Uploaded " + r.name); await done(r.url); }
      catch (e) { fail(e); }
    }
  }
  input.onchange = () => send([...input.files]);
  zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("is-over"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("is-over"));
  zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("is-over"); send([...e.dataTransfer.files]); });
  return zone;
}

/* ---------------- Google & SEO ---------------- */
async function viewSeo(path) {
  const { pages } = await api("/seo");
  if (path) return seoEdit(pages.find((p) => p.path === path));
  const lvl = { good: "Ready", ok: "Could be better", bad: "Needs attention" };
  shell("Google & SEO", "How each page shows in Google", h("a", { class: "adm-btn adm-btn--ghost", href: "#/settings" }, "Search Console, Analytics, redirects"),
    h("section", { class: "adm-card" },
      h("p", { class: "adm-help" }, "Every page already has a sitemap entry, a canonical address, share cards and schema.org data. Here you set the Google title and description, hide a page from Google, or give it its own share picture."),
      h("div", { class: "adm-tscroll" }, h("table", { class: "adm-table adm-table--stack" },
        h("thead", {}, h("tr", {}, h("th", {}, "Page"), h("th", {}, "Google title"), h("th", {}, "Status"))),
        h("tbody", {}, pages.map((p) => h("tr", { "data-open": "", tabindex: "0", onclick: () => (location.hash = "#/seo/" + encodeURIComponent(p.path)), onkeydown: (e) => e.key === "Enter" && (location.hash = "#/seo/" + encodeURIComponent(p.path)) },
          h("td", { "data-k": "main" }, h("b", {}, p.path), p.noindex ? h("small", { class: "adm-small" }, "  hidden from Google") : null),
          h("td", {}, p.live.title, p.title ? h("small", { class: "adm-small" }, "  (custom)") : null),
          h("td", {}, h("span", { class: "adm-pill adm-pill--" + p.check.level }, h("span", { class: "adm-dot adm-dot--" + p.check.level }), lvl[p.check.level])))))))));
}
function seoEdit(p) {
  if (!p) return shell("Page not found", crumbs(["Google & SEO", "#/seo"]), null, h("p", {}, "This page is not in the site any more."));
  const f = { title: p.title, description: p.description, noindex: p.noindex, ogImage: p.ogImage, canonical: p.canonical, focus: p.focus };
  const serpT = h("b"), serpD = h("span"), cT = h("span", { class: "adm-count" }), cD = h("span", { class: "adm-count" }), tips = h("ul", { class: "adm-tips" });
  const title = h("input", { class: "adm-in", id: "s-t", placeholder: p.defaults.title }), desc = h("textarea", { class: "adm-ta", id: "s-d", rows: 3, placeholder: p.defaults.description });
  const focus = h("input", { class: "adm-in", id: "s-f", placeholder: "For example: attendance software" }), og = h("input", { class: "adm-in", id: "s-o", placeholder: "/assets/img/og-image.png" }), canon = h("input", { class: "adm-in", id: "s-c", placeholder: "https://sublimehr.com" + p.path });
  const hide = h("input", { type: "checkbox", id: "s-h" });
  title.value = f.title; desc.value = f.description; focus.value = f.focus; og.value = f.ogImage; canon.value = f.canonical; hide.checked = f.noindex;
  const count = (el, n, lo, hi) => { el.textContent = `${n} characters (best ${lo} to ${hi})`; el.className = "adm-count " + (n >= lo && n <= hi ? "is-good" : "is-bad"); };
  function upd() {
    const t = title.value || p.defaults.title, d = desc.value || p.defaults.description, fw = focus.value.trim().toLowerCase();
    serpT.textContent = t.length > 62 ? t.slice(0, 60) + "…" : t; serpD.textContent = d.length > 162 ? d.slice(0, 158) + "…" : d;
    count(cT, t.length, 30, 60); count(cD, d.length, 120, 160);
    const list = [];
    if (t.length < 30) list.push("Make the title a little longer."); if (t.length > 60) list.push("Shorten the title so Google shows all of it.");
    if (d.length < 120) list.push("Add a few words to the description."); if (d.length > 160) list.push("Shorten the description so Google shows all of it.");
    if (!/sublime ?hr/i.test(t)) list.push("Put SublimeHR in the title.");
    if (fw && !t.toLowerCase().includes(fw)) list.push(`Use the focus phrase "${focus.value}" in the title.`);
    if (fw && !d.toLowerCase().includes(fw)) list.push(`Use the focus phrase "${focus.value}" in the description.`);
    if (hide.checked) list.push("This page is hidden from Google and left out of the sitemap.");
    tips.replaceChildren(...(list.length ? list : ["Looks good for Google."]).map((x) => h("li", {}, x)));
    S.dirty = true;
  }
  [title, desc, focus, og, canon].forEach((x) => x.addEventListener("input", upd)); hide.onchange = upd;
  upd(); S.dirty = false;
  const btn = h("button", { class: "adm-btn adm-btn--go", type: "button", onclick: async () => {
    btn.disabled = true;
    try { await api("/seo", { method: "PUT", body: { path: p.path, title: title.value, description: desc.value, noindex: hide.checked, ogImage: og.value, canonical: canon.value, focus: focus.value } }); S.dirty = false; toast("Saved. The page is updated."); location.hash = "#/seo"; }
    catch (e) { fail(e); btn.disabled = false; }
  } }, "Save and publish");
  shell(p.path, crumbs(["Google & SEO", "#/seo"], p.path), h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: p.path, target: "_blank", rel: "noopener" }, "Open page", svg("ext")),
    h("div", { class: "adm-grid adm-grid--2" },
      h("section", { class: "adm-card" },
        h("div", { class: "adm-field" }, h("div", { class: "adm-field__top" }, h("label", { for: "s-t" }, "Google title"), cT), title, h("p", { class: "adm-help" }, "Empty uses the page's own title.")),
        h("div", { class: "adm-field" }, h("div", { class: "adm-field__top" }, h("label", { for: "s-d" }, "Google description"), cD), desc),
        h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "s-f" }, "Focus phrase (for the tips only)"), focus),
        h("div", { class: "adm-field" }, h("div", { class: "adm-field__top" }, h("label", { for: "s-o" }, "Share picture"), h("span", { class: "adm-field__acts" }, h("button", { class: "adm-link", type: "button", onclick: () => mediaDialog((u) => { og.value = location.origin.replace(/:\d+$/, "") === location.origin ? u : u; upd(); }) }, "Choose photo"))), og, h("p", { class: "adm-help" }, "1200 × 630 works best on WhatsApp, LinkedIn and X.")),
        h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "s-c" }, "Canonical address (rarely needed)"), canon),
        h("label", { class: "adm-check" }, hide, "Hide this page from Google"),
        h("div", { class: "adm-save" }, h("span", { class: "adm-save__msg" }, "Saved changes publish at once."), btn)),
      h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "How it looks in Google"), h("div", { class: "adm-serp" }, h("small", {}, "sublimehr.com" + (p.path === "/" ? "" : " › " + p.path.replace(/^\/|\/$/g, "").replace(/\//g, " › "))), serpT, serpD), h("h3", { class: "adm-h3" }, "Checklist"), tips)));
}

/* ---------------- enquiries ---------------- */
async function viewEnquiries(params) {
  const q = new URLSearchParams(params);
  const d = await api("/enquiries?" + q.toString());
  newCount = d.counts.new || 0;
  const set = (k, v) => { v ? q.set(k, v) : q.delete(k); q.delete("page"); location.hash = "#/enquiries?" + q.toString(); };
  const sel = (k, opts, label) => { const s = h("select", { class: "adm-sel", "aria-label": label, onchange: () => set(k, s.value) }, opts.map(([v, l]) => h("option", { value: v, selected: (q.get(k) || "") === v }, l))); return s; };
  const search = h("input", { class: "adm-in", type: "search", placeholder: "Name, email, company or reference", "aria-label": "Search enquiries", value: q.get("q") || "" });
  search.addEventListener("change", () => set("q", search.value.trim()));
  const STATUSES = [["", "Every status"], ["new", "New"], ["read", "Read"], ["in-progress", "In progress"], ["won", "Won"], ["lost", "Lost"], ["spam", "Spam"]];
  shell("Enquiries", `${d.total} shown`, h("a", { class: "adm-btn adm-btn--ghost", href: "/admin/api/enquiries.csv?" + q.toString() }, "Download for Excel"),
    h("section", { class: "adm-card" },
      h("div", { class: "adm-filters" }, search, sel("form", [["", "Every form"], ["book_demo", "Book a demo"], ["request_quote", "Get a quote"], ["contact_sales", "Contact"]], "Form"), sel("status", STATUSES, "Status")),
      d.list.length ? h("div", { class: "adm-tscroll" }, h("table", { class: "adm-table adm-table--stack" },
        h("thead", {}, h("tr", {}, h("th", {}, "Who"), h("th", {}, "Form"), h("th", {}, "Received"), h("th", {}, "Status"))),
        h("tbody", {}, d.list.map((e) => h("tr", { "data-open": "", tabindex: "0", onclick: () => enquiryDialog(e), onkeydown: (k) => k.key === "Enter" && enquiryDialog(e) },
          h("td", { "data-k": "main" }, h("b", {}, e.name), h("br"), h("small", { class: "adm-small" }, [e.company, e.email].filter(Boolean).join(" · "))),
          h("td", {}, e.formName, h("br"), h("small", { class: "adm-small" }, e.ref)),
          h("td", {}, when(e.createdAt)),
          h("td", {}, h("span", { class: "adm-pill adm-pill--" + e.status }, human(e.status)))))))) : h("p", { class: "adm-empty" }, q.toString() ? "No enquiry matches these filters." : "No enquiries yet. Every form sent on the website lands here, and still goes to the Google Sheet and email alerts."),
      d.pages > 1 ? h("div", { class: "adm-pager" }, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", disabled: d.page <= 1, onclick: () => { q.set("page", d.page - 1); location.hash = "#/enquiries?" + q; } }, "Newer"), h("span", { class: "adm-small" }, `Page ${d.page} of ${d.pages}`), h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", disabled: d.page >= d.pages, onclick: () => { q.set("page", d.page + 1); location.hash = "#/enquiries?" + q; } }, "Older")) : null));
}
function enquiryDialog(e) {
  if (e.status === "new") api("/enquiries/" + e._id, { method: "PATCH", body: { status: "read" } }).then(() => { e.status = "read"; }).catch(fail);
  const status = h("select", { class: "adm-sel", id: "en-s" }, [["new", "New"], ["read", "Read"], ["in-progress", "In progress"], ["won", "Won"], ["lost", "Lost"], ["spam", "Spam"]].map(([v, l]) => h("option", { value: v, selected: (e.status === "new" ? "read" : e.status) === v }, l)));
  const notes = h("textarea", { class: "adm-ta", id: "en-n", rows: 3, placeholder: "Only the team sees these notes" }); notes.value = e.notes || "";
  const rows = [["Reference", e.ref], ["Received", dateTime(e.createdAt)], ["Name", e.name], ["Company", e.company], ["Email", e.email], ["Phone", e.phone], ["Team size", e.size], ["Industry", e.industry], ["Plan", e.plan], ["Modules", e.modules], ["Customization", e.customization], ["Preferred demo", e.demoDate], ["Message", e.message], ["Page", e.page], ["Came from", [e.utm?.source, e.utm?.medium, e.utm?.campaign].filter(Boolean).join(" / ") || e.referrer], ["Sent to the sheet", e.forwarded === true ? "Yes" : e.forwarded === false ? "No: " + (e.forwardError || "the sheet did not answer") : ""]].filter(([, v]) => v);
  const tel = (e.phone || "").replace(/[^\d+]/g, "");
  const d = dialog(`${e.formName}: ${e.name}`,
    h("div", { class: "adm-head__acts" },
      h("a", { class: "adm-btn adm-btn--go adm-btn--sm", href: `mailto:${e.email}?subject=${encodeURIComponent("Your SublimeHR " + e.formName.toLowerCase() + " request")}` }, "Reply by email"),
      tel ? h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "https://wa.me/" + tel.replace(/^\+/, ""), target: "_blank", rel: "noopener" }, "WhatsApp") : null,
      tel ? h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "tel:" + tel }, "Call") : null),
    h("dl", { class: "adm-kv" }, rows.map(([k, v]) => [h("dt", {}, k), h("dd", {}, v)])),
    h("div", { class: "adm-row2" }, h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "en-s" }, "Status"), status), h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "en-n" }, "Notes"), notes)),
    h("div", { class: "adm-head__acts" },
      h("button", { class: "adm-btn adm-btn--go", type: "button", onclick: async () => { try { await api("/enquiries/" + e._id, { method: "PATCH", body: { status: status.value, notes: notes.value } }); d.close(); toast("Enquiry updated"); route(); } catch (x) { fail(x); } } }, "Save"),
      S.me.role === "admin" ? h("button", { class: "adm-btn adm-btn--bad", type: "button", onclick: async () => { if (!confirm("Delete this enquiry for good? It cannot be brought back.")) return; try { await api("/enquiries/" + e._id, { method: "DELETE" }); d.close(); toast("Enquiry deleted"); route(); } catch (x) { fail(x); } } }, "Delete") : null));
  d.addEventListener("close", () => route());
}

/* ---------------- photos ---------------- */
async function viewMedia() {
  const { files } = await api("/media");
  let again;
  shell("Photos", `${files.length} uploaded`, null,
    uploader(async () => { clearTimeout(again); again = setTimeout(route, 300); }),
    files.length ? h("div", { class: "adm-media" }, files.map((f) => h("div", { class: "adm-card adm-mf" },
      h("figure", { style: `background-image:url("${f.url}")`, role: "img", "aria-label": f.name }),
      h("b", {}, f.name), h("span", { class: "adm-small" }, `${f.size < 1024 ? f.size + " bytes" : Math.round(f.size / 1024) + " KB"} · ${when(f.at)}`),
      h("div", { class: "adm-mf__acts" },
        h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => navigator.clipboard.writeText(f.url).then(() => toast("Address copied: " + f.url)) }, "Copy address"),
        h("button", { class: "adm-btn adm-btn--bad adm-btn--sm", type: "button", onclick: async () => { if (!confirm(`Delete ${f.name}? Pages that use it will show no picture.`)) return; try { await api("/media/" + encodeURIComponent(f.name), { method: "DELETE" }); toast("Photo deleted"); route(); } catch (e) { fail(e); } } }, "Delete"))))) : h("p", { class: "adm-empty" }, "Upload a photo, then pick it in any picture field."));
}

/* ---------------- settings, users, account, activity ---------------- */
async function viewSettings() {
  const { google, redirects } = await api("/settings");
  const f = (id, label, val, help, ph) => { const i = h("input", { class: "adm-in", id, placeholder: ph || "" }); i.value = val || ""; return [i, h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: id }, label), i, help ? h("p", { class: "adm-help" }, help) : null)]; };
  const [gv, gvF] = f("st-g", "Google Search Console code", google.googleVerify, "The content of the google-site-verification tag Search Console gives you.");
  const [bv, bvF] = f("st-b", "Bing Webmaster code", google.bingVerify);
  const [ga, gaF] = f("st-a", "Google Analytics 4 ID", google.ga4, "Looks like G-XXXXXXXXXX. Leave empty for no analytics.", "G-");
  const head = h("textarea", { class: "adm-ta", id: "st-h", rows: 4, placeholder: "<meta …> or <script …>" }); head.value = google.headCode || "";
  const list = clone(redirects);
  const rbox = h("div", { class: "adm-items" });
  const drawR = () => rbox.replaceChildren(...list.map((x, i) => { const a = h("input", { class: "adm-in", placeholder: "/old-address/", "aria-label": "Old address", value: x.from }), b = h("input", { class: "adm-in", placeholder: "/new-address/", "aria-label": "New address", value: x.to }); a.oninput = () => (x.from = a.value); b.oninput = () => (x.to = b.value); return h("div", { class: "adm-prim" }, h("div", { class: "adm-row2" }, a, b), h("span", { class: "adm-tools" }, h("button", { type: "button", class: "is-bad", "aria-label": "Remove", onclick: () => { list.splice(i, 1); drawR(); } }, svg("trash")))); }), h("div", {}, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => { list.push({ from: "", to: "" }); drawR(); } }, "Add a redirect")));
  drawR();
  const btn = h("button", { class: "adm-btn adm-btn--go", type: "button", onclick: async () => { btn.disabled = true; try { await api("/settings", { method: "PUT", body: { google: { googleVerify: gv.value, bingVerify: bv.value, ga4: ga.value, headCode: head.value }, redirects: list } }); toast("Saved. The website is updated."); } catch (e) { fail(e); } btn.disabled = false; } }, "Save and publish");
  shell("Site settings", "Google, analytics and redirects", h("a", { class: "adm-btn adm-btn--ghost", href: "#/block/site" }, "Company details"),
    h("div", { class: "adm-grid adm-grid--2" },
      h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "Google and Bing"), gvF, bvF, gaF,
        h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "st-h" }, "Extra code in every page head"), head, h("p", { class: "adm-help" }, "For another verification tag or tracking script. Only paste code from a service you trust."))),
      h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "Redirects"), h("p", { class: "adm-help" }, "Send an old or renamed address to a new one (permanent, 301). Both start with /."), rbox)),
    h("div", { class: "adm-save" }, h("span", { class: "adm-save__msg" }, "Saved settings publish at once."), btn));
}
async function viewUsers() {
  const { users } = await api("/users");
  const un = h("input", { class: "adm-in", id: "u-u", autocomplete: "off" }), nm = h("input", { class: "adm-in", id: "u-n" }), pw = h("input", { class: "adm-in", id: "u-p", type: "password", autocomplete: "new-password" });
  const role = h("select", { class: "adm-sel", id: "u-r" }, h("option", { value: "editor" }, "Editor: pages, photos, Google, enquiries"), h("option", { value: "admin" }, "Admin: everything, users and settings too"));
  shell("Users", `${users.length} people can sign in`, null,
    h("div", { class: "adm-grid adm-grid--2" },
      h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "People"), h("ul", { class: "adm-list" }, users.map((u) => h("li", {},
        h("span", { class: "adm-list__main" }, h("b", {}, `${u.name} (${u.username})`), h("small", {}, `${u.role === "admin" ? "Admin" : "Editor"} · ${u.lastLogin ? "last signed in " + when(u.lastLogin) : "never signed in"}`)),
        u.disabled ? h("span", { class: "adm-pill adm-pill--bad" }, "Blocked") : null,
        u.username !== S.me.username ? h("span", { class: "adm-tools" },
          h("button", { type: "button", title: u.disabled ? "Allow sign-in" : "Block sign-in", "aria-label": u.disabled ? "Allow sign-in" : "Block sign-in", onclick: async () => { try { await api("/users/" + u.username, { method: "PATCH", body: { disabled: !u.disabled } }); route(); } catch (e) { fail(e); } } }, svg("users")),
          h("button", { type: "button", class: "is-bad", title: "Delete", "aria-label": "Delete " + u.username, onclick: async () => { if (!confirm(`Delete ${u.username}? They can no longer sign in.`)) return; try { await api("/users/" + u.username, { method: "DELETE" }); route(); } catch (e) { fail(e); } } }, svg("trash"))) : h("span", { class: "adm-pill" }, "You"))))),
      h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "Add a person"),
        h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "u-n" }, "Name"), nm),
        h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "u-u" }, "Username"), un),
        h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "u-p" }, "Password (10 characters or more)"), pw),
        h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "u-r" }, "Access"), role),
        h("button", { class: "adm-btn adm-btn--go", type: "button", onclick: async () => { try { await api("/users", { method: "POST", body: { username: un.value, name: nm.value, password: pw.value, role: role.value } }); toast("Added " + un.value); route(); } catch (e) { fail(e); } } }, "Add person"))));
}
function viewAccount() {
  const cur = h("input", { class: "adm-in", id: "a-c", type: "password", autocomplete: "current-password" }), nw = h("input", { class: "adm-in", id: "a-n", type: "password", autocomplete: "new-password" });
  shell("My account", `${S.me.name} (${S.me.username})`, null,
    h("section", { class: "adm-card", style: "max-width:560px" }, h("h2", { class: "adm-h2" }, "Change my password"),
      h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "a-c" }, "Current password"), cur),
      h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "a-n" }, "New password (10 characters or more)"), nw),
      h("button", { class: "adm-btn adm-btn--go", type: "button", onclick: async () => { try { await api("/me/password", { method: "PUT", body: { current: cur.value, password: nw.value } }); toast("Password changed. Other devices are signed out."); cur.value = nw.value = ""; } catch (e) { fail(e); } } }, "Change password")));
}
async function viewActivity() {
  const { list } = await api("/activity");
  shell("Activity", "Who changed what, latest first", null,
    h("section", { class: "adm-card" }, list.length ? h("ul", { class: "adm-list" }, list.map((a) => h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, `${a.by} ${a.action}${a.target ? " " + a.target : ""}`), h("small", {}, (a.detail ? a.detail + " · " : "") + dateTime(a.at)))))) : h("p", { class: "adm-empty" }, "Nothing yet.")));
}

/* ---------------- router ---------------- */
async function route() {
  if (!S.me) return renderLogin();
  const [path, query = ""] = location.hash.slice(1).split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  try {
    if (!parts.length) await viewDashboard();
    else if (parts[0] === "pages") await viewPages();
    else if (parts[0] === "page") await viewGroup(parts[1], new URLSearchParams(query).get("f"));
    else if (parts[0] === "block") await viewBlock(parts[1]);
    else if (parts[0] === "seo") await viewSeo(parts[1]);
    else if (parts[0] === "enquiries") await viewEnquiries(query);
    else if (parts[0] === "media") await viewMedia();
    else if (parts[0] === "settings") await viewSettings();
    else if (parts[0] === "users") await viewUsers();
    else if (parts[0] === "account") viewAccount();
    else if (parts[0] === "activity") await viewActivity();
    else shell("Not found", null, null, h("p", {}, "This part of the panel does not exist. ", h("a", { href: "#/" }, "Go to the dashboard")));
  } catch (e) { fail(e); }
}
let lastHash = location.hash;
window.addEventListener("hashchange", () => {
  if (S.dirty && !confirmLeave()) { history.replaceState(null, "", lastHash); return; }
  S.dirty = false; lastHash = location.hash; route();
});
async function boot() {
  try { const r = await fetch("/admin/api/me", { credentials: "same-origin" }); if (r.ok) S.me = (await r.json()).user; } catch { /* offline */ }
  if (!S.me) return renderLogin();
  try { newCount = ((await api("/enquiries?status=new")).total) || 0; } catch { /* ignore */ }
  lastHash = location.hash; route();
}
boot();
