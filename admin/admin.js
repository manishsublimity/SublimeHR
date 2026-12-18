// SublimeHR admin panel: one small app, hash routes, talks to /admin/api. All user text goes in via textContent.
// What each screen shows (pages, sections, field labels) comes from schema.js.
import { PAGES, MENUS, SETTINGS, modulePage } from "./schema.js";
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



function confirmLeave() { return !S.dirty || confirm("You have changes that are not saved. Leave without saving?"); }
window.addEventListener("beforeunload", (e) => { if (S.dirty) { e.preventDefault(); e.returnValue = ""; } });


Object.assign(ICONS, {
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  top: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18"/></svg>',
  bottom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 15h18"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'
});
const PREVIEW = {};
const SITE = "https://sublimehr.com";

/* ---------------- screens: built from schema.js ---------------- */
function screens() { return [...PAGES, ...MENUS, ...SETTINGS, ...(S.mods || []).map((m) => modulePage(m.slug, m.name, m.story))]; }
const screenOf = (id) => screens().find((s) => s.id === id);
const keysOf = (sc) => { const t = new Set(), b = new Set(); for (const tab of sc.tabs) for (const f of tab.fields) (f.t ? t : b).add(f.t || f.b); return { texts: [...t], blocks: [...b] }; };
function placeOf(key, type) { for (const s of screens()) for (const t of s.tabs) for (const f of t.fields) if ((type === "text" ? f.t : f.b) === key) return { s, t }; return null; }
const screenForPath = (p) => screens().find((s) => s.seo === p);
const editHref = (s, tab) => `#/edit/${s.id}${tab ? "?tab=" + tab : ""}`;
async function loadMods() {
  if (S.mods) return;
  const d = await api("/bundle/load", { method: "POST", body: { page: "-", blocks: ["modules", "modules.conf"] } });
  const conf = d.blocks["modules.conf"]?.value || {};
  S.mods = (d.blocks.modules?.value || []).map((m) => ({ slug: m.slug, name: m.name, story: !!conf[m.slug] }));
}

/* ---------------- shell ---------------- */
const NAV = [
  [null, [["#/", "home", "Dashboard"]]],
  ["Content", [["#/pages", "pages", "Pages"], ["#/modules", "grid", "Software modules"], ["#/edit/faq", "help", "FAQs"], ["#/media", "photo", "Photos"]]],
  ["Menus", [["#/edit/header", "top", "Header menu"], ["#/edit/footer", "bottom", "Footer menu"]]],
  ["Inbox", [["#/enquiries", "inbox", "Enquiries"]]],
  ["Settings", [["#/settings", "gear", "Site settings"], ["#/seo", "google", "Google & SEO"], ["#/redirects", "link", "Link redirection", true], ["#/users", "users", "Users", true], ["#/activity", "clock", "Activity log"]]]
];
function navCurrent() {
  const p = location.hash.split("?")[0] || "#/";
  const all = NAV.flatMap((g) => g[1].map((n) => n[0]));
  if (all.includes(p)) return p;
  if (/^#\/edit\/(module-|modshared)/.test(p)) return "#/modules";
  if (/^#\/edit\/(company|forms|apidata)/.test(p) || p === "#/google-codes") return "#/settings";
  if (p.startsWith("#/edit/")) return "#/pages";
  if (p.startsWith("#/seo")) return "#/seo";
  return (p.split("/").slice(0, 2).join("/")) || "#/";
}
let newCount = 0;
function shell(title, crumb, acts, ...body) {
  const cur = navCurrent();
  const nav = h("nav", { class: "adm-nav", "aria-label": "Admin" },
    NAV.map(([grp, items]) => {
      const list = items.filter((n) => !n[3] || S.me.role === "admin");
      return [grp ? h("p", { class: "adm-nav__lbl" }, grp) : null,
        list.map(([href, ic, label]) => h("a", { href, "aria-current": cur === href ? "page" : null }, svg(ic), label, label === "Enquiries" && newCount ? h("em", {}, newCount) : null))];
    }));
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
        h("header", { class: "adm-head" }, h("div", { class: "adm-head__t" }, crumb ? h("p", { class: "adm-crumb" }, crumb) : null, typeof title === "string" ? h("h1", { class: "adm-h1" }, title) : title), acts ? h("div", { class: "adm-head__acts" }, acts) : null),
        ...body)));
  shellEl.addEventListener("click", (e) => { if (e.target.closest(".adm-nav a")) shellEl.classList.remove("is-menu"); });
  document.title = (typeof title === "string" ? title : title.textContent) + " | SublimeHR admin";
  app.replaceChildren(shellEl);
  window.scrollTo(0, 0);
  return shellEl;
}
const crumbs = (...parts) => h("span", {}, parts.map((p, i) => [i ? " / " : "", Array.isArray(p) ? h("a", { href: p[1] }, p[0]) : p]));

/* ---------------- dashboard ---------------- */
async function viewDashboard() {
  let days = +(sessionStorage.getItem("adm-days") || 30);
  const box = h("div", { class: "adm-grid" });
  shell(`Hello, ${S.me.name.split(" ")[0]}`, "Dashboard", h("a", { class: "adm-btn adm-btn--go", href: "#/pages" }, "Edit a page"), box);
  async function load() {
    const d = await api("/overview?days=" + days);
    newCount = (d.byStatus.find((x) => x._id === "new") || {}).n || 0;
    const change = d.inPrev ? Math.round(((d.inPeriod - d.inPrev) / d.inPrev) * 100) : null;
    const seg = h("div", { class: "adm-seg", role: "group", "aria-label": "Period" }, [[7, "7 days"], [30, "30 days"], [90, "90 days"], [365, "1 year"]].map(([n, l]) => h("button", { type: "button", "aria-pressed": String(n === days), onclick: () => { days = n; sessionStorage.setItem("adm-days", n); load().catch(fail); } }, l)));
    const map = Object.fromEntries(d.byDay.map((x) => [x._id, x.n]));
    const bars = [], max = Math.max(1, ...d.byDay.map((x) => x.n));
    for (let i = days - 1; i >= 0; i--) { const dt = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10), n = map[dt] || 0; bars.push(h("i", { style: `height:${(n / max) * 100}%`, "data-n": n, title: `${dt}: ${n} enquir${n === 1 ? "y" : "ies"}` })); }
    const drafts = d.drafts || [];
    box.replaceChildren(
      h("div", { class: "adm-grid adm-grid--4" },
        h("div", { class: "adm-card adm-stat adm-stat--sun" }, h("b", {}, newCount), h("span", {}, "Unread enquiries"), h("small", {}, h("a", { href: "#/enquiries?status=new" }, "Open the inbox"))),
        h("div", { class: "adm-card adm-stat" }, h("b", {}, d.inPeriod), h("span", {}, `Enquiries, last ${days === 365 ? "12 months" : days + " days"}`), h("small", { class: change == null ? "" : change >= 0 ? "adm-up" : "adm-down" }, change == null ? `${d.total} in all` : `${change >= 0 ? "+" : ""}${change}% on the period before`)),
        h("div", { class: "adm-card adm-stat adm-stat--mint" }, h("b", {}, `${d.seo.good}/${d.seo.pages}`), h("span", {}, "Pages ready for Google"), h("small", {}, h("a", { href: "#/seo" }, d.seo.bad ? `${d.seo.bad} need attention` : "Open the Google check"))),
        h("div", { class: "adm-card adm-stat adm-stat--lilac" }, h("b", {}, drafts.length), h("span", {}, "Drafts waiting"), h("small", {}, drafts.length ? "Not on the website yet" : "Everything saved is live"))),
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
        h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "Waiting to be published"),
          h("ul", { class: "adm-list" }, drafts.length ? drafts.map((x) => { const sc = screenOf(x._id); return h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, x.name), h("small", {}, `Draft by ${x.by}, ${when(x.at)}`)), sc ? h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: editHref(sc) }, "Open") : null); }) : h("li", { class: "adm-empty" }, "No drafts. Use Save draft on any page to keep changes without publishing them."))),
        h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "Latest changes"),
          h("ul", { class: "adm-list" }, d.recent.length ? d.recent.map((a) => h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, `${a.by} ${a.action} ${a.target}`), h("small", {}, (a.detail ? a.detail + " · " : "") + when(a.at))))) : h("li", { class: "adm-empty" }, "Nothing changed yet. Edits show up here with who made them.")))),
      h("section", { class: "adm-card" }, h("div", { class: "adm-card__h" }, h("h2", { class: "adm-h2" }, "Website"), h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: async (e) => { e.target.disabled = true; try { await api("/build", { method: "POST" }); toast("Website published again"); load(); } catch (x) { fail(x); } e.target.disabled = false; } }, "Publish the website again")),
        h("ul", { class: "adm-list" },
          h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, "Last published"), h("small", {}, d.build.last ? `${when(d.build.last.at)}, in ${d.build.last.ms} ms` : "Not since the server started")), h("span", { class: "adm-pill adm-pill--" + (d.build.last?.ok === false ? "bad" : "ok") }, d.build.last?.ok === false ? "Failed" : "Live")),
          h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, "Fields changed in the panel"), h("small", {}, `of ${d.fields} editable fields`)), h("span", { class: "adm-pill" }, d.edited)),
          h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, "Photos"), h("small", {}, `${d.media} uploaded`)), h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "#/media" }, "Open")))));
  }
  await load();
}

/* ---------------- page lists ---------------- */
function findBox() {
  const q = h("input", { class: "adm-in", type: "search", placeholder: "Find any text on the website", "aria-label": "Find any text on the website" });
  const hits = h("div", { hidden: true });
  let timer;
  q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(async () => {
    hits.hidden = q.value.trim().length < 2;
    if (hits.hidden) return hits.replaceChildren();
    const r = await api("/search?q=" + encodeURIComponent(q.value.trim()));
    const rows = r.hits.map((x) => { const p = placeOf(x.key, x.type); return { x, p }; });
    hits.replaceChildren(h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, rows.length ? `${rows.length} match${rows.length > 1 ? "es" : ""}` : "No match"),
      h("ul", { class: "adm-list" }, rows.map(({ x, p }) => h("li", {}, h("a", { class: "adm-list__main", href: p ? editHref(p.s, p.t.id) : "#/block/" + encodeURIComponent(x.key) }, h("b", {}, p ? `${p.s.name} › ${p.t.name}` : x.label), h("small", {}, strip(x.snippet) || x.label)))))));
  }, 250); });
  return [h("div", { class: "adm-search" }, svg("google"), q), hits];
}
function pageTable(list, drafts) {
  return h("div", { class: "adm-tscroll" }, h("table", { class: "adm-table adm-table--stack adm-ptable" },
    h("thead", {}, h("tr", {}, h("th", {}, "#"), h("th", {}, "Page"), h("th", {}, "What you change here"), h("th", {}, "Status"), h("th", {}, h("span", { class: "adm-vh" }, "Actions")))),
    h("tbody", {}, list.map((s, i) => h("tr", {},
      h("td", { class: "adm-ptable__n" }, i + 1),
      h("td", { "data-k": "main" }, h("a", { class: "adm-ptable__name", href: editHref(s) }, s.name), h("small", { class: "adm-small" }, s.path)),
      h("td", { class: "adm-ptable__what" }, s.what),
      h("td", {}, drafts.has(s.id) ? h("span", { class: "adm-pill adm-pill--edited" }, "Draft waiting") : h("span", { class: "adm-pill adm-pill--ok" }, h("span", { class: "adm-dot adm-dot--good" }), "Live")),
      h("td", { class: "adm-ptable__acts" }, h("a", { class: "adm-btn adm-btn--go adm-btn--sm", href: editHref(s) }, "Edit"), s.path ? h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: s.path, target: "_blank", rel: "noopener", "aria-label": "View " + s.name + " on the website" }, "View", svg("ext")) : null))))));
}
async function viewPages() {
  const { drafts } = await api("/drafts");
  shell("Pages", "Every page of the website", null, ...findBox(),
    h("section", { class: "adm-card" }, h("p", { class: "adm-help" }, "Open a page to edit it section by section, in the order the sections appear on the website. Google and share settings are on the right of each page."),
      pageTable(PAGES.filter((p) => p.id !== "modshared"), new Set(drafts.map((d) => d._id)))));
}
async function viewModules() {
  const { drafts } = await api("/drafts");
  const list = [screenOf("modshared"), ...S.mods.map((m) => screenOf("module-" + m.slug))];
  shell("Software modules", "The ten module pages", null,
    h("section", { class: "adm-card" }, h("p", { class: "adm-help" }, "Each module has its own page. The first row holds the headings every module page shares."),
      pageTable(list, new Set(drafts.map((d) => d._id)))));
}
async function viewSettingsHub() {
  const cards = [
    ["#/edit/company", "gear", "Company details", "Name, phone, WhatsApp, logo, share picture and the Google Sheet form address."],
    ["#/edit/forms", "inbox", "Forms", "Phone country codes, contact topics and the 30-minute demo plan."],
    ["#/seo", "google", "Google & SEO", "How every page shows in Google, with what to improve."],
    ["#/google-codes", "google", "Google codes & analytics", "Search Console, Bing, Google Analytics and extra head code.", true],
    ["#/redirects", "link", "Link redirection", "Send an old address to a new one.", true],
    ["#/edit/header", "top", "Header menu", "The words in the menu bar and its drop-downs."],
    ["#/edit/footer", "bottom", "Footer menu", "The text under the logo, link columns and legal links."],
    ["#/media", "photo", "Photos", "Upload pictures and copy their address."],
    ["#/users", "users", "Users", "Who can sign in, and what they can change.", true],
    ["#/activity", "clock", "Activity log", "Who changed what, latest first."],
    ["#/edit/apidata", "grid", "Lists for apps", "Two lists no page shows; apps read them from /api."]
  ].filter((c) => !c[4] || S.me.role === "admin");
  shell("Site settings", "Everything that is not a page", null,
    h("div", { class: "adm-pages" }, cards.map(([href, ic, t, p]) => h("a", { class: "adm-card adm-pg", href }, h("div", { class: "adm-pg__row" }, h("span", { class: "adm-pg__ic" }, svg(ic)), h("h2", { class: "adm-h3" }, t)), h("p", {}, p)))));
}

/* ---------------- the page editor: sections as tabs, Google panel on the right ---------------- */
const SEO_TEXT_KEYS = ["title", "description", "focus", "ogTitle", "ogDescription", "ogImage", "twTitle", "twDescription", "twImage", "keywords", "canonical"];
const SEO_FLAGS = ["noindex", "nofollow", "nosnippet", "noimageindex", "noarchive", "nopreview"];
const seoPick = (s) => Object.fromEntries([...SEO_TEXT_KEYS.map((k) => [k, s[k] || ""]), ...SEO_FLAGS.map((k) => [k, !!s[k]])]);
const pickPath = (v, path) => { for (const p of path || []) v = typeof p === "object" ? v.find((x) => x[Object.keys(p)[0]] === Object.values(p)[0]) : v?.[p]; return v; };
let uid = 0;
const nid = () => "x" + uid++;
function fieldWrap(label, id, input, { help, acts, pill } = {}) {
  return h("div", { class: "adm-field" },
    label ? h("div", { class: "adm-field__top" }, id ? h("label", { for: id }, label) : h("span", { class: "adm-label" }, label), pill, acts ? h("span", { class: "adm-field__acts" }, acts) : null) : null,
    input, help ? h("p", { class: "adm-help" }, help) : null);
}

async function viewEdit(id, tabId) {
  const sc = screenOf(id);
  if (!sc) return shell("Not found", crumbs(["Pages", "#/pages"]), null, h("p", { class: "adm-empty" }, "This page is not in the panel."));
  if (!S.icons) S.icons = (await api("/icons")).icons;
  const keys = keysOf(sc);
  const data = await api("/bundle/load", { method: "POST", body: { page: sc.id, ...keys, seo: sc.seo || "" } });
  const T = {}, B = {};
  for (const k of keys.texts) if (data.texts[k]) T[k] = data.texts[k].value;
  for (const k of keys.blocks) if (data.blocks[k]) B[k] = clone(data.blocks[k].value);
  const seo = data.seo ? seoPick(data.seo) : null, seo0 = seo ? JSON.stringify(seo) : "";
  const labels = {};
  sc.tabs.forEach((t) => t.fields.forEach((f) => (labels[f.t ? "t:" + f.t : "c:" + f.b] = `${t.name} › ${f.label}`)));
  if (sc.seo) labels["s:" + sc.seo] = "Google & sharing";

  // ---- save state
  const status = h("span", { class: "adm-pill" });
  const msg = h("span", { class: "adm-save__msg", role: "status" });
  const draftBtn = h("button", { class: "adm-btn adm-btn--ghost", type: "button" }, "Save draft");
  const pubBtn = h("button", { class: "adm-btn adm-btn--go", type: "button" }, "Publish changes");
  const discardBtn = h("button", { class: "adm-link adm-link--bad", type: "button", hidden: !data.draft }, "Throw away the draft");
  // a field with a path edits one item of a shared list (one module): only that item is sent
  const units = [], seen = new Set();
  sc.tabs.forEach((t) => t.fields.forEach((f) => { if (!f.b || !data.blocks[f.b]) return; const id = f.b + JSON.stringify(f.path || []); if (!seen.has(id)) { seen.add(id); units.push({ key: f.b, path: f.path || null }); } }));
  function diff() {
    const texts = {}, blocks = {}, parts = [];
    for (const k in T) if (T[k] !== data.texts[k].value) texts[k] = T[k];
    for (const u of units) {
      const now = u.path ? pickPath(B[u.key], u.path) : B[u.key], was = u.path ? pickPath(data.blocks[u.key].value, u.path) : data.blocks[u.key].value;
      if (JSON.stringify(now) === JSON.stringify(was)) continue;
      if (u.path) parts.push({ key: u.key, path: u.path, value: now }); else blocks[u.key] = now;
    }
    const s = seo && JSON.stringify(seo) !== seo0 ? { path: sc.seo, ...seo } : null;
    return { texts, blocks, parts, seo: s, n: Object.keys(texts).length + Object.keys(blocks).length + parts.length + (s ? 1 : 0) };
  }
  function changed() {
    const d = diff();
    S.dirty = d.n > 0;
    draftBtn.disabled = !d.n; pubBtn.disabled = !d.n && !data.draft;
    msg.textContent = d.n ? `${d.n} change${d.n > 1 ? "s" : ""} not saved` : data.draft ? `Draft saved by ${data.draft.by}, ${when(data.draft.at)}. Not on the website yet.` : "Everything here is live.";
    msg.classList.toggle("is-dirty", !!d.n);
    status.className = "adm-pill " + (d.n ? "adm-pill--edited" : data.draft ? "adm-pill--read" : "adm-pill--ok");
    status.replaceChildren(d.n ? "Not saved" : data.draft ? "Draft waiting" : "Live on the website");
  }
  async function save(mode) {
    const d = diff();
    draftBtn.disabled = pubBtn.disabled = true;
    try {
      const r = await api("/bundle", { method: "PUT", body: { page: sc.id, name: sc.name, mode, texts: d.texts, blocks: d.blocks, parts: d.parts, seo: d.seo } });
      S.dirty = false;
      toast(mode === "draft" ? "Draft saved. It is not on the website yet." : r.changed ? "Published. The website is updated." : "Nothing new to publish.");
      route();
    } catch (e) { fail(e); changed(); }
  }
  draftBtn.onclick = () => save("draft");
  pubBtn.onclick = () => save("publish");
  discardBtn.onclick = async () => { if (!confirm("Throw away the saved draft of this page? What is live stays as it is.")) return; try { await api("/bundle/discard", { method: "POST", body: { page: sc.id, name: sc.name } }); S.dirty = false; toast("Draft thrown away"); route(); } catch (e) { fail(e); } };

  // ---- one field
  function textField(f) {
    const d = data.texts[f.t]; if (!d) return null;
    const id = nid(), long = f.long || d.default.length > 70 || /\n/.test(T[f.t]);
    const inp = h(long ? "textarea" : "input", { class: long ? "adm-ta" : "adm-in", id, rows: long ? Math.min(8, Math.ceil(T[f.t].length / 64) + 1) : null, readonly: f.readonly });
    inp.value = T[f.t];
    const orig = h("button", { class: "adm-link", type: "button", hidden: T[f.t] === d.default, onclick: () => { inp.value = d.default; inp.dispatchEvent(new Event("input")); } }, "Use original");
    const mark = () => inp.classList.toggle("is-edited", inp.value !== d.default);
    inp.addEventListener("input", () => { T[f.t] = inp.value; mark(); orig.hidden = inp.value === d.default; changed(); });
    mark();
    const html = f.html || /<[a-z]/i.test(d.default);
    const help = [f.help, html ? "Simple HTML works here: <b>bold</b>, <br> for a new line." : "", d.plain ? "Plain text only." : "", d.vars.length ? `Keep ${d.vars.map((v) => `{${v}}`).join(" and ")} where the name or number goes.` : "", d.drafted ? "This is the draft; the website still shows the old text." : ""].filter(Boolean).join(" ");
    return fieldWrap(f.label, id, inp, { help, pill: d.drafted ? h("span", { class: "adm-pill adm-pill--read" }, "Draft") : null, acts: [orig, h("button", { class: "adm-link", type: "button", onclick: () => historyDialog("t:" + f.t, f.label) }, "History")] });
  }
  function blockField(f, rerender) {
    const d = data.blocks[f.b]; if (!d) return null;
    const target = pickPath(B[f.b], f.path);
    if (target === undefined) return null;
    const original = pickPath(d.default, f.path);
    const reset = h("button", { class: "adm-link", type: "button", hidden: JSON.stringify(target) === JSON.stringify(original), onclick: () => {
      if (!confirm(`Put "${f.label}" back to how it was built? Publish to make it live.`)) return;
      const o = clone(original);
      if (Array.isArray(target)) target.splice(0, target.length, ...o); else { for (const k of Object.keys(target)) delete target[k]; Object.assign(target, o); }
      changed(); rerender();
    } }, "Use original");
    const onCh = () => { reset.hidden = JSON.stringify(target) === JSON.stringify(original); changed(); };
    const ed = shapeEditor(f.shape, target, onCh);
    if (f.shape.fields) return h("div", { class: "adm-stack" }, ed, h("p", { class: "adm-help" }, d.drafted ? "In the draft; not on the website yet. " : "", reset, " ", h("button", { class: "adm-link", type: "button", onclick: () => historyDialog("c:" + f.b, f.label) }, "History")));
    return fieldWrap(f.label, null, ed, { help: f.help, pill: d.drafted ? h("span", { class: "adm-pill adm-pill--read" }, "Draft") : null, acts: [reset, h("button", { class: "adm-link", type: "button", onclick: () => historyDialog("c:" + f.b, f.label) }, "History")] });
  }

  // ---- tabs
  let cur = sc.tabs.find((t) => t.id === tabId) || sc.tabs[0];
  const panel = h("div", { class: "adm-tabpanel", role: "tabpanel", id: "adm-tp", tabindex: "-1" });
  const tabBtns = sc.tabs.map((t) => h("button", { type: "button", role: "tab", class: "adm-tab", id: "tab-" + t.id, "aria-controls": "adm-tp", onclick: () => show(t) }, t.name));
  const tablist = h("div", { class: "adm-tabs", role: "tablist", "aria-label": "Sections of " + sc.name }, tabBtns);
  tablist.addEventListener("keydown", (e) => { const i = sc.tabs.indexOf(cur); const j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -1; if (j >= 0 && j < sc.tabs.length) { show(sc.tabs[j]); tabBtns[j].focus(); } });
  const sel = h("select", { class: "adm-sel adm-tabsel", "aria-label": "Section" }, sc.tabs.map((t, i) => h("option", { value: t.id }, `${i + 1}. ${t.name}`)));
  sel.onchange = () => show(sc.tabs.find((t) => t.id === sel.value));
  function draw() {
    panel.setAttribute("aria-labelledby", "tab-" + cur.id);
    panel.replaceChildren(h("div", { class: "adm-stack" }, cur.about ? h("p", { class: "adm-tababout" }, cur.about) : null, cur.fields.map((f) => (f.t ? textField(f) : blockField(f, draw)))));
  }
  function show(t) {
    cur = t; sel.value = t.id;
    tabBtns.forEach((b, i) => { const on = sc.tabs[i] === t; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    history.replaceState(null, "", editHref(sc, t.id)); lastHash = location.hash;
    draw();
  }

  const title = h("div", { class: "adm-edtitle" }, h("h1", { class: "adm-h1" }, sc.name), status);
  const head = [
    sc.path ? h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: sc.path, target: "_blank", rel: "noopener" }, "View page", svg("ext")) : null,
    sc.path ? h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => previewDialog(sc) }, svg("eye"), "Preview") : null,
    h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => bundleHistory(sc, keys, labels) }, "History"),
    h("button", { class: "adm-btn adm-btn--bad adm-btn--sm", type: "button", onclick: async () => {
      if (!confirm(`Put every field of "${sc.name}" back to how it was built, and publish? Each current version stays in History.`)) return;
      try { const r = await api("/bundle/reset", { method: "POST", body: { page: sc.id, name: sc.name, texts: keys.texts, blocks: units.filter((u) => !u.path).map((u) => u.key), parts: units.filter((u) => u.path), seo: sc.seo || "" } }); S.dirty = false; toast(r.changed ? "Back to the original. The website is updated." : "Already the original."); route(); } catch (e) { fail(e); }
    } }, "Back to the original")
  ];
  const listCrumb = /^module-|^modshared$/.test(sc.id) ? ["Software modules", "#/modules"] : MENUS.includes(sc) ? ["Menus", "#/settings"] : SETTINGS.includes(sc) ? ["Site settings", "#/settings"] : ["Pages", "#/pages"];
  shell(title, crumbs(listCrumb, sc.path && sc.seo ? "sublimehr.com" + sc.path : sc.what), head,
    h("div", { class: "adm-ed" + (seo ? "" : " adm-ed--solo") },
      h("section", { class: "adm-card adm-ed__main", "aria-label": "Content" }, tablist, sel, panel,
        h("div", { class: "adm-save" }, h("span", { class: "adm-save__info" }, msg, discardBtn), h("span", { class: "adm-save__acts" }, draftBtn, pubBtn))),
      seo ? seoPanel(sc, seo, data.seo, changed) : null));
  show(cur);
  changed();
  if (tabId === "seo") document.querySelector(".adm-seo")?.scrollIntoView({ block: "start" });
}

/* ---- the editors for each kind of block */
function blankFor(def) {
  const t = typeof def === "string" ? "text" : def.type;
  if (t === "number") return 0;
  if (t === "lines" || t === "rows") return [];
  if (t === "cell") return 1;
  if (t === "tuple") return def.cols.map(() => "");
  if (t === "object") return Object.fromEntries(def.fields.map((f) => [f.k, blankFor(f)]));
  return "";
}
function shapeEditor(shape, v, onCh) {
  if (shape === "lines") return linesEd(v, onCh);
  if (shape.rows) return rowsEd(v, shape.rows, onCh, { add: shape.add });
  if (shape.items) return itemsEd(v, shape.items, onCh, { title: shape.title, add: shape.add });
  if (shape.fields) return fieldsEd(v, shape.fields, onCh);
  return h("p", { class: "adm-empty" }, "This field cannot be shown.");
}
function linesEd(arr, onCh, id = nid()) {
  const ta = h("textarea", { class: "adm-ta", id, rows: Math.min(14, Math.max(3, arr.length + 1)) });
  ta.value = arr.join("\n");
  ta.oninput = () => { arr.splice(0, arr.length, ...ta.value.split("\n").map((s) => s.trim()).filter(Boolean)); onCh(); };
  return ta;
}
function fieldsEd(obj, fields, onCh) {
  return h("div", { class: "adm-stack" }, fields.map((f) => fieldEd(obj, f.k, f, onCh)));
}
function fieldEd(holder, key, def0, onCh) {
  const def = typeof def0 === "string" ? { label: def0 } : def0;
  const type = def.type || "text";
  if (type === "object") {
    if (!holder[key] || typeof holder[key] !== "object") holder[key] = blankFor(def);
    return h("fieldset", { class: "adm-group" }, h("legend", { class: "adm-group__t" }, def.label), def.help ? h("p", { class: "adm-help" }, def.help) : null, fieldsEd(holder[key], def.fields, onCh));
  }
  if (type === "lines") {
    if (!Array.isArray(holder[key])) holder[key] = [];
    const id = nid();
    return fieldWrap(def.label, id, linesEd(holder[key], onCh, id), { help: def.help || "One per line." });
  }
  if (type === "rows") {
    if (!Array.isArray(holder[key])) holder[key] = [];
    return fieldWrap(def.label, null, rowsEd(holder[key], def.cols, onCh, { fixed: def.fixed }), { help: def.help });
  }
  if (type === "tuple") {
    if (!Array.isArray(holder[key])) holder[key] = def.cols.map(() => "");
    const arr = holder[key];
    return h("fieldset", { class: "adm-group" }, h("legend", { class: "adm-group__t" }, def.label), h("div", { class: "adm-row2 adm-row2--auto" }, def.cols.map((c, j) => fieldEd(arr, j, c, onCh))));
  }
  return scalarEd(holder, key, def, onCh);
}
function scalarEd(holder, key, def, onCh) {
  const id = nid(), type = def.type || "text", v = holder[key];
  const set = (x) => { holder[key] = x; onCh(); };
  const label = def.label, help = def.help;
  if (type === "number") { const n = h("input", { class: "adm-in", type: "number", id, step: "any" }); n.value = v ?? 0; n.oninput = () => set(n.value === "" ? 0 : +n.value); return fieldWrap(label, id, n, { help }); }
  if (type === "select") {
    const opts = [...new Set([...(def.options || []), ...(v != null && v !== "" ? [String(v)] : [])])];
    const s = h("select", { class: "adm-sel", id }, opts.map((o) => h("option", { value: o, selected: String(v) === o }, o)));
    s.onchange = () => set(typeof v === "number" ? +s.value : s.value);
    return fieldWrap(label, id, s, { help });
  }
  if (type === "cell") {
    const kind = v === 1 ? "yes" : v === 0 ? "no" : "text";
    const s = h("select", { class: "adm-sel", id, "aria-label": label + ": kind" }, [["yes", "Tick"], ["no", "Dash"], ["text", "Words"]].map(([k, l]) => h("option", { value: k, selected: kind === k }, l)));
    const t = h("input", { class: "adm-in", "aria-label": label + ": words", hidden: kind !== "text" }); t.value = kind === "text" ? v : "";
    s.onchange = () => { t.hidden = s.value !== "text"; set(s.value === "yes" ? 1 : s.value === "no" ? 0 : t.value); if (!t.hidden) t.focus(); };
    t.oninput = () => set(t.value);
    return fieldWrap(label, id, h("div", { class: "adm-cell" }, s, t), { help });
  }
  const s = v == null ? "" : String(v);
  if (type === "icon") {
    const prevI = h("i", { html: S.icons?.[s] || "" });
    const inp = h("input", { class: "adm-in", id }); inp.value = s;
    inp.oninput = () => { prevI.innerHTML = S.icons?.[inp.value] || ""; set(inp.value); };
    return fieldWrap(label, id, h("div", { class: "adm-iconpick" }, prevI, inp, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => iconDialog(inp.value, (n) => { inp.value = n; inp.dispatchEvent(new Event("input")); }) }, "Choose")), { help });
  }
  if (type === "color" || isColor(s)) {
    const c = h("input", { type: "color", "aria-label": label + " colour" }), t = h("input", { class: "adm-in", id }); c.value = isColor(s) ? s : "#000000"; t.value = s;
    c.oninput = () => { t.value = c.value.toUpperCase(); set(t.value); }; t.oninput = () => { if (isColor(t.value)) c.value = t.value; set(t.value); };
    return fieldWrap(label, id, h("div", { class: "adm-color" }, c, t), { help });
  }
  if (type === "image") {
    const thumb = h("figure", { class: "adm-thumb", style: s ? `background-image:url("${s}")` : "" });
    const inp = h("input", { class: "adm-in", id }); inp.value = s;
    inp.oninput = () => { thumb.style.backgroundImage = inp.value ? `url("${inp.value}")` : ""; set(inp.value); };
    return fieldWrap(label, id, h("div", { class: "adm-imgpick" }, thumb, inp), { help, acts: h("button", { class: "adm-link", type: "button", onclick: () => mediaDialog((u) => { inp.value = u; inp.dispatchEvent(new Event("input")); }) }, "Choose photo") });
  }
  const long = type === "long" || s.length > 70 || /\n/.test(s);
  const el = h(long ? "textarea" : "input", { class: long ? "adm-ta" : "adm-in", id, rows: long ? Math.min(8, Math.ceil(s.length / 64) + 1) : null, readonly: def.readonly });
  el.value = s;
  el.oninput = () => set(v === null && el.value === "" ? null : el.value);
  return fieldWrap(label, id, el, { help });
}
function listTools(arr, i, redraw, onCh, { dup = true, fixed = false, name = "item" } = {}) {
  if (fixed) return null;
  return h("span", { class: "adm-tools" },
    h("button", { type: "button", "aria-label": "Move up", title: "Move up", disabled: i === 0, onclick: (e) => { e.preventDefault(); [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; redraw(); onCh(); } }, svg("up")),
    h("button", { type: "button", "aria-label": "Move down", title: "Move down", disabled: i === arr.length - 1, onclick: (e) => { e.preventDefault(); [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; redraw(); onCh(); } }, svg("down")),
    dup ? h("button", { type: "button", "aria-label": "Duplicate", title: "Duplicate", onclick: (e) => { e.preventDefault(); arr.splice(i + 1, 0, clone(arr[i])); redraw(); onCh(); } }, svg("copy")) : null,
    h("button", { type: "button", class: "is-bad", "aria-label": "Remove", title: "Remove", onclick: (e) => { e.preventDefault(); if (!confirm(`Remove "${name}"?`)) return; arr.splice(i, 1); redraw(); onCh(); } }, svg("trash")));
}
const rowTitle = (row, cols, i) => {
  const defs = cols.map((c) => (typeof c === "string" ? { label: c } : c));
  const j = defs.findIndex((d, k) => (!d.type || d.type === "text" || d.type === "long") && typeof row[k] === "string" && row[k].trim() && !d.readonly);
  return j >= 0 ? strip(row[j]) : `Row ${i + 1}`;
};
function rowsEd(arr, cols, onCh, { fixed = false, add } = {}) {
  const box = h("div", { class: "adm-items" });
  function draw() {
    box.replaceChildren();
    arr.forEach((row, i) => {
      if (!Array.isArray(row)) return;
      const name = rowTitle(row, cols, i);
      const body = h("div", { class: "adm-rowgrid" }, cols.map((c, j) => fieldEd(row, j, c, onCh)));
      box.append(h("details", { class: "adm-item", open: arr.length <= 3 ? true : null }, h("summary", {}, h("span", { class: "adm-item__n" }, i + 1), h("span", { class: "adm-item__t" }, name), listTools(arr, i, draw, onCh, { fixed, name })), h("div", { class: "adm-item__body" }, body)));
    });
    if (!fixed) box.append(h("div", {}, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => { arr.push(cols.map(blankFor)); draw(); onCh(); const all = box.querySelectorAll(".adm-item"); const el = all[all.length - 1]; if (el) { el.open = true; el.querySelector("input,textarea,select")?.focus(); } } }, add || "Add a row")));
  }
  draw();
  return box;
}
function itemsEd(arr, fields, onCh, { title, add } = {}) {
  const box = h("div", { class: "adm-items" });
  function draw() {
    box.replaceChildren();
    arr.forEach((item, i) => {
      const name = strip(item?.[title] || item?.name || item?.title || `Item ${i + 1}`);
      box.append(h("details", { class: "adm-item", open: arr.length <= 2 ? true : null }, h("summary", {}, h("span", { class: "adm-item__n" }, i + 1), h("span", { class: "adm-item__t" }, name), listTools(arr, i, draw, onCh, { name })), h("div", { class: "adm-item__body" }, fieldsEd(item, fields, onCh))));
    });
    box.append(h("div", {}, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => {
      const sample = arr[arr.length - 1], n = sample ? blankLike(sample) : {};
      for (const f of fields) if (!(f.k in n)) n[f.k] = blankFor(f);
      arr.push(n); draw(); onCh();
      const all = box.querySelectorAll(".adm-item"); const el = all[all.length - 1]; if (el) { el.open = true; el.querySelector("input,textarea,select")?.focus(); }
    } }, add || "Add another")));
  }
  draw();
  return box;
}

/* ---- Google & sharing panel */
const RULES = [
  ["noindex", "Hide from Google", "The page stays out of Google and out of the sitemap."],
  ["nofollow", "Do not follow links", "Google does not follow the links on this page."],
  ["nosnippet", "No text under the title", "Google shows the title only, with no description or preview."],
  ["noimageindex", "Keep pictures out of Google Images", "Pictures on this page do not show in image search."],
  ["noarchive", "No saved copy", "Search engines keep no cached copy of this page."],
  ["nopreview", "No share preview", "No card with picture when the link is shared on WhatsApp, Facebook, LinkedIn or X."]
];
function seoPanel(sc, seo, row, onCh) {
  const def = row.defaults || { title: "", description: "" };
  const site = SITE + (sc.seo === "/" ? "" : sc.seo);
  const sTitle = h("b"), sDesc = h("span"), checks = h("ul", { class: "adm-checks" });
  const cardImg = h("figure", { class: "adm-share__img" }), cardT = h("b"), cardD = h("span");
  const meters = {};
  const inp = (k, label, { long, ph, help, lo, hi, pick } = {}) => {
    const id = nid();
    const el = h(long ? "textarea" : "input", { class: long ? "adm-ta" : "adm-in", id, rows: long ? 3 : null, placeholder: ph || "" });
    el.value = seo[k] || "";
    el.addEventListener("input", () => { seo[k] = el.value; upd(); onCh(); });
    let meter = null;
    if (lo) { meter = { bar: h("i"), n: h("span", { class: "adm-count" }), lo, hi, el, ph }; meters[k] = meter; }
    const top = meter ? meter.n : null;
    return h("div", { class: "adm-field" },
      h("div", { class: "adm-field__top" }, h("label", { for: id }, label), top, pick ? h("span", { class: "adm-field__acts" }, h("button", { class: "adm-link", type: "button", onclick: () => mediaDialog((u) => { el.value = u; el.dispatchEvent(new Event("input")); }) }, "Choose photo")) : null),
      el, meter ? h("div", { class: "adm-meter" }, meter.bar) : null, help ? h("p", { class: "adm-help" }, help) : null);
  };
  function upd() {
    const t = seo.title || def.title, d = seo.description || def.description, fw = (seo.focus || "").trim().toLowerCase();
    sTitle.textContent = t.length > 62 ? t.slice(0, 60) + "…" : t; sDesc.textContent = seo.nosnippet ? "" : d.length > 162 ? d.slice(0, 158) + "…" : d;
    for (const [k, m] of Object.entries(meters)) {
      const n = (seo[k] || m.ph || "").length, ok = n >= m.lo && n <= m.hi;
      m.n.textContent = `${n} / ${m.hi}`; m.n.className = "adm-count " + (ok ? "is-good" : "is-bad");
      m.bar.style.width = Math.min(100, (n / m.hi) * 100) + "%"; m.bar.className = ok ? "is-good" : n > m.hi ? "is-bad" : "is-low";
    }
    const list = [
      [t.length >= 30 && t.length <= 60, `Title is ${t.length} characters`, "30 to 60 show in full."],
      [d.length >= 120 && d.length <= 160, `Description is ${d.length} characters`, "120 to 160 show in full."],
      [/sublime ?hr/i.test(t), "SublimeHR is in the title", "Put the brand name in the title."]
    ];
    if (fw) list.push([t.toLowerCase().includes(fw), "Focus keyword is in the title", `Use "${seo.focus}" in the title.`], [d.toLowerCase().includes(fw), "Focus keyword is in the description", `Use "${seo.focus}" in the description.`]);
    else list.push([false, "Focus keyword", "Add the phrase people search for, to check the title against it."]);
    if (seo.noindex) list.push([false, "Hidden from Google", "Untick Hide from Google to show this page in search."]);
    checks.replaceChildren(...list.map(([ok, a, b]) => h("li", { class: ok ? "is-good" : "is-bad" }, h("span", { class: "adm-dot adm-dot--" + (ok ? "good" : "bad") }), h("span", {}, h("b", {}, a), ok ? null : h("small", {}, b)))));
    const img = seo.ogImage || "/assets/img/og-image.png";
    cardImg.style.backgroundImage = `url("${img}")`;
    cardT.textContent = seo.ogTitle || t; cardD.textContent = seo.ogDescription || d;
  }
  const rules = RULES.map(([k, label, help]) => {
    const c = h("input", { type: "checkbox", id: nid() }); c.checked = !!seo[k];
    c.onchange = () => { seo[k] = c.checked; upd(); onCh(); };
    return h("label", { class: "adm-rule", for: c.id }, c, h("span", {}, h("b", {}, label), h("small", {}, help)));
  });
  const sec = (title, open, ...kids) => h("details", { class: "adm-seo__sec", open: open ? true : null }, h("summary", {}, h("h2", { class: "adm-h3" }, title)), h("div", { class: "adm-seo__body" }, ...kids));
  const panel = h("aside", { class: "adm-card adm-seo", id: "seo", "aria-label": "Google and sharing" },
    h("div", { class: "adm-seo__h" }, h("h2", { class: "adm-h2" }, "Google & sharing"), row.drafted ? h("span", { class: "adm-pill adm-pill--read" }, "Draft") : null),
    sec("Google", true,
      h("div", { class: "adm-serp" }, h("small", {}, "sublimehr.com" + (sc.seo === "/" ? "" : " › " + sc.seo.replace(/^\/|\/$/g, "").replace(/\//g, " › "))), sTitle, sDesc),
      checks,
      inp("focus", "Focus keyword", { ph: "For example: attendance software", help: "The phrase people type into Google to find this page. Used for the checks only." }),
      inp("title", "SEO title", { ph: def.title, lo: 30, hi: 60, help: "Empty uses the page's own title." }),
      inp("description", "Meta description", { long: true, ph: def.description, lo: 120, hi: 160 })),
    sec("Social sharing", false,
      h("div", { class: "adm-share" }, cardImg, h("div", { class: "adm-share__t" }, h("small", {}, "sublimehr.com"), cardT, cardD)),
      h("p", { class: "adm-help" }, "Facebook, WhatsApp and LinkedIn. Empty fields use the Google title and description."),
      inp("ogTitle", "Share title", { ph: "Same as the SEO title" }),
      inp("ogDescription", "Share description", { long: true, ph: "Same as the meta description" }),
      inp("ogImage", "Share picture", { ph: "/assets/img/og-image.png", pick: true, help: "1200 × 630. Empty uses the site's share picture." }),
      h("p", { class: "adm-help" }, "X (Twitter). Empty fields use the share fields above."),
      inp("twTitle", "X title"), inp("twDescription", "X description", { long: true }), inp("twImage", "X picture", { pick: true })),
    sec("Search rules", false, h("p", { class: "adm-help" }, "Each rule is for this page only."), h("div", { class: "adm-stack adm-stack--s" }, rules)),
    sec("Advanced", false,
      inp("keywords", "Keywords", { ph: "attendance software, HR software", help: "Separate with commas. Google ignores them; some other search engines read them." }),
      inp("canonical", "Canonical address", { ph: site, help: "Only when the same content lives at another address. Empty is right for almost every page." })));
  upd();
  return panel;
}

/* ---- preview and page history */
function previewDialog(sc) {
  const frame = h("iframe", { title: "Preview of " + sc.name, src: sc.path });
  const wrap = h("div", { class: "adm-prev__frame", "data-w": "desk" }, frame);
  const seg = h("div", { class: "adm-seg", role: "group", "aria-label": "Preview size" }, [["desk", "Desktop"], ["phone", "Phone"]].map(([k, l]) => h("button", { type: "button", "aria-pressed": String(k === "desk"), onclick: (e) => { wrap.dataset.w = k; seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); } }, l)));
  const d = dialog("Preview: " + sc.name, h("div", { class: "adm-card__h" }, h("p", { class: "adm-help" }, "This is the page as it is live now. Drafts show here after you publish them."), seg), wrap);
  d.classList.add("adm-dlg--wide");
}
async function bundleHistory(sc, keys, labels) {
  const { revisions } = await api("/bundle/history", { method: "POST", body: { ...keys, seo: sc.seo || "" } });
  const d = dialog("History: " + sc.name,
    h("p", { class: "adm-help" }, "The versions before each save, newest first. Restoring one publishes it at once."),
    revisions.length ? h("ul", { class: "adm-list" }, revisions.map((r) => h("li", {},
      h("span", { class: "adm-list__main" }, h("b", {}, labels[r.ref] || r.ref), h("small", {}, `${dateTime(r.at)} · ${r.by === "code" ? "the original" : "saved by " + r.by}: ${strip(typeof r.value === "string" ? r.value : JSON.stringify(r.value)).slice(0, 120)}`)),
      h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: async () => { if (!confirm("Restore this version and publish it?")) return; try { await api(`/revisions/${r._id}/restore`, { method: "POST" }); d.close(); S.dirty = false; toast("Restored. The website is updated."); route(); } catch (e) { fail(e); } } }, "Restore")))) : h("p", { class: "adm-empty" }, "No earlier versions yet. Each publish keeps the version before it here."));
}

/* ---------------- Google & SEO list ---------------- */
async function viewSeo() {
  const { pages } = await api("/seo");
  const lvl = { good: "Ready", ok: "Could be better", bad: "Needs attention" };
  const count = (l) => pages.filter((p) => p.check.level === l).length;
  shell("Google & SEO", "How each page shows in Google", null,
    h("div", { class: "adm-grid adm-grid--3" },
      h("div", { class: "adm-card adm-stat adm-stat--mint" }, h("b", {}, count("good")), h("span", {}, "Ready")),
      h("div", { class: "adm-card adm-stat adm-stat--sun" }, h("b", {}, count("ok")), h("span", {}, "Could be better")),
      h("div", { class: "adm-card adm-stat" }, h("b", {}, count("bad")), h("span", {}, "Need attention"))),
    h("section", { class: "adm-card" },
      h("p", { class: "adm-help" }, "Every page already has a sitemap entry, a canonical address, share cards and schema.org data. Open a page to change its Google title, description, share card and search rules."),
      h("div", { class: "adm-tscroll" }, h("table", { class: "adm-table adm-table--stack" },
        h("thead", {}, h("tr", {}, h("th", {}, "Page & how it shows in Google"), h("th", {}, "What to improve"), h("th", {}, h("span", { class: "adm-vh" }, "Improve")))),
        h("tbody", {}, pages.map((p) => { const sc = screenForPath(p.path); return h("tr", {},
          h("td", { "data-k": "main" }, h("div", { class: "adm-serp adm-serp--s" }, h("small", {}, "sublimehr.com" + (p.path === "/" ? "" : p.path)), h("b", {}, p.live.title), h("span", {}, p.live.description)), p.noindex ? h("span", { class: "adm-pill adm-pill--bad" }, "Hidden from Google") : null),
          h("td", {}, h("span", { class: "adm-pill adm-pill--" + p.check.level }, h("span", { class: "adm-dot adm-dot--" + p.check.level }), lvl[p.check.level]), p.check.tips.length ? h("ul", { class: "adm-tips" }, p.check.tips.map((t) => h("li", {}, t))) : null),
          h("td", {}, sc ? h("a", { class: "adm-btn adm-btn--go adm-btn--sm", href: editHref(sc, "seo") }, "Improve") : null)); }))))));
}

/* ---------------- Google codes and redirects (admin) ---------------- */
async function viewGoogleCodes() {
  const { google, redirects } = await api("/settings");
  const f = (id, label, val, help, ph) => { const i = h("input", { class: "adm-in", id, placeholder: ph || "" }); i.value = val || ""; return [i, fieldWrap(label, id, i, { help })]; };
  const [gv, gvF] = f("st-g", "Google Search Console code", google.googleVerify, "The content of the google-site-verification tag Search Console gives you.");
  const [bv, bvF] = f("st-b", "Bing Webmaster code", google.bingVerify);
  const [ga, gaF] = f("st-a", "Google Analytics 4 ID", google.ga4, "Looks like G-XXXXXXXXXX. Leave empty for no analytics.", "G-");
  const [mp, mpF] = f("st-m", "Meta (Facebook) Pixel ID", google.metaPixel, "The dataset / Pixel ID from Meta Events Manager, only digits. Leave empty for no Meta tracking. Form leads also go to Meta from the server (Conversions API): see backend/README.md.", "1816432046317337");
  const head = h("textarea", { class: "adm-ta", id: "st-h", rows: 4, placeholder: "<meta …> or <script …>" }); head.value = google.headCode || "";
  const btn = h("button", { class: "adm-btn adm-btn--go", type: "button", onclick: async () => { btn.disabled = true; try { await api("/settings", { method: "PUT", body: { google: { googleVerify: gv.value, bingVerify: bv.value, ga4: ga.value, metaPixel: mp.value, headCode: head.value }, redirects } }); toast("Saved. The website is updated."); } catch (e) { fail(e); } btn.disabled = false; } }, "Save and publish");
  shell("Google codes & analytics", crumbs(["Site settings", "#/settings"], "Verification and tracking"), null,
    h("section", { class: "adm-card adm-narrow" }, gvF, bvF, gaF, mpF,
      fieldWrap("Extra code in every page head", "st-h", head, { help: "For another verification tag or tracking script. Only paste code from a service you trust." }),
      h("div", { class: "adm-save" }, h("span", { class: "adm-save__msg" }, "Saved settings publish at once."), btn)));
}
async function viewRedirects() {
  const { google, redirects } = await api("/settings");
  const list = clone(redirects);
  const rbox = h("div", { class: "adm-items" });
  const drawR = () => rbox.replaceChildren(...list.map((x, i) => { const a = h("input", { class: "adm-in", placeholder: "/old-address/", "aria-label": `Redirect ${i + 1}: old address`, value: x.from }), b = h("input", { class: "adm-in", placeholder: "/new-address/", "aria-label": `Redirect ${i + 1}: new address`, value: x.to }); a.oninput = () => (x.from = a.value); b.oninput = () => (x.to = b.value); return h("div", { class: "adm-prim" }, h("div", { class: "adm-row2" }, a, b), h("span", { class: "adm-tools" }, h("button", { type: "button", class: "is-bad", "aria-label": `Remove redirect ${i + 1}`, onclick: () => { list.splice(i, 1); drawR(); } }, svg("trash")))); }),
    list.length ? null : h("p", { class: "adm-empty" }, "No redirects yet."),
    h("div", {}, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => { list.push({ from: "", to: "" }); drawR(); rbox.querySelectorAll("input")[list.length * 2 - 2]?.focus(); } }, "Add a redirect")));
  drawR();
  const btn = h("button", { class: "adm-btn adm-btn--go", type: "button", onclick: async () => { btn.disabled = true; try { await api("/settings", { method: "PUT", body: { google, redirects: list } }); toast("Saved. The website is updated."); } catch (e) { fail(e); } btn.disabled = false; } }, "Save and publish");
  shell("Link redirection", crumbs(["Site settings", "#/settings"], "Old addresses to new ones"), null,
    h("section", { class: "adm-card adm-narrow" }, h("p", { class: "adm-help" }, "Send an old or renamed address to a new one (permanent, 301). Both start with /. Left: the old address. Right: where it now goes."), rbox,
      h("div", { class: "adm-save" }, h("span", { class: "adm-save__msg" }, "Saved redirects work at once."), btn)));
}


/* ---------------- login ---------------- */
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



function previewPane(path, { phone = false } = {}) {
  const frame = h("iframe", { title: "Live preview of " + path, src: path, loading: "lazy" });
  const wrap = h("div", { class: "adm-prev__frame", "data-w": phone ? "phone" : "desk" }, frame, h("div", { class: "adm-prev__busy" }, "Publishing…"));
  const seg = h("div", { class: "adm-seg", role: "group", "aria-label": "Preview size" }, [["desk", "Desktop"], ["phone", "Phone"]].map(([k, l]) => h("button", { type: "button", "aria-pressed": String(wrap.dataset.w === k), onclick: (e) => { wrap.dataset.w = k; seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.target))); } }, l)));
  const el = h("aside", { class: "adm-prev", "aria-label": "Live preview" }, h("div", { class: "adm-prev__bar" }, h("b", {}, "Live page"), seg, h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: path, target: "_blank", rel: "noopener" }, "Open", svg("ext"))), wrap);
  return { el, busy: (on) => wrap.classList.toggle("is-busy", on), reload: () => { try { frame.contentWindow.location.reload(); } catch { frame.src = path; } } };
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

/* ---------------- users, account, activity ---------------- */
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
  const qs = new URLSearchParams(query);
  document.querySelectorAll("dialog.adm-dlg").forEach((d) => d.remove()); // a window belongs to the page it was opened on
  try {
    await loadMods();
    if (!parts.length) await viewDashboard();
    else if (parts[0] === "pages") await viewPages();
    else if (parts[0] === "modules") await viewModules();
    else if (parts[0] === "edit") await viewEdit(parts[1], qs.get("tab"));
    else if (parts[0] === "page") location.replace("#/pages");
    else if (parts[0] === "block") { const p = placeOf(parts[1], "block"); if (p) location.replace(editHref(p.s, p.t.id)); else await viewBlock(parts[1]); }
    else if (parts[0] === "seo") { const sc = parts[1] && screenForPath(parts[1]); if (sc) location.replace(editHref(sc, "seo")); else await viewSeo(); }
    else if (parts[0] === "enquiries") await viewEnquiries(query);
    else if (parts[0] === "media") await viewMedia();
    else if (parts[0] === "settings") await viewSettingsHub();
    else if (parts[0] === "google-codes") await viewGoogleCodes();
    else if (parts[0] === "redirects") await viewRedirects();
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
