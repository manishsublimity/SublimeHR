// SublimeHR admin panel: one small app, hash routes, talks to /admin/api. All user text goes in via textContent.
// What each screen shows (pages, sections, field labels) comes from schema.js.
import { PAGES, MENUS, SETTINGS, modulePage } from "./schema.js?v=4";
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
const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
Object.assign(ICONS, {
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  bell: I('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>'),
  dots: I('<circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/>'),
  back: I('<path d="M19 12H5M12 19l-7-7 7-7"/>'),
  info: I('<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>'),
  edit: I('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>'),
  out: I('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  user: I('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
  key: I('<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M16 7l3 3M14 9l2 2"/>'),
  pause: I('<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'),
  play: I('<path d="m6 4 14 8-14 8z"/>'),
  undo: I('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>'),
  grip: I('<circle cx="9" cy="6" r="1.2" fill="currentColor"/><circle cx="15" cy="6" r="1.2" fill="currentColor"/><circle cx="9" cy="12" r="1.2" fill="currentColor"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/><circle cx="9" cy="18" r="1.2" fill="currentColor"/><circle cx="15" cy="18" r="1.2" fill="currentColor"/>'),
  check: I('<path d="M20 6 9 17l-5-5"/>'),
  lock: I('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  mail: I('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
  upload: I('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
  draft: I('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 14h6M9 18h4"/>'),
  signin: I('<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>'),
  bin: I('<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6"/>'),
  shield: I('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'),
  chart: I('<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>'),
  verify: I('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>'),
  menus: I('<path d="M4 6h16M4 12h10M4 18h7"/>'),
  globe: I('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
  dot: I('<circle cx="12" cy="12" r="4" fill="currentColor"/>'),
  x: I('<path d="M6 6l12 12M18 6 6 18"/>'),
  arrow: I('<path d="M5 12h14M13 6l6 6-6 6"/>')
});

/* ---------------- shared parts: tooltip, ⋮ menu, pagination, empty state, "What is this?", switch, setting row ---------------- */
let tipN = 0;
function tip(text) {
  if (!text) return null;
  const id = "tip" + tipN++;
  const box = h("span", { class: "tt-box", role: "tooltip", id }, text);
  const b = h("button", { type: "button", class: "tt", "aria-label": "More about this", "aria-describedby": id, onclick: (e) => { e.preventDefault(); b.classList.toggle("is-open"); } }, svg("info"), box);
  b.addEventListener("blur", () => b.classList.remove("is-open"));
  return b;
}
let openMenu = null;
function closeMenus() { if (openMenu) { openMenu.hidden = true; openMenu.previousSibling?.setAttribute("aria-expanded", "false"); openMenu = null; } }
document.addEventListener("click", (e) => { if (openMenu && !e.target.closest(".km")) closeMenus(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenus(); });
// items: [icon, label, action (fn or href), { bad, ext }]
function kebab(items, label = "More actions") {
  const list = h("div", { class: "km__list", role: "menu", hidden: true },
    items.filter(Boolean).map(([ic, text, act, o = {}]) => typeof act === "string"
      ? h("a", { role: "menuitem", class: "km__it" + (o.bad ? " is-bad" : ""), href: act, target: o.ext ? "_blank" : null, rel: o.ext ? "noopener" : null, onclick: () => closeMenus() }, svg(ic), text, o.ext ? svg("ext") : null)
      : h("button", { type: "button", role: "menuitem", class: "km__it" + (o.bad ? " is-bad" : ""), onclick: (e) => { e.stopPropagation(); closeMenus(); act(); } }, svg(ic), text)));
  const btn = h("button", { type: "button", class: "km__btn", "aria-label": label, "aria-haspopup": "menu", "aria-expanded": "false", onclick: (e) => {
    e.stopPropagation(); const was = !list.hidden; closeMenus(); if (was) return;
    list.hidden = false; btn.setAttribute("aria-expanded", "true"); openMenu = list;
    const r = btn.getBoundingClientRect(); list.classList.toggle("is-up", r.bottom + list.offsetHeight + 16 > innerHeight && r.top > list.offsetHeight + 16);
    list.querySelector(".km__it")?.focus();
  } }, svg("dots"));
  return h("div", { class: "km" }, btn, list);
}
const PER = [10, 20, 50, 100];
const getPer = () => { const n = +localStorage.getItem("adm-per"); return PER.includes(n) ? n : 10; };
function pagerBar(total, page, per, go) {
  if (!total) return null;
  const pages = Math.max(1, Math.ceil(total / per)), a = (page - 1) * per + 1, b = Math.min(total, page * per);
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== "…") nums.push("…");
  const sel = h("select", { class: "adm-sel pgn__per", "aria-label": "Rows per page" }, PER.map((n) => h("option", { value: n, selected: n === per }, n + " per page")));
  sel.onchange = () => { localStorage.setItem("adm-per", sel.value); go(1, +sel.value); };
  return h("div", { class: "pgn" }, h("span", { class: "pgn__info" }, `Showing ${a}–${b} of ${total}`),
    pages > 1 ? h("div", { class: "pgn__nums" },
      h("button", { type: "button", class: "pgn__b", disabled: page <= 1, "aria-label": "Previous page", onclick: () => go(page - 1) }, svg("back")),
      nums.map((n) => n === "…" ? h("span", { class: "pgn__gap" }, "…") : h("button", { type: "button", class: "pgn__b", "aria-current": n === page ? "page" : null, onclick: () => go(n) }, n)),
      h("button", { type: "button", class: "pgn__b", disabled: page >= pages, "aria-label": "Next page", onclick: () => go(page + 1) }, svg("arrow"))) : null,
    sel);
}
// client-side pages of a list; render(slice) returns the list element
function paged(items, render) {
  const box = h("div", { class: "pgn-wrap" });
  let page = 1, per = getPer();
  function draw() {
    const pages = Math.max(1, Math.ceil(items.length / per)); page = Math.min(page, pages);
    box.replaceChildren(render(items.slice((page - 1) * per, page * per)), pagerBar(items.length, page, per, (p, n) => { page = p; if (n) per = n; draw(); }) || "");
  }
  draw();
  return box;
}
function emptyState(ic, title, text, action) {
  return h("div", { class: "es" }, h("span", { class: "es__ic" }, svg(ic)), h("b", { class: "es__t" }, title), text ? h("p", { class: "es__p" }, text) : null, action || null);
}
function whatIs(ic, text, { link, pill, tone = "good" } = {}) {
  return h("section", { class: "wi" }, h("span", { class: "wi__ic" }, svg(ic)),
    h("div", { class: "wi__t" }, h("b", {}, "What is this?"), h("p", {}, text), link ? h("a", { href: link[1], target: "_blank", rel: "noopener" }, link[0], " ↗") : null),
    pill ? h("span", { class: "adm-pill adm-pill--" + tone + " wi__pill" }, h("span", { class: "adm-dot adm-dot--" + tone }), pill) : null);
}
function sw(on, onchange, label) {
  const b = h("button", { type: "button", role: "switch", class: "sw-t", "aria-checked": String(!!on), "aria-label": label, onclick: (e) => { e.preventDefault(); const v = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(v)); onchange(v); } }, h("i"));
  return b;
}
function stRow(name, explain, control, { full = false, chip } = {}) {
  return h("div", { class: "st-row" + (full ? " st-row--full" : "") }, h("div", { class: "st-row__t" }, h("b", {}, name, chip || null), explain ? h("p", {}, explain) : null), h("div", { class: "st-row__c" }, control));
}
const openChip = (href) => h("a", { class: "st-open", href, target: "_blank", rel: "noopener" }, "Open ↗");
function stCard(title, sub, ...rows) { return h("section", { class: "adm-card st-card" }, h("div", { class: "st-card__h" }, h("h2", { class: "adm-h3" }, title), sub ? h("p", { class: "adm-small" }, sub) : null), ...rows); }
// one sticky save bar for settings pages
function saveBar(onSave) {
  const dot = h("span", { class: "adm-dot adm-dot--good" }), msg = h("span", {}, "All changes saved");
  const btn = h("button", { class: "adm-btn adm-btn--go", type: "button", disabled: true }, "Save changes");
  const bar = h("div", { class: "sb" }, h("span", { class: "sb__msg" }, dot, msg), btn);
  const set = (dirty) => { S.dirty = dirty; btn.disabled = !dirty; dot.className = "adm-dot adm-dot--" + (dirty ? "ok" : "good"); msg.textContent = dirty ? "You have changes that are not saved" : "All changes saved"; bar.classList.toggle("is-dirty", dirty); };
  const save = async () => { if (btn.disabled) return; btn.disabled = true; try { await onSave(); set(false); toast("Saved. The website is updated."); } catch (e) { fail(e); btn.disabled = false; } };
  btn.onclick = save; S.save = save;
  return { el: bar, dirty: () => set(true), set };
}
const initials = (n) => String(n || "?").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const dayLabel = (d) => { const t = new Date(d), today = new Date(); today.setHours(0, 0, 0, 0); const k = Math.round((today - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return k === 0 ? "Today" : k === 1 ? "Yesterday" : t.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }); };
const hhmm = (d) => new Date(d).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

/* ---------------- screens: built from schema.js ---------------- */
function screens() { return [...PAGES, ...MENUS, ...SETTINGS, ...(S.mods || []).map((m) => modulePage(m.slug, m.name, m.story))]; }
const screenOf = (id) => screens().find((s) => s.id === id);
const keysOf = (sc) => { const t = new Set(), b = new Set(); for (const tab of sc.tabs) for (const f of tab.fields) (f.t ? t : b).add(f.t || f.b); for (const x of sc.switches || []) b.add(x.b); return { texts: [...t], blocks: [...b] }; };
function placeOf(key, type) { for (const s of screens()) for (const t of s.tabs) for (const f of t.fields) if ((type === "text" ? f.t : f.b) === key) return { s, t }; return null; }
const screenForPath = (p) => screens().find((s) => s.seo === p);
const editHref = (s, tab) => `#/edit/${s.id}${tab ? "?tab=" + tab : ""}`;

/* ---------------- shell ---------------- */
const NAV = [
  [null, [["#/", "home", "Dashboard"]]],
  ["Content", [["#/pages", "pages", "Pages"], ["#/products", "grid", "Products"], ["#/edit/faq", "help", "FAQs"]]],
  ["Menus, header & footer", [["#/menus", "menus", "Menus"], ["#/edit/header", "top", "Header"], ["#/edit/footer", "bottom", "Footer"]]],
  ["Inbox", [["#/enquiries", "inbox", "Enquiries"]]],
  ["Google & SEO", [["#/seo", "google", "Pages & titles"], ["#/seo-engines", "globe", "Search engines", true], ["#/seo-business", "building", "Business details", true], ["#/seo-schema", "code", "Structured data", true], ["#/seo-ai", "spark", "AI & answer engines", true], ["#/seo-verify", "verify", "Verification", true], ["#/seo-tracking", "chart", "Tracking & ads", true], ["#/redirects", "link", "Link redirection", true], ["#/seo-more", "gear", "More settings", true]]],
  ["Settings", [["#/settings", "gear", "Site details"], ["#/users", "users", "Users", true], ["#/activity", "clock", "Activity log"], ["#/trash", "bin", "Deleted items"]]]
];
function navCurrent() {
  const p = location.hash.split("?")[0] || "#/";
  const all = NAV.flatMap((g) => g[1].map((n) => n[0]));
  if (all.includes(p)) return p;
  if (/^#\/edit\/(module-|modshared)/.test(p) || p === "#/modules") return "#/products";
  if (/^#\/edit\/(company|forms|apidata)/.test(p) || p === "#/media" || p === "#/account") return "#/settings";
  if (p.startsWith("#/edit/")) return "#/pages";
  if (p.startsWith("#/seo")) return "#/seo";
  return (p.split("/").slice(0, 2).join("/")) || "#/";
}
let newCount = 0;
const roleName = (r) => (r === "admin" ? "Admin" : "Editor");
function avatar(name, role, cls = "") { return h("i", { class: "av av--" + (role || "editor") + (cls ? " " + cls : ""), "aria-hidden": "true" }, initials(name)); }

// the bell: unread enquiries, drafts waiting, password requests
async function bellPanel(btn, badge) {
  const box = h("div", { class: "tb-pop tb-bell", role: "dialog", "aria-label": "Notifications", hidden: true });
  async function load() {
    const n = await api("/notices");
    newCount = n.unread;
    const total = n.unread + n.drafts.length + n.resets.length;
    badge.textContent = total > 9 ? "9+" : total; badge.hidden = !total;
    const sec = (title, rows) => rows.length ? [h("p", { class: "tb-pop__h" }, title), ...rows] : [];
    box.replaceChildren(h("div", { class: "tb-pop__top" }, h("b", {}, "Notifications")),
      ...(total ? [
        ...sec("New enquiries", n.enquiries.map((e) => h("a", { class: "tb-note", href: "#/enquiries?status=new" }, h("span", { class: "tb-note__ic is-blue" }, svg("inbox")), h("span", {}, h("b", {}, e.name + (e.company ? ", " + e.company : "")), h("small", {}, `${e.formName} · ${when(e.createdAt)}`))))),
        ...sec("Waiting to be published", n.drafts.map((d) => { const sc = screenOf(d._id); return h("a", { class: "tb-note", href: sc ? editHref(sc) : "#/pages" }, h("span", { class: "tb-note__ic is-amber" }, svg("draft")), h("span", {}, h("b", {}, d.name), h("small", {}, `Draft by ${d.by}, ${when(d.at)}`))); })),
        ...sec("Asked for a new password", n.resets.map((x) => h("a", { class: "tb-note", href: "#/users" }, h("span", { class: "tb-note__ic is-red" }, svg("key")), h("span", {}, h("b", {}, `${x.name} (${x._id})`), h("small", {}, `Send a reset link from Users · ${when(x.at)}`)))))
      ] : [h("div", { class: "tb-pop__empty" }, svg("check"), "You are all caught up.")]));
  }
  btn.addEventListener("click", (e) => { e.stopPropagation(); const was = !box.hidden; document.querySelectorAll(".tb-pop").forEach((p) => (p.hidden = true)); box.hidden = was; if (!was) load().catch(fail); });
  load().catch(() => {});
  return box;
}
document.addEventListener("click", (e) => { if (!e.target.closest(".tb-pop, .tb-ib, .tb-me")) document.querySelectorAll(".tb-pop").forEach((p) => (p.hidden = true)); });

function shell(title, sub, acts, ...body) {
  const cur = navCurrent();
  const back = sub && typeof sub === "object" && !(sub instanceof Node) ? sub.back : null;
  const subText = sub && typeof sub === "object" && !(sub instanceof Node) ? sub.sub : sub;
  const nav = h("nav", { class: "adm-nav", "aria-label": "Admin" },
    NAV.map(([grp, items]) => {
      const list = items.filter((n) => !n[3] || S.me.role === "admin");
      return [grp ? h("p", { class: "adm-nav__lbl" }, grp) : null,
        list.map(([href, ic, label]) => h("a", { href, "aria-current": cur === href ? "page" : null }, svg(ic), label, label === "Enquiries" && newCount ? h("em", {}, newCount) : null))];
    }));
  const shellEl = h("div", { class: "adm-shell" });
  const brand = () => h("a", { class: "adm-brand", href: "#/" }, h("img", { src: "/assets/img/sublimehr-logo.png", alt: "" }), h("span", {}, "Sublime", h("b", {}, "HR"), h("small", {}, "Admin panel")));
  const badge = h("em", { class: "tb-badge", hidden: true });
  const bellBtn = h("button", { type: "button", class: "tb-ib", "aria-label": "Notifications" }, svg("bell"), badge);
  const meMenu = h("div", { class: "tb-pop tb-mepop", hidden: true },
    h("div", { class: "tb-pop__top" }, avatar(S.me.name, S.me.role), h("span", {}, h("b", {}, S.me.name), h("small", {}, `${roleName(S.me.role)} · ${S.me.username}`))),
    h("a", { class: "km__it", href: "#/account" }, svg("user"), "My account"),
    h("a", { class: "km__it", href: "/", target: "_blank", rel: "noopener" }, svg("globe"), "View the website", svg("ext")),
    h("button", { type: "button", class: "km__it is-bad", onclick: async () => { await api("/logout", { method: "POST" }); S.me = null; renderLogin(); } }, svg("out"), "Sign out"));
  const meBtn = h("button", { type: "button", class: "tb-me", "aria-label": "Your account", onclick: (e) => { e.stopPropagation(); const was = !meMenu.hidden; document.querySelectorAll(".tb-pop").forEach((p) => (p.hidden = true)); meMenu.hidden = was; } },
    avatar(S.me.name, S.me.role), h("span", { class: "tb-me__t" }, h("b", {}, S.me.name.split(" ")[0]), h("small", {}, roleName(S.me.role))));
  const titleEl = typeof title === "string" ? h("h1", { class: "tb-h1" }, title) : title;
  const bar = h("header", { class: "tb" },
    h("button", { type: "button", class: "tb-ib tb-burger", "aria-label": "Open the menu", onclick: () => shellEl.classList.toggle("is-menu") }, svg("menu")),
    back ? h("a", { class: "tb-ib tb-back", href: back, "aria-label": "Back" }, svg("back")) : null,
    h("div", { class: "tb-t" }, titleEl, subText ? h("p", { class: "tb-sub" }, subText) : null),
    h("div", { class: "tb-r" },
      acts ? h("div", { class: "tb-acts" }, acts) : null,
      h("button", { type: "button", class: "adm-btn adm-btn--go adm-btn--sm tb-qa", onclick: quickAdd, title: "Quick add (Ctrl+K)" }, svg("plus"), h("span", {}, "Quick add"), h("kbd", {}, "Ctrl K")),
      h("div", { class: "tb-rel" }, bellBtn),
      h("div", { class: "tb-rel" }, meBtn, meMenu)));
  shellEl.append(
    h("aside", { class: "adm-rail" }, brand(), nav),
    h("div", { class: "adm-body" }, bar, h("main", { class: "adm-main", id: "main" }, ...body)));
  bellPanel(bellBtn, badge).then((p) => bellBtn.parentNode.append(p));
  shellEl.addEventListener("click", (e) => { if (e.target.closest(".adm-nav a")) shellEl.classList.remove("is-menu"); });
  document.title = (typeof title === "string" ? title : titleEl.querySelector("h1")?.textContent || titleEl.textContent) + " | SublimeHR admin";
  app.replaceChildren(shellEl);
  window.scrollTo(0, 0);
  return shellEl;
}
const crumbs = (...parts) => parts.map((p) => (Array.isArray(p) ? p[0] : p)).join(" · ");

// Quick add (Ctrl+K): jump to any screen or start a common job
function quickAdd() {
  if (document.querySelector(".qa-dlg")) return;
  const jobs = [
    ["upload", "Upload a photo", "Photos", "#/media"],
    S.me.role === "admin" ? ["link", "Add a redirection", "Google & SEO", "#/redirects?add=1"] : null,
    S.me.role === "admin" ? ["user", "Add someone to the team", "Users", "#/users?add=1"] : null,
    ["inbox", "Read new enquiries", "Inbox", "#/enquiries?status=new"],
    ["help", "Add a question to the FAQs", "Content", "#/edit/faq"],
    ...screens().map((s) => [s.seo ? "pages" : "gear", "Edit " + s.name, s.what || "", editHref(s)]),
    ...NAV.flatMap(([g, items]) => items.filter((n) => !n[3] || S.me.role === "admin").map(([href, ic, label]) => [ic, "Open " + label, g || "", href]))
  ].filter(Boolean);
  const q = h("input", { class: "adm-in qa-in", type: "search", placeholder: "What do you want to do? Try “photo”, “pricing” or “redirect”", "aria-label": "Search actions" });
  const list = h("div", { class: "qa-list", role: "listbox" });
  let sel = 0, rows = [];
  const go = (href) => { d.close(); location.hash = href; };
  function draw() {
    const w = q.value.trim().toLowerCase();
    rows = jobs.filter((j) => !w || (j[1] + " " + j[2]).toLowerCase().includes(w)).slice(0, 40);
    sel = Math.min(sel, Math.max(0, rows.length - 1));
    list.replaceChildren(...(rows.length ? rows.map((j, i) => h("button", { type: "button", role: "option", class: "qa-row", "aria-selected": String(i === sel), onclick: () => go(j[3]) }, h("span", { class: "qa-row__ic" }, svg(j[0])), h("span", { class: "qa-row__t" }, h("b", {}, j[1]), j[2] ? h("small", {}, j[2]) : null), svg("arrow"))) : [h("p", { class: "qa-none" }, "Nothing matches. Try another word.")]));
    list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }
  q.addEventListener("input", () => { sel = 0; draw(); });
  q.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(rows.length - 1, sel + 1); draw(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
    else if (e.key === "Enter" && rows[sel]) { e.preventDefault(); go(rows[sel][3]); }
  });
  const d = dialog("Quick add", q, list);
  d.classList.add("qa-dlg");
  draw(); q.focus();
}
document.addEventListener("keydown", (e) => {
  if (!S.me) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === "k") { e.preventDefault(); quickAdd(); }
  if ((e.ctrlKey || e.metaKey) && k === "s") { e.preventDefault(); if (S.save) S.save(); }
});

/* ---------------- dashboard ---------------- */
async function viewDashboard() {
  let days = +(sessionStorage.getItem("adm-days") || 30);
  const box = h("div", { class: "adm-grid" });
  shell(`Hello, ${S.me.name.split(" ")[0]}`, "Here is what is happening on the website", h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "#/pages" }, svg("edit"), "Edit a page"), box);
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
        h("div", { class: "adm-grid" },
        h("section", { class: "adm-card" }, h("div", { class: "adm-card__h" }, h("h2", { class: "adm-h2" }, "Enquiries over time"), seg),
          d.inPeriod ? [
            h("div", { class: "adm-chart", role: "img", "aria-label": `Enquiries per day, last ${days} days, ${d.inPeriod} in all` }, bars),
            h("div", { class: "adm-chart__x" }, h("span", {}, new Date(Date.now() - (days - 1) * 864e5).toLocaleDateString(undefined, { day: "numeric", month: "short" })), h("span", {}, "Today")),
            h("ul", { class: "adm-list" }, d.byForm.map((f) => h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, f._id)), h("span", { class: "adm-pill" }, f.n))))
          ] : h("p", { class: "adm-empty" }, "No enquiries in this period yet. The chart fills in as forms come in.")),
          h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "Waiting to be published"),
          h("ul", { class: "adm-list" }, drafts.length ? drafts.map((x) => { const sc = screenOf(x._id); return h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, x.name), h("small", {}, `Draft by ${x.by}, ${when(x.at)}`)), sc ? h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: editHref(sc) }, "Open") : null); }) : h("li", { class: "adm-empty" }, "No drafts. Use Save draft on any page to keep changes without publishing them."))),
  h("section", { class: "adm-card" }, h("div", { class: "adm-card__h" }, h("h2", { class: "adm-h2" }, "Website"), h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: async (e) => { e.target.disabled = true; try { await api("/build", { method: "POST" }); toast("Website published again"); load(); } catch (x) { fail(x); } e.target.disabled = false; } }, "Publish the website again")),
        h("ul", { class: "adm-list" },
          h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, "Last published"), h("small", {}, d.build.last ? `${when(d.build.last.at)}, in ${d.build.last.ms} ms` : "Not since the server started")), h("span", { class: "adm-pill adm-pill--" + (d.build.last?.ok === false ? "bad" : "ok") }, d.build.last?.ok === false ? "Failed" : "Live")),
          h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, "Fields changed in the panel"), h("small", {}, `of ${d.fields} editable fields`)), h("span", { class: "adm-pill" }, d.edited)),
          h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, "Photos"), h("small", {}, `${d.media} uploaded`)), h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "#/media" }, "Open"))))),
        h("div", { class: "adm-grid" },
        h("section", { class: "adm-card" }, h("div", { class: "adm-card__h" }, h("h2", { class: "adm-h2" }, "Latest enquiries"), h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "#/enquiries" }, "See all")),
          h("ul", { class: "adm-list" }, d.latest.length ? d.latest.map((e) => h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, e.name + (e.company ? ", " + e.company : "")), h("small", {}, `${e.ref} · ${e.formName} · ${when(e.createdAt)}`)), h("span", { class: "adm-pill adm-pill--" + e.status }, human(e.status)))) : h("li", { class: "adm-empty" }, "Enquiries from the website forms show up here."))),
        h("section", { class: "adm-card" }, h("h2", { class: "adm-h2" }, "Latest changes"),
          h("ul", { class: "adm-list" }, d.recent.length ? d.recent.map((a) => h("li", {}, h("span", { class: "adm-list__main" }, h("b", {}, `${a.by} ${a.action} ${a.target}`), h("small", {}, (a.detail ? a.detail + " · " : "") + when(a.at))))) : h("li", { class: "adm-empty" }, "Nothing changed yet. Edits show up here with who made them."))))));
  }
  await load();
}

/* ---------------- page lists ---------------- */
async function viewPages() {
  const { drafts } = await api("/drafts");
  shell("Pages", "Open a page to change it section by section, in the order the sections appear on the website", null,
    ...pageListView(PAGES.filter((p) => p.id !== "modshared"), new Set(drafts.map((d) => d._id)), { placeholder: "Find a page, or any words on the website", textSearch: true }));
}
async function viewSettingsHub() {
  const cards = [
    ["#/edit/company", "gear", "Company details", "Name, phone, WhatsApp, logo, share picture and the Google Sheet form address."],
    ["#/edit/forms", "inbox", "Forms", "Phone country codes, contact topics and the 30-minute demo plan."],
    ["#/media", "photo", "Photos", "Every picture uploaded to the website. The picture fields open this library too."],
    ["#/edit/apidata", "grid", "Lists for apps", "Two lists no page shows; apps read them from /api."],
    ["#/account", "key", "My account", "Change your own password."]
  ];
  shell("Site details", "Everything about the website that is not a page", null,
    whatIs("gear", "The details the whole website uses: company name, phone, logo, forms and photos. Change them here once and every page follows.", { pill: "Used on every page" }),
    h("div", { class: "adm-pages" }, cards.map(([href, ic, t, p]) => h("a", { class: "adm-card adm-pg", href }, h("div", { class: "adm-pg__row" }, h("span", { class: "adm-pg__ic" }, svg(ic)), h("h2", { class: "adm-h3" }, t)), h("p", {}, p)))));
}

/* ---------------- the page editor: sections as tabs, Google panel on the right ---------------- */
const SEO_TEXT_KEYS = ["title", "description", "focus", "ogTitle", "ogDescription", "ogImage", "twTitle", "twDescription", "twImage", "keywords", "canonical"];
const SEO_FLAGS = ["noindex", "nofollow", "nosnippet", "noimageindex", "noarchive", "nopreview"];
const seoPick = (s) => Object.fromEntries([...SEO_TEXT_KEYS.map((k) => [k, s[k] || ""]), ...SEO_FLAGS.map((k) => [k, !!s[k]])]);
const pickPath = (v, path) => { for (const p of path || []) v = typeof p === "object" ? v.find((x) => x[Object.keys(p)[0]] === Object.values(p)[0]) : v?.[p]; return v; };
let uid = 0;
const nid = () => "x" + uid++;
function fieldWrap(label, id, input, { help, acts, pill, half, sw: swEl } = {}) {
  const tag = input?.tagName;
  const isHalf = half ?? ((tag === "INPUT" && input.type !== "checkbox") || tag === "SELECT" || input?.classList?.contains("adm-iconpick") || input?.classList?.contains("adm-cell") || input?.classList?.contains("lk"));
  return h("div", { class: "adm-field" + (isHalf ? " adm-field--half" : "") },
    label ? h("div", { class: "adm-field__top" }, id ? h("label", { for: id }, label) : h("span", { class: "adm-label" }, label), tip(help), pill, acts || swEl ? h("span", { class: "adm-field__acts" }, acts, swEl) : null) : null,
    input);
}

async function viewEdit(id, tabId) {
  const sc = screenOf(id);
  if (!sc) return shell("Not found", { sub: "This page is not in the panel", back: "#/pages" }, null, emptyState("pages", "This page is not in the panel", "It may have been renamed.", h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "#/pages" }, "All pages")));
  if (!S.icons) S.icons = (await api("/icons")).icons;
  const keys = keysOf(sc);
  const data = await api("/bundle/load", { method: "POST", body: { page: sc.id, ...keys, seo: sc.seo || "" } });
  const T = {}, B = {};
  for (const k of keys.texts) if (data.texts[k]) T[k] = data.texts[k].value;
  for (const k of keys.blocks) if (data.blocks[k]) B[k] = clone(data.blocks[k].value);
  const seo = data.seo ? seoPick(data.seo) : null, seo0 = seo ? JSON.stringify(seo) : "";
  const labels = {};
  sc.tabs.forEach((t) => t.fields.forEach((f) => (labels[f.t ? "t:" + f.t : "c:" + f.b] = `${t.name} › ${f.label}`)));
  (sc.switches || []).forEach((x) => (labels["c:" + x.b] = "Show switches"));
  if (sc.seo) labels["s:" + sc.seo] = "Google & sharing";
  const switches = (sc.switches || []).filter((x) => B[x.b] && typeof B[x.b] === "object");
  const prod = /^module-/.test(sc.id) && Array.isArray(B.modules) ? B.modules.find((m) => m.slug === sc.id.slice(7)) : null;
  let live = null, side = null;

  // ---- save state
  const status = h("span", { class: "adm-pill" });
  const msg = h("span", { class: "adm-save__msg", role: "status" });
  const draftBtn = h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", title: "Save draft (Ctrl+S)" }, svg("draft"), "Save draft", h("kbd", {}, "Ctrl S"));
  const pubBtn = h("button", { class: "adm-btn adm-btn--go adm-btn--sm", type: "button" }, svg("upload"), "Publish");
  const discardBtn = h("button", { class: "qrow__b is-bad", type: "button", hidden: !data.draft }, svg("trash"), "Throw away the draft");
  const units = [], seen = new Set();
  const addUnit = (key, path) => { const id = key + JSON.stringify(path || []); if (!seen.has(id) && data.blocks[key]) { seen.add(id); units.push({ key, path: path || null }); } };
  sc.tabs.forEach((t) => t.fields.forEach((f) => { if (f.b) addUnit(f.b, f.path); }));
  switches.forEach((x) => addUnit(x.b));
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
    status.className = "adm-pill " + (d.n ? "adm-pill--edited" : data.draft ? "adm-pill--edited" : prod?.offline ? "adm-pill--read" : "adm-pill--ok");
    status.replaceChildren(h("span", { class: "adm-dot adm-dot--" + (d.n || data.draft ? "ok" : prod?.offline ? "off" : "good") }), d.n ? "Not saved" : data.draft ? "Draft waiting" : prod?.offline ? "Offline" : "Online");
    live?.update(); side?.paint();
  }
  async function save(mode) {
    const d = diff();
    if (mode === "draft" && !d.n) return;
    draftBtn.disabled = pubBtn.disabled = true;
    try {
      const r = await api("/bundle", { method: "PUT", body: { page: sc.id, name: sc.name, mode, texts: d.texts, blocks: d.blocks, parts: d.parts, seo: d.seo } });
      S.dirty = false;
      if (prod) await loadMods(true);
      toast(mode === "draft" ? "Draft saved. It is not on the website yet." : r.changed ? "Published. The website is updated." : "Nothing new to publish.");
      route();
    } catch (e) { fail(e); changed(); }
  }
  draftBtn.onclick = () => save("draft");
  pubBtn.onclick = () => save("publish");
  S.save = () => save("draft");
  discardBtn.onclick = async () => { if (!confirm("Throw away the saved draft of this page? What is live stays as it is.")) return; try { await api("/bundle/discard", { method: "POST", body: { page: sc.id, name: sc.name } }); S.dirty = false; toast("Draft thrown away"); route(); } catch (e) { fail(e); } };

  // ---- one field
  const swEl = (x, label) => sw(B[x.b][x.k] !== false && !(x.off && B[x.b][x.k] !== true), (v) => { B[x.b][x.k] = v; document.querySelectorAll(`[data-fk="${CSS.escape(x.at || x.k)}"]`).forEach((n) => n.classList.toggle("is-off", !v)); changed(); }, label);
  const isOn = (x) => (x.off ? B[x.b][x.k] === true : B[x.b][x.k] !== false);
  function fieldSwitch(key) {
    const x = switches.find((s) => s.at === key); if (!x) return null;
    return h("span", { class: "fsw" }, h("small", {}, x.label || "Show"), swEl(x, "Show " + (labels["t:" + key] || labels["c:" + key] || key)));
  }
  // a switch inside a set of fields: { sw: { b, k } } on the field
  S.swFor = (spec, label) => { const x = switches.find((s) => s.b === spec.b && s.k === spec.k); return x ? h("span", { class: "fsw" }, h("small", {}, "Show"), swEl(x, "Show " + label)) : null; };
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
    const el = fieldWrap(f.label, id, inp, { help, pill: d.drafted ? h("span", { class: "adm-pill adm-pill--read" }, "Draft") : null, acts: [orig, h("button", { class: "adm-link", type: "button", onclick: () => historyDialog("t:" + f.t, f.label) }, "History")], sw: fieldSwitch(f.t) });
    el.dataset.fk = f.t;
    const x = switches.find((s) => s.at === f.t); if (x && !isOn(x)) el.classList.add("is-off");
    return el;
  }
  function blockField(f, rerender) {
    const d = data.blocks[f.b]; if (!d) return null;
    const target = pickPath(B[f.b], f.path);
    if (target === undefined) return null;
    const original = pickPath(d.default, f.path);
    const reset = f.noReset ? null : h("button", { class: "adm-link", type: "button", hidden: JSON.stringify(target) === JSON.stringify(original), onclick: () => {
      if (!confirm(`Put "${f.label}" back to how it was built? Publish to make it live.`)) return;
      const o = clone(original);
      if (Array.isArray(target)) target.splice(0, target.length, ...o); else { for (const k of Object.keys(target)) delete target[k]; Object.assign(target, o); }
      changed(); rerender();
    } }, "Use original");
    const onCh = () => { if (reset) reset.hidden = JSON.stringify(target) === JSON.stringify(original); changed(); };
    const ed = shapeEditor(f.shape, target, onCh);
    const hist = h("button", { class: "adm-link", type: "button", onclick: () => historyDialog("c:" + f.b, f.label) }, "History");
    const sw_ = fieldSwitch(f.b);
    let el;
    if (f.shape.fields || f.shape.column !== undefined || f.shape.panels) el = h("div", { class: "adm-stack adm-field" }, ed, h("p", { class: "qmini" }, d.drafted ? h("span", { class: "adm-pill adm-pill--read" }, "Draft") : null, reset, hist));
    else el = fieldWrap(f.label, null, ed, { help: f.help, half: false, pill: d.drafted ? h("span", { class: "adm-pill adm-pill--read" }, "Draft") : null, acts: [reset, hist], sw: sw_ });
    el.dataset.fk = f.b;
    const x = switches.find((s) => s.at === f.b); if (x && !isOn(x)) el.classList.add("is-off");
    return el;
  }

  // ---- tabs (hidden when there is only one); the footer makes one tab per link column
  let tabs = sc.make ? sc.make(B) : sc.tabs;
  let cur = tabs.find((t) => t.id === tabId) || tabs[0];
  const panel = h("div", { class: "adm-tabpanel", role: "tabpanel", id: "adm-tp", tabindex: "-1" });
  const tablist = h("div", { class: "adm-tabs", role: "tablist", "aria-label": "Sections of " + sc.name });
  const sel = h("select", { class: "adm-sel adm-tabsel", "aria-label": "Section" });
  let tabBtns = [];
  function paintTabs() {
    tabBtns = tabs.map((t) => h("button", { type: "button", role: "tab", class: "adm-tab", id: "tab-" + t.id, "aria-controls": "adm-tp", onclick: () => show(t) }, t.name));
    tablist.replaceChildren(...tabBtns, sc.id === "footer" ? h("button", { type: "button", class: "adm-tab adm-tab--add", onclick: () => { B["footer.columns"].push(["New column", []]); remake("col-" + (B["footer.columns"].length - 1)); changed(); panel.querySelector("input")?.select(); } }, svg("plus"), "Column") : "");
    sel.replaceChildren(...tabs.map((t, i) => h("option", { value: t.id }, `${i + 1}. ${t.name}`)));
  }
  function remake(goto) { tabs = sc.make(B); paintTabs(); show(tabs.find((t) => t.id === goto) || tabs[0]); }
  S.tabHook = sc.make ? {
    rename: (i, name) => { const b = tabBtns.find((x) => x.id === "tab-col-" + i); if (b) b.textContent = name || `Column ${i + 1}`; },
    remove: (i) => { B["footer.columns"].splice(i, 1); remake("about"); changed(); }
  } : null;
  tablist.addEventListener("keydown", (e) => { const i = tabs.indexOf(cur); const j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -1; if (j >= 0 && j < tabs.length) { show(tabs[j]); tabBtns[j].focus(); } });
  sel.onchange = () => show(tabs.find((t) => t.id === sel.value));
  const tabSw = h("div", { class: "tabsw" });
  function draw() {
    panel.setAttribute("aria-labelledby", "tab-" + cur.id);
    tabSw.replaceChildren(
      prod ? h("span", { class: "fsw fsw--live" }, h("small", {}, "Show on the website"), sw(!prod.offline, (v) => { if (v) delete prod.offline; else prod.offline = true; changed(); }, "Show this product on the website")) : "",
      ...switches.filter((x) => x.tab === cur.id).map((x) => h("span", { class: "fsw" }, h("small", {}, x.label), sw(isOn(x), (v) => { B[x.b][x.k] = v; panel.classList.toggle("is-off", !v); changed(); }, x.label))));
    panel.classList.toggle("is-off", switches.some((x) => x.tab === cur.id && !isOn(x)));
    panel.replaceChildren(h("div", { class: "adm-stack" }, cur.about ? h("p", { class: "adm-tababout" }, cur.about) : null, pairUp(h("div", {}, cur.fields.map((f) => (f.t ? textField(f) : blockField(f, draw)))))));
  }
  function show(t) {
    cur = t; sel.value = t.id;
    tabBtns.forEach((b, i) => { const on = tabs[i] === t; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    history.replaceState(null, "", editHref(sc, t.id)); lastHash = location.hash;
    draw();
  }
  paintTabs();

  const isMenu = MENUS.includes(sc);
  const back = prod || sc.id === "modshared" ? "#/products" : isMenu ? "#/menus" : SETTINGS.includes(sc) ? "#/settings" : "#/pages";
  const title = h("div", { class: "tb-ttl" }, h("h1", { class: "tb-h1" }, sc.name), status);
  const sub = h("span", { class: "tb-addr" }, sc.path && sc.seo ? h("a", { href: sc.path, target: "_blank", rel: "noopener" }, "sublimehr.com" + sc.path, svg("ext")) : sc.what);
  const acts = [sc.path && !isMenu ? h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => previewDialog(sc) }, svg("eye"), "Preview") : null, draftBtn, pubBtn];
  const quiet = h("div", { class: "qrow" }, msg,
    h("span", { class: "qrow__acts" },
      h("button", { class: "qrow__b", type: "button", onclick: () => bundleHistory(sc, keys, labels) }, svg("clock"), "History"),
      h("button", { class: "qrow__b is-bad", type: "button", onclick: async () => {
        if (!confirm(`Put every field of "${sc.name}" back to how it was built, and publish? Each current version stays in History.`)) return;
        try { const r = await api("/bundle/reset", { method: "POST", body: { page: sc.id, name: sc.name, texts: keys.texts, blocks: units.filter((u) => !u.path).map((u) => u.key), parts: units.filter((u) => u.path), seo: sc.seo || "" } }); S.dirty = false; toast(r.changed ? "Back to the original. The website is updated." : "Already the original."); route(); } catch (e) { fail(e); }
      } }, svg("undo"), "Back to the original"),
      discardBtn));
  const many = tabs.length > 1 || sc.make;
  const main = h("section", { class: "adm-card adm-ed__main", "aria-label": "Content" },
    many || prod || switches.some((x) => x.tab) ? h("div", { class: "tabrow" }, many ? tablist : h("span"), tabSw) : null,
    many ? sel : null, panel, quiet);
  if (isMenu) live = hfPreview(sc, () => ({ texts: T, blocks: B }), (tabid) => { const t = tabs.find((x) => x.id === tabid); if (t && t !== cur) show(t); panel.focus({ preventScroll: true }); });
  if (prod) side = productSide(sc, prod, changed);
  const right = seo ? (side ? h("div", { class: "pe-col" }, side.el, seoPanel(sc, seo, data.seo, changed)) : seoPanel(sc, seo, data.seo, changed)) : live ? live.el : null;
  shell(title, { sub, back }, acts,
    h("div", { class: "adm-ed" + (seo ? "" : live ? " adm-ed--live" : " adm-ed--solo") }, main, right));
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
  if (shape.menu) return menuTreeEd(v, onCh);
  if (shape.panels) return panelsEd(v, onCh);
  if (shape.links) return linkListEd(v, onCh);
  if (shape.column !== undefined) return columnEd(v, shape.column, onCh);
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
  return pairUp(h("div", { class: "adm-stack" }, fields.map((f) => fieldEd(obj, f.k, f, onCh))));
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
  const s0 = v == null ? "" : String(v);
  if (type === "color" || (isColor(s0) && type === "text")) return null; // set by itself, never by hand
  if (type === "number") { const n = h("input", { class: "adm-in", type: "number", id, step: "any" }); n.value = v ?? 0; n.oninput = () => set(n.value === "" ? 0 : +n.value); return fieldWrap(label, id, n, { help }); }
  if (type === "select") {
    const norm = (o) => (Array.isArray(o) ? [String(o[0]), o[1]] : [String(o), String(o)]);
    const opts = (def.options || []).map(norm);
    if (v != null && v !== "" && !opts.some(([o]) => o === String(v))) opts.push([String(v), String(v)]);
    const s = h("select", { class: "adm-sel", id }, opts.map(([o, l]) => h("option", { value: o, selected: String(v) === o }, l)));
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
  const s = s0;
  if (type === "icon") {
    const prevI = h("i", { html: S.icons?.[s] || "" });
    const inp = h("input", { class: "adm-in", id }); inp.value = s;
    inp.oninput = () => { prevI.innerHTML = S.icons?.[inp.value] || ""; set(inp.value); };
    return fieldWrap(label, id, h("div", { class: "adm-iconpick" }, prevI, inp, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => iconDialog(inp.value, (n) => { inp.value = n; inp.dispatchEvent(new Event("input")); }) }, "Change icon")), { help });
  }
  if (type === "image") return fieldWrap(label, null, imgEd(s, set), { help, half: false });
  if (type === "link" || /^opens|^goes to/i.test(label || "")) return fieldWrap(label, null, linkEd(s, set, label), { help });
  const long = type === "long" || s.length > 70 || /\n/.test(s);
  const el = h(long ? "textarea" : "input", { class: long ? "adm-ta" : "adm-in", id, rows: long ? Math.min(8, Math.ceil(s.length / 64) + 1) : null, readonly: def.readonly });
  el.value = s;
  el.oninput = () => set(v === null && el.value === "" ? null : el.value);
  return fieldWrap(label, id, el, { help, sw: def.sw && S.swFor ? S.swFor(def.sw, label) : null });
}
function listTools(arr, i, redraw, onCh, { dup = true, fixed = false, name = "item" } = {}) {
  if (fixed) return null;
  return h("span", { class: "adm-tools" },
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
      box.append(h("details", { class: "adm-item", open: arr.length <= 3 ? true : null }, h("summary", {}, fixed ? null : grip(name), h("span", { class: "adm-item__n" }, i + 1), h("span", { class: "adm-item__t" }, name), listTools(arr, i, draw, onCh, { fixed, name })), h("div", { class: "adm-item__body" }, body)));
    });
    if (!fixed) { sortable(box, arr, draw, onCh); box.append(h("div", {}, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => { arr.push(cols.map(blankFor)); draw(); onCh(); const all = box.querySelectorAll(":scope > .adm-item"); const el = all[all.length - 1]; if (el) { el.open = true; el.querySelector("input,textarea,select")?.focus(); } } }, svg("plus"), add || "Add a row"))); }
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
      box.append(h("details", { class: "adm-item", open: arr.length <= 2 ? true : null }, h("summary", {}, grip(name), h("span", { class: "adm-item__n" }, i + 1), h("span", { class: "adm-item__t" }, name), listTools(arr, i, draw, onCh, { name })), h("div", { class: "adm-item__body" }, fieldsEd(item, fields, onCh))));
    });
    sortable(box, arr, draw, onCh);
    box.append(h("div", {}, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => {
      const sample = arr[arr.length - 1], n = sample ? blankLike(sample) : {};
      for (const f of fields) if (!(f.k in n)) n[f.k] = blankFor(f);
      autoColours(n, fields, String(arr.length) + Date.now());
      arr.push(n); draw(); onCh();
      const all = box.querySelectorAll(":scope > .adm-item"); const el = all[all.length - 1]; if (el) { el.open = true; el.querySelector("input,textarea,select")?.focus(); }
    } }, svg("plus"), add || "Add another")));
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
      h("div", { class: "adm-field__top" }, h("label", { for: id }, label), tip(help), top, pick ? h("span", { class: "adm-field__acts" }, h("button", { class: "adm-link", type: "button", onclick: () => mediaDialog((u) => { el.value = u; el.dispatchEvent(new Event("input")); }) }, "Pick a picture")) : null),
      el, meter ? h("div", { class: "adm-meter" }, meter.bar) : null);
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
  const q = h("input", { class: "adm-in", type: "search", placeholder: "Find a page", "aria-label": "Find a page" });
  let filter = "all", open = null;
  const chips = h("div", { class: "adm-seg", role: "group", "aria-label": "Show" }, [["all", "All"], ["good", "Ready"], ["ok", "Could be better"], ["bad", "Needs attention"]].map(([k, l]) => h("button", { type: "button", "aria-pressed": String(k === filter), onclick: (e) => { filter = k; chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); draw(); } }, l)));
  const box = h("div");
  const meter = (el, max, low) => { const m = h("span", { class: "sm-meter" }); const paint = () => { const n = el.value.length || el.placeholder.length; m.textContent = `${n} / ${max}`; m.className = "sm-meter " + (n > max ? "is-bad" : n < low ? "is-ok" : "is-good"); }; el.addEventListener("input", paint); paint(); return m; };
  function quick(p) {
    const t = h("input", { class: "adm-in", placeholder: p.defaults.title, "aria-label": "Title in Google" }); t.value = p.title || "";
    const d = h("textarea", { class: "adm-ta", rows: 3, placeholder: p.defaults.description, "aria-label": "Description in Google" }); d.value = p.description || "";
    const save = h("button", { type: "button", class: "adm-btn adm-btn--go adm-btn--sm" }, "Save and publish");
    save.onclick = async () => {
      save.disabled = true;
      try { await api("/seo", { method: "PATCH", body: { path: p.path, title: t.value, description: d.value } }); toast("Saved. Google sees it the next time it visits."); const r = await api("/seo"); pages.splice(0, pages.length, ...r.pages); open = null; draw(); }
      catch (e) { fail(e); save.disabled = false; }
    };
    return h("div", { class: "sm-quick" },
      h("div", { class: "adm-field" }, h("div", { class: "adm-field__top" }, h("span", { class: "adm-label" }, "Title in Google"), meter(t, 60, 30)), t),
      h("div", { class: "adm-field" }, h("div", { class: "adm-field__top" }, h("span", { class: "adm-label" }, "Description in Google"), meter(d, 160, 70)), d),
      h("p", { class: "adm-help" }, "Leave a box empty to use the page's own words (shown faded)."),
      h("div", { class: "sm-quick__acts" }, h("button", { type: "button", class: "adm-btn adm-btn--ghost adm-btn--sm", onclick: () => { open = null; draw(); } }, "Cancel"), save));
  }
  function draw() {
    const w = q.value.trim().toLowerCase();
    const rows = pages.filter((p) => (filter === "all" || p.check.level === filter) && (!w || (p.path + " " + p.live.title).toLowerCase().includes(w)));
    box.replaceChildren(rows.length ? paged(rows, (slice) => h("div", { class: "pl" }, slice.map((p) => { const sc = screenForPath(p.path); return h("div", { class: "pl-row pl-row--seo" + (open === p.path ? " is-open" : "") },
      h("div", { class: "adm-serp adm-serp--s" }, h("small", {}, "sublimehr.com" + (p.path === "/" ? "" : p.path)), h("b", {}, p.live.title), h("span", {}, p.live.description)),
      h("div", { class: "pl-row__state" }, h("span", { class: "adm-pill adm-pill--" + p.check.level }, h("span", { class: "adm-dot adm-dot--" + p.check.level }), lvl[p.check.level]), p.noindex ? h("span", { class: "adm-pill adm-pill--bad" }, "Hidden from Google") : null, p.check.tips.length ? h("ul", { class: "adm-tips" }, p.check.tips.map((x) => h("li", {}, x))) : null),
      h("div", { class: "sm-acts" },
        h("button", { type: "button", class: "adm-btn adm-btn--ghost adm-btn--sm", "aria-expanded": String(open === p.path), onclick: () => { open = open === p.path ? null : p.path; draw(); box.querySelector(".sm-quick input")?.focus(); } }, svg("edit"), "Quick edit"),
        sc ? h("a", { class: "adm-btn adm-btn--go adm-btn--sm", href: editHref(sc, "seo") }, "All settings") : null),
      open === p.path ? quick(p) : null); })))
      : emptyState("google", "No page matches", "Try another word or another filter."));
  }
  q.addEventListener("input", draw);
  draw();
  const good = count("good");
  shell("Pages & titles", "How every page shows in Google, and what to improve", null,
    whatIs("google", "Each page has a title and a short description that Google shows in search results. Green pages are ready; the others list exactly what to fix. Quick edit changes the two right here; All settings opens the page's full Google panel.", { link: ["See how Google shows sublimehr.com", "https://www.google.com/search?q=site:sublimehr.com"], pill: `${good} of ${pages.length} ready`, tone: good === pages.length ? "good" : "ok" }),
    h("div", { class: "adm-grid adm-grid--3" },
      h("div", { class: "adm-card adm-stat adm-stat--mint" }, h("b", {}, good), h("span", {}, "Ready")),
      h("div", { class: "adm-card adm-stat adm-stat--sun" }, h("b", {}, count("ok")), h("span", {}, "Could be better")),
      h("div", { class: "adm-card adm-stat" }, h("b", {}, count("bad")), h("span", {}, "Need attention"))),
    h("section", { class: "adm-card" }, h("div", { class: "tbar" }, h("div", { class: "adm-search tbar__q" }, svg("google"), q), chips), box));
}

/* ---------------- Google codes and redirects (admin) ---------------- */
async function viewRedirects(qs) {
  await settingsPage(({ redirects, bar }) => {
    const box = h("div", { class: "rd" });
    function draw() {
      box.replaceChildren(
        ...(redirects.length ? redirects.map((x, i) => {
          const a = h("input", { class: "adm-in", placeholder: "/old-address/", "aria-label": `Redirection ${i + 1}: old address` }); a.value = x.from; a.oninput = () => { x.from = a.value; bar.dirty(); };
          return h("div", { class: "rd__row" }, a, h("span", { class: "rd__arrow", "aria-hidden": "true" }, svg("arrow")), linkEd(x.to, (v) => { x.to = v; bar.dirty(); }, `Redirection ${i + 1}: goes to`),
            h("button", { type: "button", class: "rd__x", "aria-label": `Remove redirection ${i + 1}`, onclick: () => { redirects.splice(i, 1); bar.dirty(); draw(); } }, svg("x")));
        }) : [emptyState("link", "No redirections yet", "When a page moves or is renamed, send its old address here so old links and Google still land on the right page.")]),
        h("button", { type: "button", class: "rd__add", onclick: () => { redirects.push({ from: "", to: "" }); bar.dirty(); draw(); box.querySelectorAll(".rd__row input")[redirects.length - 1]?.focus(); } }, svg("plus"), "Add a redirection"));
    }
    if (qs?.get("add")) redirects.push({ from: "", to: "" });
    draw();
    shell("Link redirection", "Old addresses that now go somewhere else", null,
      whatIs("link", "Send an old or renamed address to its new page. Visitors and Google are moved across at once (a permanent 301 redirect), so old links keep working.", { pill: (() => { const n = redirects.filter((x) => x.from && x.to).length; return n ? `${n} redirection${n > 1 ? "s" : ""}` : "None yet"; })(), tone: "good" }),
      stCard("Redirections", "Old address → Goes to", h("div", { class: "rd__head" }, h("span", {}, "Old address"), h("span"), h("span", {}, "Goes to")), box),
      bar.el);
    if (qs?.get("add")) { bar.dirty(); box.querySelector(".rd__row input")?.focus(); }
  });
}


/* ---------------- login ---------------- */
/* ---------------- login ---------------- */
function renderLogin(msg = "", keepUser = "") {
  document.title = "Clock in | SublimeHR admin";
  const m = mascot();
  const err = h("p", { class: "adm-err", role: "alert", hidden: !msg }, msg);
  const user = h("input", { class: "adm-in", id: "lg-u", autocomplete: "username", required: true, placeholder: "Your username", spellcheck: "false" });
  user.value = keepUser;
  const pw = h("input", { class: "adm-in", id: "lg-p", type: "password", autocomplete: "current-password", required: true, placeholder: "Your password" });
  const btn = h("button", { class: "adm-btn adm-btn--go adm-btn--lg adm-btn--wide", type: "submit" }, svg("clock"), "Clock in");
  let shell_;
  const lookAtText = () => { const r = user.getBoundingClientRect(); m.look(r.left + Math.min(r.width - 20, 16 + user.value.length * 8), r.top + r.height / 2); m.state(user.value.trim().length >= 3 ? "happy" : "watch"); shell_?.name(user.value.trim()); };
  user.addEventListener("input", lookAtText); user.addEventListener("focus", lookAtText);
  user.addEventListener("blur", () => m.state(user.value.trim().length >= 3 ? "happy" : ""));
  pw.addEventListener("focus", () => m.state(pw.type === "password" ? "cover" : "peek"));
  pw.addEventListener("blur", () => m.state(user.value.trim().length >= 3 ? "happy" : ""));
  const form = h("form", { class: "ck-form", onsubmit: async (e) => {
    e.preventDefault(); btn.disabled = true; err.hidden = true;
    try {
      const r = await api("/login", { method: "POST", body: { username: user.value.trim(), password: pw.value.trim() } });
      m.state("in"); shell_.name(r.user.name); await shell_.stamp("Clocked in " + hm());
      S.me = r.user; if (location.hash.startsWith("#/reset")) location.hash = "#/"; location.hash = location.hash || "#/"; boot();
    } catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; m.state("sad"); shell_.stamp("Not on the roster", true); pw.value = ""; pw.blur(); setTimeout(() => m.el.dataset.s === "sad" && m.state(""), 2600); }
  } },
    err,
    h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "lg-u" }, "Username"), inIc("user", user)),
    h("div", { class: "adm-field" }, h("div", { class: "adm-field__top" }, h("label", { for: "lg-p" }, "Password"), h("span", { class: "adm-field__acts" }, h("button", { type: "button", class: "adm-link", onclick: () => renderForgot(user.value.trim()) }, "Forgot password?"))), inIc("lock", pw, pwEye(pw, m))),
    btn,
    h("p", { class: "lg-private" }, svg("lock"), "Private area. Only the SublimeHR team can clock in."));
  shell_ = loginShell(form, m, { name: keepUser || null });
  (keepUser ? pw : user).focus();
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
    if (isColor(s)) return document.createComment("colour, set by itself");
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
  const zone = h("div", { class: "adm-drop" }, svg("upload"), h("b", {}, "Drop a picture here, or click to upload"), h("span", { class: "adm-small" }, "PNG, JPG, WebP, GIF, AVIF or SVG, up to 10 MB"), input, h("label", { class: "adm-btn adm-btn--go adm-btn--sm", for: input.id }, "Choose files"));
  const send = sender(done);
  input.onchange = () => send([...input.files]);
  zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("is-over"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("is-over"));
  zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("is-over"); send([...e.dataTransfer.files]); });
  return zone;
}



/* ---------------- enquiries ---------------- */
async function viewEnquiries(params) {
  const q = new URLSearchParams(params);
  if (!q.get("per")) q.set("per", getPer());
  const d = await api("/enquiries?" + q.toString());
  newCount = d.counts.new || 0;
  const set = (k, v) => { v ? q.set(k, v) : q.delete(k); q.delete("page"); location.hash = "#/enquiries?" + q.toString(); };
  const sel = (k, opts, label) => { const s = h("select", { class: "adm-sel", "aria-label": label, onchange: () => set(k, s.value) }, opts.map(([v, l]) => h("option", { value: v, selected: (q.get(k) || "") === v }, l))); return s; };
  const search = h("input", { class: "adm-in", type: "search", placeholder: "Name, email, company or reference", "aria-label": "Search enquiries", value: q.get("q") || "" });
  search.addEventListener("change", () => set("q", search.value.trim()));
  const STATUSES = [["", "Every status"], ["new", "New"], ["read", "Read"], ["in-progress", "In progress"], ["won", "Won"], ["lost", "Lost"], ["spam", "Spam"]];
  const setStatus = async (e, s) => { try { await api("/enquiries/" + e._id, { method: "PATCH", body: { status: s } }); toast("Marked as " + human(s).toLowerCase()); route(); } catch (x) { fail(x); } };
  const del = async (e) => { if (!confirm(`Delete the enquiry from ${e.name}? It goes to Deleted items, where you can put it back.`)) return; try { await api("/enquiries/" + e._id, { method: "DELETE" }); toast("Moved to Deleted items"); route(); } catch (x) { fail(x); } };
  const filtered = !!(q.get("q") || q.get("form") || q.get("status"));
  shell("Enquiries", "Every form sent on the website: Book a demo, Get a quote and Contact", h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "/admin/api/enquiries.csv?" + q.toString() }, svg("upload"), "Download for Excel"),
    h("section", { class: "adm-card" },
      h("div", { class: "tbar" }, h("div", { class: "adm-search tbar__q" }, svg("google"), search), sel("form", [["", "Every form"], ["book_demo", "Book a demo"], ["request_quote", "Get a quote"], ["contact_sales", "Contact"]], "Form"), sel("status", STATUSES, "Status")),
      d.list.length ? h("div", { class: "pl" }, d.list.map((e) => h("div", { class: "pl-row pl-row--enq", tabindex: "0", role: "button", "aria-label": "Open the enquiry from " + e.name, onclick: (ev) => { if (!ev.target.closest(".km, a")) enquiryDialog(e); }, onkeydown: (k) => { if (k.key === "Enter" && k.target === k.currentTarget) enquiryDialog(e); } },
        avatar(e.name, e.status === "new" ? "admin" : "editor", "av--m"),
        h("div", { class: "pl-row__main" }, h("b", { class: "pl-row__name" }, e.name), h("small", {}, [e.company, e.email].filter(Boolean).join(" · "))),
        h("p", { class: "pl-row__what" }, e.formName, h("small", {}, e.ref)),
        h("span", { class: "adm-pill adm-pill--" + e.status }, human(e.status)),
        h("span", { class: "pl-row__when" }, when(e.createdAt)),
        kebab([["eye", "Open", () => enquiryDialog(e)], e.email ? ["mail", "Reply by email", `mailto:${e.email}`] : null, ["check", "Mark as won", () => setStatus(e, "won")], ["clock", "Mark as in progress", () => setStatus(e, "in-progress")], ["x", "Mark as spam", () => setStatus(e, "spam")], S.me.role === "admin" ? ["trash", "Delete", () => del(e), { bad: true }] : null], "More for " + e.name))))
        : filtered ? emptyState("google", "No enquiry matches", "Try another word, or show every form and status.", h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "#/enquiries" }, "Show all"))
        : emptyState("inbox", "No enquiries yet", "Every form sent on the website lands here, and still goes to the Google Sheet and the email alerts.", h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "/contact/", target: "_blank", rel: "noopener" }, "Open the contact form", svg("ext"))),
      pagerBar(d.total, d.page, +q.get("per"), (p, n) => { q.set("page", p); if (n) q.set("per", n); location.hash = "#/enquiries?" + q; })));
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
  const input = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml", multiple: true, class: "adm-vh", id: "md-up" });
  let again;
  const send = sender(async () => { clearTimeout(again); again = setTimeout(route, 300); });
  input.onchange = () => send([...input.files]);
  const q = h("input", { class: "adm-in", type: "search", placeholder: "Find a photo by name", "aria-label": "Find a photo by name" });
  const box = h("div");
  const del = async (f) => { if (!confirm(`Delete ${f.name}? It goes to Deleted items. Pages that use it show no picture until you put it back.`)) return; try { await api("/media/" + encodeURIComponent(f.name), { method: "DELETE" }); toast("Moved to Deleted items"); route(); } catch (e) { fail(e); } };
  function draw() {
    const w = q.value.trim().toLowerCase(), list = files.filter((f) => !w || f.name.includes(w));
    box.replaceChildren(!files.length ? emptyState("photo", "No photos yet", "Upload a photo here, or from any picture field. Then pick it anywhere on the website.", h("label", { class: "adm-btn adm-btn--go adm-btn--sm", for: "md-up" }, svg("upload"), "Upload photos"))
      : !list.length ? emptyState("google", "No photo has that name", "Try another word.")
      : paged(list, (slice) => h("div", { class: "adm-media" }, slice.map((f) => h("div", { class: "adm-card adm-mf" },
        h("figure", { style: `background-image:url("${f.url}")`, role: "img", "aria-label": f.name }),
        h("div", { class: "adm-mf__row" }, h("span", { class: "adm-mf__t" }, h("b", {}, f.name), h("span", { class: "adm-small" }, `${f.size < 1024 ? f.size + " bytes" : Math.round(f.size / 1024) + " KB"} · ${when(f.at)}`)),
          kebab([["copy", "Copy address", () => navigator.clipboard.writeText(f.url).then(() => toast("Address copied: " + f.url))], ["eye", "Open", f.url, { ext: true }], ["trash", "Delete", () => del(f), { bad: true }]], "More for " + f.name)))))));
  }
  q.addEventListener("input", draw);
  draw();
  const page = h("section", { class: "adm-card md-drop" }, h("div", { class: "tbar" }, h("div", { class: "adm-search tbar__q" }, svg("google"), q), input, h("label", { class: "adm-btn adm-btn--go adm-btn--sm", for: "md-up" }, svg("upload"), "Upload photos")), box, h("p", { class: "md-drop__hint" }, "Drop photos anywhere on this card to upload them. PNG, JPG, WebP, GIF, AVIF or SVG, up to 10 MB."));
  page.addEventListener("dragover", (e) => { e.preventDefault(); page.classList.add("is-over"); });
  page.addEventListener("dragleave", (e) => { if (!page.contains(e.relatedTarget)) page.classList.remove("is-over"); });
  page.addEventListener("drop", (e) => { e.preventDefault(); page.classList.remove("is-over"); send([...e.dataTransfer.files]); });
  shell("Photos", { sub: "Every picture uploaded to the website", back: "#/settings" }, null, page);
}

/* ---------------- users, account, activity ---------------- */
async function viewUsers(qs) {
  const [{ users }, notes] = await Promise.all([api("/users"), api("/notices")]);
  const asked = new Set(notes.resets.map((x) => x._id));
  const online = (u) => u.lastSeen && Date.now() - new Date(u.lastSeen) < 5 * 60000;
  const active = users.filter((u) => !u.disabled).length;
  const patch = async (u, body, ok) => { try { await api("/users/" + u.username, { method: "PATCH", body }); toast(ok); route(); } catch (e) { fail(e); } };
  const card = (u) => {
    const me = u.username === S.me.username;
    const role = h("select", { class: "adm-sel ut-role", "aria-label": "Role of " + u.name, disabled: me }, ["admin", "editor"].map((r) => h("option", { value: r, selected: u.role === r }, roleName(r))));
    role.onchange = () => { if (!confirm(`Make ${u.name} ${role.value === "admin" ? "an admin" : "an editor"}?`)) { role.value = u.role; return; } patch(u, { role: role.value }, `${u.name} is now ${role.value === "admin" ? "an admin" : "an editor"}.`); };
    return h("article", { class: "adm-card ut-card" + (u.disabled ? " is-paused" : "") },
      me ? null : h("div", { class: "ut-card__km" }, kebab([["key", "Set a new password", () => passwordDialog(u)], u.disabled ? ["play", "Let back in", () => patch(u, { disabled: false }, `${u.name} can sign in again.`)] : ["pause", "Pause", () => patch(u, { disabled: true }, `${u.name} is paused and signed out.`)], ["trash", "Remove", async () => { if (!confirm(`Remove ${u.name}? They can no longer sign in. You can put them back from Deleted items.`)) return; try { await api("/users/" + u.username, { method: "DELETE" }); toast("Moved to Deleted items"); route(); } catch (e) { fail(e); } }, { bad: true }]], "More for " + u.name)),
      h("div", { class: "ut-card__top" }, h("span", { class: "ut-av" }, avatar(u.name, u.role, "av--l"), h("i", { class: "ut-on" + (online(u) ? " is-on" : ""), title: online(u) ? "Online now" : "Not online" })),
        h("div", { class: "ut-card__who" }, h("b", {}, u.name, me ? h("span", { class: "ut-you" }, "you") : null), h("small", {}, u.email || u.username))),
      h("div", { class: "ut-card__role" }, role, h("small", {}, ROLES[u.role].text)),
      h("div", { class: "ut-card__foot" },
        u.disabled ? h("span", { class: "adm-pill adm-pill--bad" }, h("span", { class: "adm-dot adm-dot--bad" }), "Paused") : h("span", { class: "adm-pill adm-pill--ok" }, h("span", { class: "adm-dot adm-dot--good" }), "Can sign in"),
        asked.has(u.username) ? h("button", { type: "button", class: "adm-pill adm-pill--edited ut-ask", onclick: () => passwordDialog(u) }, svg("key"), "Asked for a new password") : null,
        h("small", {}, u.lastLogin ? "Last signed in " + when(u.lastLogin) : "Never signed in")));
  };
  shell("Users", "Who can sign in, and what each person can change", null,
    h("section", { class: "adm-card ut-team" },
      h("div", { class: "ut-stack" }, users.slice(0, 5).map((u) => avatar(u.name, u.role))),
      h("div", { class: "ut-team__t" }, h("b", {}, "Your team"), h("small", {}, `${users.length} ${users.length === 1 ? "person" : "people"} · ${active} can sign in${users.length - active ? ` · ${users.length - active} paused` : ""}`)),
      h("button", { type: "button", class: "adm-btn adm-btn--go adm-btn--sm", onclick: addPersonDialog }, svg("plus"), "Add someone")),
    h("div", { class: "ut-grid" }, users.map(card), h("button", { type: "button", class: "ut-add", onclick: addPersonDialog }, h("span", {}, svg("plus")), h("b", {}, "Add someone"), h("small", {}, "An admin or an editor"))),
    h("section", { class: "ut-roles" }, h("h2", { class: "adm-h3" }, "What each role can do"),
      h("div", { class: "adm-grid adm-grid--2" }, Object.entries(ROLES).map(([k, r]) => h("div", { class: "adm-card ut-rc ut-rc--" + k }, h("div", { class: "ut-rc__h" }, h("span", { class: "ut-rc__ic" }, svg(r.icon)), h("b", {}, roleName(k)), h("small", {}, r.text)), h("ul", { class: "ut-rc__l" }, r.can.map((c) => h("li", {}, svg("check"), c))))))));
  if (qs?.get("add")) addPersonDialog();
}
function viewAccount() {
  const cur = h("input", { class: "adm-in", id: "a-c", type: "password", autocomplete: "current-password" }), nw = h("input", { class: "adm-in", id: "a-n", type: "password", autocomplete: "new-password" });
  shell("My account", { sub: `${S.me.name} · ${roleName(S.me.role)}`, back: "#/settings" }, null,
    stCard("Change my password", "Other devices are signed out after the change.",
      stRow("Current password", "The one you signed in with.", cur),
      stRow("New password", "10 characters or more. A short sentence is easy to remember and hard to guess.", nw),
      h("div", {}, h("button", { class: "adm-btn adm-btn--go adm-btn--sm", type: "button", onclick: async () => { try { await api("/me/password", { method: "PUT", body: { current: cur.value, password: nw.value } }); toast("Password changed. Other devices are signed out."); cur.value = nw.value = ""; } catch (e) { fail(e); } } }, "Change password"))));
}
async function viewActivity() {
  const { list } = await api("/activity");
  const people = [...new Set(list.map((a) => a.by))];
  const q = h("input", { class: "adm-in", type: "search", placeholder: "Search the log", "aria-label": "Search the log" });
  let kind = "all";
  const chips = h("div", { class: "adm-seg", role: "group", "aria-label": "Kind" }, [["all", "All"], ["pub", "Published"], ["draft", "Drafts"], ["add", "Added"], ["del", "Deleted"], ["sign", "Sign-ins"]].map(([k, l]) => h("button", { type: "button", "aria-pressed": String(k === kind), onclick: (e) => { kind = k; chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); draw(); } }, l)));
  const who = h("select", { class: "adm-sel al-who", "aria-label": "Person" }, h("option", { value: "" }, "Everyone"), people.map((p) => h("option", { value: p }, p)));
  who.onchange = () => draw();
  const box = h("div");
  const targetHref = (a) => { const s = screens().find((x) => x.name === a.target); if (s) return editHref(s); if (/enquir/.test(a.action)) return "#/enquiries"; if (/photo/.test(a.action)) return "#/media"; if (/user|password link/.test(a.action)) return "#/users"; if (/settings/.test(a.action)) return "#/seo-verify"; if (/delet|put back/.test(a.action)) return "#/trash"; return null; };
  function draw() {
    const w = q.value.trim().toLowerCase();
    const rows = list.filter((a) => (kind === "all" || KIND(a) === kind) && (!who.value || a.by === who.value) && (!w || `${a.by} ${a.action} ${a.target} ${a.detail}`.toLowerCase().includes(w)));
    // fold repeats: the same action on the same thing by the same person, one after another
    const folded = [];
    for (const a of rows) { const p = folded[folded.length - 1]; if (p && p.by === a.by && p.action === a.action && p.target === a.target && dayLabel(p.at) === dayLabel(a.at)) { p.n++; p.first = a.at; } else folded.push({ ...a, n: 1, first: a.at }); }
    box.replaceChildren(folded.length ? paged(folded, (slice) => {
      const days = [];
      for (const a of slice) { const d = dayLabel(a.at); if (!days.length || days[days.length - 1].d !== d) days.push({ d, items: [] }); days[days.length - 1].items.push(a); }
      return h("div", { class: "al" }, days.map(({ d, items }) => h("section", { class: "al-day" }, h("h2", { class: "al-day__h" }, d, h("small", {}, ` · ${items.reduce((s, a) => s + a.n, 0)} change${items.reduce((s, a) => s + a.n, 0) === 1 ? "" : "s"}`)),
        items.map((a) => { const k = KIND(a), href = targetHref(a); return h(href ? "a" : "div", { class: "al-row", href },
          h("span", { class: "al-ic al-ic--" + k }, svg(KIND_IC[k])),
          h("span", { class: "al-row__t" }, h("b", {}, human(a.action)), a.n > 1 ? h("span", { class: "al-x" }, "×" + a.n) : null, a.target ? h("span", { class: "al-chip" }, a.target) : null, a.detail ? h("small", {}, a.detail) : null),
          h("span", { class: "al-who" }, avatar(a.by, a.by === S.me.username ? S.me.role : "editor", "av--s"), a.by),
          h("span", { class: "al-time" }, a.n > 1 && hhmm(a.first) !== hhmm(a.at) ? `${hhmm(a.first)} – ${hhmm(a.at)}` : hhmm(a.at)),
          href ? h("span", { class: "al-open" }, "Open", svg("arrow")) : h("span", { class: "al-open" })); }))));
    }) : emptyState("clock", list.length ? "Nothing matches" : "Nothing yet", list.length ? "Try another word, kind or person." : "Every change, publish and sign-in shows up here with who did it."));
  }
  q.addEventListener("input", draw);
  draw();
  shell("Activity log", "Who changed what, and when", null,
    h("section", { class: "adm-card" }, h("div", { class: "tbar" }, h("div", { class: "adm-search tbar__q" }, svg("google"), q), h("div", { class: "tbar__r" }, chips, who)), box));
}


function pairUp(box) {
  const kids = [...box.children];
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i];
    if (!k.classList.contains("adm-field--half")) continue;
    const n = kids[i + 1];
    if (n && n.classList.contains("adm-field--half")) { k.classList.add("is-pair"); n.classList.add("is-pair"); i++; }
    else k.classList.remove("is-pair");
  }
  box.classList.add("fg");
  return box;
}

function pageRows(list, drafts) {
  return h("div", { class: "pl" }, list.map((s) => {
    const draft = drafts.has(s.id);
    return h("div", { class: "pl-row" },
      h("span", { class: "pl-row__ic" }, svg(/^module-|modshared/.test(s.id) ? "grid" : "pages")),
      h("div", { class: "pl-row__main" }, h("a", { class: "pl-row__name", href: editHref(s) }, s.name), h("small", {}, s.path ? "sublimehr.com" + s.path : s.what)),
      h("p", { class: "pl-row__what" }, s.what),
      draft ? h("span", { class: "adm-pill adm-pill--edited" }, h("span", { class: "adm-dot adm-dot--ok" }), "Draft waiting") : h("span", { class: "adm-pill adm-pill--ok" }, h("span", { class: "adm-dot adm-dot--good" }), "Live"),
      h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: editHref(s) }, svg("edit"), "Edit"),
      kebab([["edit", "Edit", editHref(s)], s.path ? ["eye", "Preview", () => previewDialog(s)] : null, s.path ? ["globe", "View on the website", s.path, { ext: true }] : null, s.seo ? ["google", "Google & sharing", editHref(s, "seo")] : null], "More for " + s.name));
  }));
}

function pageListView(list, drafts, { placeholder, textSearch }) {
  const q = h("input", { class: "adm-in", type: "search", placeholder, "aria-label": placeholder });
  let filter = "all";
  const chips = h("div", { class: "adm-seg", role: "group", "aria-label": "Show" }, [["all", "All"], ["live", "Live"], ["draft", "Draft waiting"]].map(([k, l]) => h("button", { type: "button", "aria-pressed": String(k === filter), onclick: (e) => { filter = k; chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); draw(); } }, l)));
  const box = h("div"), hits = h("div", { hidden: true });
  function draw() {
    const w = q.value.trim().toLowerCase();
    const rows = list.filter((s) => (filter === "all" || (filter === "draft") === drafts.has(s.id)) && (!w || (s.name + " " + (s.path || "") + " " + s.what).toLowerCase().includes(w)));
    box.replaceChildren(rows.length ? paged(rows, (slice) => pageRows(slice, drafts)) : emptyState("pages", "No page matches", w ? "Try another word, or look in the text matches below." : "No page has a draft waiting. Save draft on any page keeps changes without publishing them."));
  }
  let timer;
  q.addEventListener("input", () => { draw(); if (!textSearch) return; clearTimeout(timer); timer = setTimeout(async () => {
    const w = q.value.trim(); hits.hidden = w.length < 2; if (hits.hidden) return hits.replaceChildren();
    const r = await api("/search?q=" + encodeURIComponent(w));
    const rows = r.hits.map((x) => ({ x, p: placeOf(x.key, x.type) }));
    hits.replaceChildren(h("section", { class: "adm-card" }, h("h2", { class: "adm-h3" }, rows.length ? "The words on the website" : "These words are not on the website"),
      rows.length ? h("ul", { class: "adm-list" }, rows.map(({ x, p }) => h("li", {}, h("a", { class: "adm-list__main", href: p ? editHref(p.s, p.t.id) : "#/block/" + encodeURIComponent(x.key) }, h("b", {}, p ? `${p.s.name} › ${p.t.name}` : x.label), h("small", {}, strip(x.snippet) || x.label))))) : null));
  }, 250); });
  draw();
  return [h("section", { class: "adm-card" }, h("div", { class: "tbar" }, h("div", { class: "adm-search tbar__q" }, svg("google"), q), chips), box), hits];
}

function sender(done) {
  return async (files) => {
    for (const f of files) {
      try { const r = await api("/media", { method: "POST", body: f, headers: { "Content-Type": f.type, "X-Filename": encodeURIComponent(f.name) } }); toast("Uploaded " + r.name); await done(r.url); }
      catch (e) { fail(e); }
    }
  };
}

// fields two per row: short ones pair up, a short one with no partner takes the full row


function autoColours(item, fields, seed) {
  const cf = fields.filter((f) => f.type === "color");
  if (!cf.length) return;
  const [bg, on] = PALETTE[hashOf(seed) % PALETTE.length];
  cf.forEach((f, i) => (item[f.k] = i === 0 ? bg : on));
}

function imgEd(value, set) {
  const pic = h("figure", { class: "ip__pic" });
  const name = h("small", { class: "ip__name" });
  const input = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml", class: "adm-vh", id: "ip-" + nid() });
  const clear = h("button", { type: "button", class: "ip__x", "aria-label": "Remove the picture", onclick: (e) => { e.stopPropagation(); put(""); } }, svg("x"));
  const box = h("div", { class: "ip" }, pic, h("div", { class: "ip__t" }, h("b", {}, "Drop a picture here, or click to upload, or pick one already on the site"), name,
    h("span", { class: "ip__acts" }, h("label", { class: "adm-btn adm-btn--ghost adm-btn--sm", for: input.id }, svg("upload"), "Upload"), h("button", { type: "button", class: "adm-btn adm-btn--ghost adm-btn--sm", onclick: () => mediaDialog(put) }, svg("photo"), "Pick from photos"))), input, clear);
  function put(u) { value = u; pic.style.backgroundImage = u ? `url("${u}")` : ""; pic.classList.toggle("is-empty", !u); name.textContent = u ? u.split("/").pop() : "No picture"; clear.hidden = !u; set(u); }
  const send = sender(async (u) => put(u));
  input.onchange = () => send([...input.files].slice(0, 1));
  box.addEventListener("dragover", (e) => { e.preventDefault(); box.classList.add("is-over"); });
  box.addEventListener("dragleave", () => box.classList.remove("is-over"));
  box.addEventListener("drop", (e) => { e.preventDefault(); box.classList.remove("is-over"); send([...e.dataTransfer.files].slice(0, 1)); });
  pic.style.backgroundImage = value ? `url("${value}")` : ""; pic.classList.toggle("is-empty", !value); name.textContent = value ? value.split("/").pop() : "No picture"; clear.hidden = !value;
  return box;
}

function linkTargets() {
  const out = PAGES.filter((p) => p.path && p.id !== "modshared").map((p) => ({ group: "Pages", name: p.name, path: p.path }));
  for (const m of S.mods || []) out.push({ group: "Products", name: m.name + (m.offline ? " (offline)" : ""), path: `/software/${m.slug}/` });
  out.push({ group: "Other", name: "Sitemap", path: "/sitemap.xml" });
  return out;
}

function linkEd(value, set, label = "Link") {
  const wrap = h("div", { class: "lk" });
  const face = h("button", { type: "button", class: "lk__face", "aria-haspopup": "listbox", "aria-expanded": "false", "aria-label": label });
  const pop = h("div", { class: "lk__pop", hidden: true });
  function paint() {
    const base = String(value || "").split("#")[0];
    const t = linkTargets().find((x) => x.path === value) || linkTargets().find((x) => x.path === base);
    face.replaceChildren(svg("link"), value ? h("span", { class: "lk__t" }, h("b", {}, t ? t.name + (value !== t.path ? " · " + value.slice(base.length) : "") : value), h("small", {}, t ? `${t.group} · ${value}` : "Custom link")) : h("span", { class: "lk__t lk__ph" }, "Choose where it goes"));
    clr.hidden = !value;
  }
  const clr = h("button", { type: "button", class: "lk__x", "aria-label": "Clear the link", onclick: (e) => { e.stopPropagation(); value = ""; set(""); paint(); } }, svg("x"));
  function close() { pop.hidden = true; face.setAttribute("aria-expanded", "false"); document.removeEventListener("click", outside, true); }
  const outside = (e) => { if (!wrap.contains(e.target)) close(); };
  function open() {
    const all = linkTargets(), groups = [...new Set(all.map((x) => x.group))];
    let tab = "All";
    const q = h("input", { class: "adm-in", type: "search", placeholder: "Search pages", "aria-label": "Search pages" });
    const tabs = h("div", { class: "lk__tabs" }, ["All", ...groups].map((g) => h("button", { type: "button", "aria-pressed": String(g === tab), onclick: (e) => { tab = g; tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); list(); } }, g)));
    const box = h("div", { class: "lk__list", role: "listbox" });
    const custom = h("input", { class: "adm-in", placeholder: "/page/ or https://…", "aria-label": "Custom link" });
    custom.value = all.some((x) => x.path === value) ? "" : value || "";
    const use = () => { const v = custom.value.trim(); if (!v) return; value = v; set(v); paint(); close(); };
    custom.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); use(); } });
    function list() {
      const w = q.value.trim().toLowerCase();
      const rows = all.filter((x) => (tab === "All" || x.group === tab) && (!w || (x.name + " " + x.path).toLowerCase().includes(w)));
      box.replaceChildren(...(rows.length ? groups.filter((g) => rows.some((x) => x.group === g)).flatMap((g) => [h("p", { class: "lk__g" }, g), ...rows.filter((x) => x.group === g).map((x) => h("button", { type: "button", role: "option", class: "lk__o", "aria-selected": String(x.path === value), onclick: () => { value = x.path; set(x.path); paint(); close(); } }, h("b", {}, x.name), h("small", {}, x.path)))]) : [h("p", { class: "lk__none" }, "No page matches. Use a custom link below.")]));
    }
    q.addEventListener("input", list);
    pop.replaceChildren(q, tabs, box, h("div", { class: "lk__custom" }, h("small", {}, "Custom link"), h("div", { class: "lk__row" }, custom, h("button", { type: "button", class: "adm-btn adm-btn--ghost adm-btn--sm", onclick: use }, "Use"))));
    list();
    pop.hidden = false; face.setAttribute("aria-expanded", "true");
    setTimeout(() => document.addEventListener("click", outside, true));
    q.focus();
  }
  face.onclick = () => (pop.hidden ? open() : close());
  wrap.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { e.stopPropagation(); close(); face.focus(); } });
  wrap.append(face, clr, pop);
  paint();
  return wrap;
}

function grip(name) { return h("button", { type: "button", class: "dg", "aria-label": `Move "${name}": drag, or use the up and down arrow keys`, title: "Drag to move", onclick: (e) => e.preventDefault() }, svg("grip")); }
function sortable(box, arr, redraw, onCh) {
  let from = null;
  [...box.children].filter((el) => el.classList.contains("adm-item")).forEach((el, i) => {
    const g = el.querySelector(":scope > summary .dg"); if (!g) return;
    g.addEventListener("pointerdown", () => (el.draggable = true));
    el.addEventListener("dragstart", (e) => { if (e.target !== el) return; from = i; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); el.classList.add("is-drag"); e.stopPropagation(); });
    el.addEventListener("dragend", () => { el.draggable = false; el.classList.remove("is-drag"); box.querySelectorAll(".is-dover").forEach((x) => x.classList.remove("is-dover")); from = null; });
    el.addEventListener("dragover", (e) => { if (from === null) return; e.preventDefault(); e.stopPropagation(); el.classList.add("is-dover"); });
    el.addEventListener("dragleave", () => el.classList.remove("is-dover"));
    el.addEventListener("drop", (e) => { if (from === null) return; e.preventDefault(); e.stopPropagation(); const [x] = arr.splice(from, 1); arr.splice(i, 0, x); from = null; redraw(); onCh(); });
    g.addEventListener("keydown", (e) => { const j = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : -1; if (j < 0 || j >= arr.length) return; e.preventDefault(); [arr[i], arr[j]] = [arr[j], arr[i]]; redraw(); onCh(); [...box.children].filter((x) => x.classList.contains("adm-item"))[j]?.querySelector(":scope > summary .dg")?.focus(); });
  });
}

// colours are never picked by hand: a new item gets one from the brand palette
const PALETTE = [["#3558F5", "#FFFFFF"], ["#0E9F8A", "#FFFFFF"], ["#F2593B", "#FFFFFF"], ["#FFB81F", "#14213D"], ["#7A4DF0", "#FFFFFF"], ["#0B8FB5", "#FFFFFF"], ["#A66A2B", "#FFFFFF"], ["#2F9E44", "#FFFFFF"], ["#D6336C", "#FFFFFF"], ["#2B2F77", "#FFFFFF"]];
const hashOf = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
// a picture: drop zone with the picture, upload or pick from the library
// every place a link can go: pages and module pages
// drag the grip (or use the arrow keys on it) to change the order


function hfPreview(sc, edits, openTab) {
  const kind = sc.id === "header" ? "header" : "footer";
  let path = "/about/", seq = 0, timer = null, doc = null;
  const frame = h("iframe", { title: "Live picture of the " + kind, tabindex: "-1" });
  const stage = h("div", { class: "hf__stage" }, frame);
  const state = h("span", { class: "hf__state", role: "status" }, "Making the picture…");
  const seg = kind === "footer" ? h("div", { class: "adm-seg", role: "group", "aria-label": "Which footer" }, [["/about/", "Inner pages"], ["/", "Home page"]].map(([p, l]) => h("button", { type: "button", "aria-pressed": String(p === path), onclick: (e) => { path = p; seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); render(); } }, l))) : null;
  const el = h("aside", { class: "hf", "aria-label": "Live picture" },
    h("div", { class: "hf__bar" }, h("span", { class: "hf__ttl" }, h("b", {}, "Live picture"), state), h("small", {}, kind === "header" ? "Click a part to edit it. Hover a menu link to open its drop-down." : "Click a part to edit it."), seg),
    h("div", { class: "hf__win" }, h("div", { class: "hf__chrome" }, h("i"), h("i"), h("i"), h("span", {}, "sublimehr.com" + (kind === "footer" ? "  ·  bottom of the page" : ""))), stage));
  const W = 1280;
  function fit() {
    const k = stage.clientWidth / W;
    frame.style.transform = `scale(${k})`;
    const hgt = kind === "header" ? 460 : Math.min(1100, (doc?.querySelector("footer")?.offsetHeight || 600) + 24);
    frame.style.height = hgt + "px"; stage.style.height = hgt * k + "px";
    if (doc && kind === "footer") frame.contentWindow.scrollTo(0, doc.documentElement.scrollHeight);
  }
  new ResizeObserver(fit).observe(stage);
  async function render() {
    const my = ++seq;
    state.textContent = "Updating…"; el.classList.add("is-busy");
    try {
      const { texts, blocks } = edits();
      const r = await api("/preview-page", { method: "POST", body: { path, texts, blocks } });
      if (my !== seq) return;
      frame.srcdoc = r.html;
    } catch (e) { if (my === seq) { state.textContent = e.message || "The picture could not be made."; el.classList.remove("is-busy"); } }
  }
  frame.addEventListener("load", () => {
    try { doc = frame.contentDocument; } catch { return; }
    const root = doc?.querySelector(kind === "header" ? "header" : "footer");
    if (!root) return;
    state.textContent = "Up to date"; el.classList.remove("is-busy");
    const st = doc.createElement("style");
    st.textContent = "html{scroll-behavior:auto!important}*{transition-duration:0s!important;animation-duration:0s!important}.rv,[data-rv]{opacity:1!important;transform:none!important}[data-guide],.lamp,.top-btn{display:none!important}";
    doc.head.append(st);
    const box = doc.createElement("div");
    box.style.cssText = "position:fixed;pointer-events:none;border:2px solid #3558F5;border-radius:10px;z-index:2147483646;display:none;box-shadow:0 0 0 4px rgba(53,88,245,.15)";
    const tag = doc.createElement("span");
    tag.style.cssText = "position:absolute;top:-14px;left:-2px;background:#3558F5;color:#fff;font:600 13px/1 Figtree,system-ui,sans-serif;padding:6px 10px;border-radius:999px;white-space:nowrap";
    box.append(tag); doc.body.append(box);
    const parts = [];
    for (const [selr, label, tab] of HF_PARTS[kind]) doc.querySelectorAll(selr).forEach((n, i) => { if (!parts.some((p) => p.n === n)) parts.push({ n, label: typeof label === "function" ? label(n, i) : label, tab: typeof tab === "function" ? tab(i) : tab }); });
    const partOf = (t) => { let best = null; for (const p of parts) if (p.n.contains(t) && (!best || best.n.contains(p.n))) best = p; return best; };
    const showBox = (p) => { if (!p) { box.style.display = "none"; return; } const r = p.n.getBoundingClientRect(); Object.assign(box.style, { display: "block", left: r.left - 4 + "px", top: r.top - 4 + "px", width: r.width + 8 + "px", height: r.height + 8 + "px" }); tag.textContent = "✎ " + p.label; };
    doc.addEventListener("mouseover", (e) => showBox(partOf(e.target)));
    doc.addEventListener("mouseleave", () => showBox(null));
    doc.addEventListener("submit", (e) => e.preventDefault(), true);
    doc.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      const p = partOf(e.target); if (!p) return;
      if (p.tab === "logo") { if (confirm("The logo is in Company details. Open it?")) location.hash = "#/edit/company"; return; }
      openTab(p.tab);
    }, true);
    fit();
  });
  render();
  return { el, update: () => { clearTimeout(timer); state.textContent = "Waiting for you to stop typing…"; timer = setTimeout(render, 600); }, focus: () => {} };
}

// Header & footer builder: the real page in a browser frame. Each part has an outline and a pencil label;
// clicking a part opens its tab, and every keystroke redraws the picture.
const HF_PARTS = {
  header: [
    ["header .brand2, header .brand", "Logo", "logo"],
    [".nav__mega .nm__feat", "Drop-down panel", "panels"],
    [".nav__links > .nav__item, .nav__links > a:not(.nav__cta-m)", "Menu link", "menu"],
    [".nav__cta", "Button", "button"]
  ],
  footer: [
    [".foot2__about > p, .footer__about > p", "Text under the logo", "about"],
    [".foot2__contact, .footer__contact", "Get in touch", "touch"],
    [".fsoc", "Social links", "social"],
    [".fnews", "Newsletter", "news"],
    [".foot2__grid > div:not(.foot2__about), .footer__grid > div:not(.footer__about)", (n, i) => "Column: " + (n.querySelector("h2,h3,b")?.textContent || i + 1), (i) => "col-" + i],
    [".foot2__bar, .footer__bar", "Last line", "last"]
  ]
};


async function settingsPage(build) {
  const st = await api("/settings");
  const google = { ...st.google }, redirects = clone(st.redirects);
  delete google.seo;
  const seo = seoDefaults(st.google.seo);
  const bar = saveBar(() => api("/settings", { method: "PUT", body: { google, redirects, seo } }));
  const input = (k, ph, w = "") => { const i = h("input", { class: "adm-in st-in " + w, placeholder: ph || "", "aria-label": k }); i.value = google[k] || ""; i.oninput = () => { google[k] = i.value; bar.dirty(); }; return i; };
  return build({ google, redirects, bar, input, seo });
}

async function viewVerify() {
  await settingsPage(({ google, bar, input }) => {
    const n = [google.googleVerify, google.bingVerify].filter(Boolean).length;
    shell("Verification", "Prove to the search engines that sublimehr.com is yours", null,
      whatIs("verify", "Google and Bing only show their reports (searches, clicks, problems) to the owner of a website. They give you a short code; paste it here and the website carries it on every page.", { link: ["Open Google Search Console", "https://search.google.com/search-console"], pill: `${n} of 2 connected`, tone: n === 2 ? "good" : "ok" }),
      stCard("Search engines", "Paste only the code inside content=\"…\", not the whole tag.",
        stRow("Google Search Console", "Shows how people find the website in Google, and which pages have problems. In Search Console pick HTML tag and copy the code.", input("googleVerify", "abc123…"), { chip: [brand("google"), openChip("https://search.google.com/search-console")] }),
        stRow("Bing Webmaster Tools", "The same for Bing, which also feeds ChatGPT search and DuckDuckGo. Pick HTML Meta Tag and copy the code.", input("bingVerify", "1A2B3C…"), { chip: [brand("bing"), openChip("https://www.bing.com/webmasters")] })),
      bar.el);
  });
}

async function viewTracking() {
  await settingsPage(({ google, bar, input }) => {
    const head = h("textarea", { class: "adm-ta", rows: 4, placeholder: "<meta …> or <script …>", "aria-label": "Extra code in every page head" }); head.value = google.headCode || ""; head.oninput = () => { google.headCode = head.value; bar.dirty(); };
    const n = [google.ga4, google.metaPixel, google.headCode].filter(Boolean).length;
    shell("Tracking & ads", "Visitor numbers and ad tracking", null,
      whatIs("chart", "These tools count visitors and tell your ads which visits became enquiries. Each one is off until you paste its ID. Form enquiries also reach Meta from the server, so nothing is counted twice.", { link: ["Open Google Analytics", "https://analytics.google.com/"], pill: n ? `${n} tool${n > 1 ? "s" : ""} on` : "No tools on", tone: n ? "good" : "ok" }),
      stCard("Visitors", null,
        stRow("Google Analytics 4", "Counts visitors, where they came from and what they read. The ID looks like G-XXXXXXXXXX. Leave it empty for no analytics.", input("ga4", "G-"), { chip: [brand("ga"), openChip("https://analytics.google.com/")] })),
      stCard("Ads", null,
        stRow("Meta (Facebook) Pixel", "Lets Facebook and Instagram ads know which visits sent a form. Only digits, from Events Manager. Leave it empty for no Meta tracking.", input("metaPixel", "1816432046317337"), { chip: [brand("meta"), openChip("https://business.facebook.com/events_manager2")] })),
      stCard("Other code", null,
        stRow("Extra code in every page head", "For another verification tag or tracking script. Only paste code from a service you trust: it runs on every page.", head, { full: true, chip: [brand("code")] })),
      bar.el);
  });
}

function addPersonDialog() {
  const f = (id, label, attrs = {}) => { const i = h("input", { class: "adm-in", id, ...attrs }); return [i, h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: id }, label), i)]; };
  const [nm, nmF] = f("u-n", "Name"), [em, emF] = f("u-e", "Email (optional)", { type: "email" }), [un, unF] = f("u-u", "Username", { autocomplete: "off" }), [pw, pwF] = f("u-p", "Password (10 characters or more)", { type: "password", autocomplete: "new-password" });
  nm.addEventListener("input", () => { if (!un.dataset.touched) un.value = nm.value.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, ""); });
  un.addEventListener("input", () => (un.dataset.touched = "1"));
  const role = h("select", { class: "adm-sel", id: "u-r" }, Object.entries(ROLES).map(([k, r]) => h("option", { value: k, selected: k === "editor" }, `${roleName(k)}: ${r.text}`)));
  const d = dialog("Add someone", h("div", { class: "fg" }, nmF, emF, unF, pwF, h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "u-r" }, "Role"), role)),
    h("div", { class: "adm-head__acts" }, h("button", { class: "adm-btn adm-btn--go", type: "button", onclick: async () => { try { await api("/users", { method: "POST", body: { username: un.value.trim(), name: nm.value.trim(), email: em.value.trim(), password: pw.value, role: role.value } }); d.close(); toast("Added " + (nm.value.trim() || un.value)); route(); } catch (e) { fail(e); } } }, "Add person")));
  [nmF, emF, unF, pwF].forEach((x) => x.classList.add("adm-field--half", "is-pair"));
  nm.focus();
}

function passwordDialog(u) {
  const out = h("div");
  const pw = h("input", { class: "adm-in", type: "password", id: "pw-n", autocomplete: "new-password" });
  const d = dialog("A new password for " + u.name,
    h("section", { class: "st-card pw-opt" }, h("b", {}, "Send a link (best)"), h("p", { class: "adm-small" }, `${u.name} opens the link and chooses a password only they know. It works once, for 24 hours.`),
      h("button", { class: "adm-btn adm-btn--go adm-btn--sm", type: "button", onclick: async () => {
        try { const r = await api(`/users/${u.username}/reset-link`, { method: "POST" }); await api("/resets/" + u.username, { method: "DELETE" }); const link = location.origin + "/admin/#/reset?token=" + r.token;
          const box = h("input", { class: "adm-in", readonly: true, value: link, "aria-label": "Reset link" });
          out.replaceChildren(h("div", { class: "lk__row" }, box, h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: () => navigator.clipboard.writeText(link).then(() => toast("Link copied. Send it to " + u.name + ".")) }, svg("copy"), "Copy")), u.email ? h("a", { class: "adm-link", href: `mailto:${u.email}?subject=${encodeURIComponent("Your SublimeHR admin password")}&body=${encodeURIComponent("Open this link to choose a new password (it works once, for 24 hours):\n" + link)}` }, "Send it by email") : null); box.select();
        } catch (e) { fail(e); } } }, svg("link"), "Make a link"), out),
    h("section", { class: "st-card pw-opt" }, h("b", {}, "Or type a new password"), h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "pw-n" }, "New password (10 characters or more)"), pw),
      h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: async () => { try { await api("/users/" + u.username, { method: "PATCH", body: { password: pw.value } }); await api("/resets/" + u.username, { method: "DELETE" }); d.close(); toast(`Password changed. ${u.name} is signed out everywhere.`); route(); } catch (e) { fail(e); } } }, "Set this password")));
}

async function viewTrash() {
  const { list } = await api("/trash");
  const KINDS = { enquiry: ["inbox", "Enquiries"], photo: ["photo", "Photos"], user: ["users", "People"] };
  let kind = "all";
  const chips = h("div", { class: "adm-seg", role: "group", "aria-label": "Section" }, [["all", "All"], ...Object.entries(KINDS).map(([k, v]) => [k, v[1]])].map(([k, l]) => h("button", { type: "button", "aria-pressed": String(k === kind), onclick: (e) => { kind = k; chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); draw(); } }, l)));
  const box = h("div");
  const admin = S.me.role === "admin";
  function draw() {
    const rows = list.filter((t) => kind === "all" || t.kind === kind);
    box.replaceChildren(rows.length ? paged(rows, (slice) => h("div", { class: "pl" }, slice.map((t) => h("div", { class: "pl-row pl-row--bin" },
      h("span", { class: "pl-row__ic" }, svg(KINDS[t.kind]?.[0] || "bin")),
      h("div", { class: "pl-row__main" }, h("b", { class: "pl-row__name" }, t.label), h("small", {}, `${KINDS[t.kind]?.[1] || t.kind} · deleted ${when(t.at)} by ${t.by}`)),
      (t.kind === "photo" || admin) ? h("button", { class: "adm-btn adm-btn--ghost adm-btn--sm", type: "button", onclick: async () => { try { await api(`/trash/${t._id}/restore`, { method: "POST" }); toast("Put back"); route(); } catch (e) { fail(e); } } }, svg("undo"), "Put it back") : null,
      admin ? h("button", { class: "adm-btn adm-btn--bad adm-btn--sm", type: "button", onclick: async () => { if (!confirm(`Delete "${t.label}" for good? This cannot be undone.`)) return; try { await api("/trash/" + t._id, { method: "DELETE" }); toast("Deleted for good"); route(); } catch (e) { fail(e); } } }, "Delete for good") : null))))
      : emptyState("bin", list.length ? "Nothing deleted here" : "The bin is empty", "Deleted enquiries, photos and people wait here, so you can put them back."));
  }
  draw();
  shell("Deleted items", "Put things back, or delete them for good", null,
    h("section", { class: "adm-card" }, h("div", { class: "tbar" }, h("span", { class: "tbar__q adm-small" }, "Deleted enquiries, photos and people stay here until an admin deletes them for good."), chips), box));
}

function mascot() {
  const face = `<svg viewBox="0 0 120 120"><circle class="ck-f__bg" cx="60" cy="60" r="60"/>
    <path class="ck-f__shirt" d="M16 120c4-22 22-34 44-34s40 12 44 34z"/><path class="ck-f__col" d="M48 88l12 12 12-12"/>
    <rect class="ck-f__skin" x="53" y="72" width="14" height="16" rx="6"/>
    <circle class="ck-f__skin" cx="60" cy="54" r="24"/>
    <path class="ck-f__hair" d="M35 54c-2-18 10-30 25-30 16 0 28 11 26 29-6-9-14-14-26-14-10 0-18 5-25 15z"/>
    <g class="ck-f__eye"><ellipse cx="51" cy="56" rx="4.2" ry="4.6"/><circle class="ck-f__pu" cx="51" cy="56.5" r="2.3"/></g>
    <g class="ck-f__eye"><ellipse cx="69" cy="56" rx="4.2" ry="4.6"/><circle class="ck-f__pu" cx="69" cy="56.5" r="2.3"/></g>
    <circle class="ck-f__ch" cx="44" cy="64" r="3.4"/><circle class="ck-f__ch" cx="76" cy="64" r="3.4"/>
    <path class="ck-f__mo ck-f__mo--ok" d="M54 66q6 5 12 0"/><path class="ck-f__mo ck-f__mo--sad" d="M54 69q6-5 12 0"/><path class="ck-f__mo ck-f__mo--wow" d="M57 67q3 4 6 0q-3-3-6 0z"/>
    <g class="ck-f__hand ck-f__hand--l"><rect x="36" y="46" width="25" height="19" rx="9"/><path d="M43 47v8M49 46v9M55 47v8"/></g>
    <g class="ck-f__hand ck-f__hand--r"><rect x="59" y="46" width="25" height="19" rx="9"/><path d="M65 47v8M71 46v9M77 47v8"/></g></svg>`;
  const el = h("div", { class: "ck-f", "aria-hidden": "true", html: face });
  const pupils = () => el.querySelectorAll(".ck-f__pu");
  return {
    el,
    look(x, y) { const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height * 0.47; const a = Math.atan2(y - cy, x - cx), d = Math.min(1.8, Math.hypot(x - cx, y - cy) / 60); pupils().forEach((p) => (p.style.transform = `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px)`)); },
    state(s) { el.dataset.s = s; el.closest(".ck-badge")?.setAttribute("data-s", s); }
  };
}

function loginShell(card, m, { name = null } = {}) {
  const time = h("b", { class: "ck-clock__t" }), secs = h("i", { class: "ck-clock__s" }), day = h("span");
  const tick = () => { if (!time.isConnected && tick.started) return clearInterval(tick.id); tick.started = true; const d = new Date(); time.textContent = hm(d); secs.style.setProperty("--p", d.getSeconds() / 60); day.textContent = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }); };
  tick(); tick.id = setInterval(tick, 1000);
  const row = (t, tag, text, cls = "") => h("li", { class: "ck-row " + cls }, h("time", {}, t), h("span", { class: "ck-tag" }, tag), h("span", {}, text));
  const badgeName = h("b", { class: "ck-badge__name" }, name || "Website team");
  const stamp = h("div", { class: "ck-stamp", "aria-hidden": "true", hidden: true });
  const badge = h("div", { class: "ck-badge" },
    h("div", { class: "ck-badge__top" }, h("i", { class: "ck-badge__slot" }), h("span", {}, "SublimeHR", h("small", {}, "Staff · Admin panel"))),
    h("div", { class: "ck-badge__id" }, m.el, h("span", { class: "ck-badge__who" }, badgeName, h("small", {}, "Clocks in to edit the website")),
      h("span", { class: "ck-badge__bar", "aria-hidden": "true" }, ...Array.from({ length: 14 }, (_, i) => h("i", { style: `--w:${[2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2][i]}` }))), stamp),
    card);
  app.replaceChildren(h("div", { class: "ck" },
    h("header", { class: "ck-top" }, h("a", { class: "adm-brand ck-brand", href: "/" }, h("img", { src: "/assets/img/sublimehr-logo.png", alt: "" }), h("span", {}, "Sublime", h("b", {}, "HR"))), h("a", { class: "ck-top__site", href: "/", target: "_blank", rel: "noopener" }, "View the website ↗")),
    h("main", { class: "ck-main" },
      h("section", { class: "ck-art" },
        h("p", { class: "ck-eye" }, h("i"), "Admin panel · ", day),
        h("h1", {}, "Clock in to ", h("em", {}, "your website.")),
        h("p", { class: "ck-lead" }, "Pages, products, menus and enquiries. Your shift on sublimehr.com starts here."),
        h("div", { class: "ck-clock", "aria-hidden": "true" }, h("span", { class: "ck-clock__face" }, time, secs), h("span", { class: "ck-clock__lbl" }, "Punch clock", h("small", {}, "Every change is logged with your name"))),
        h("ol", { class: "ck-sheet", "aria-hidden": "true" },
          row("09:02", "In", "Home page published"),
          row("11:40", "Enquiry", "Book a demo, from the website"),
          row("14:15", "Menu", "Footer links put in order"),
          row("Now", "You", "Clocking in…", "is-now"))),
      h("section", { class: "ck-side" }, h("div", { class: "ck-lan", "aria-hidden": "true" }, h("i"), h("i"), h("b")), badge))));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) document.addEventListener("pointermove", (e) => { if (m.el.isConnected && !["cover", "peek"].includes(m.el.dataset.s)) m.look(e.clientX, e.clientY); });
  return {
    name: (v) => { badgeName.textContent = v || name || "Website team"; badge.classList.toggle("has-name", !!v); },
    stamp: (text, bad) => new Promise((ok) => { stamp.textContent = text; stamp.className = "ck-stamp" + (bad ? " is-bad" : ""); stamp.hidden = false; badge.classList.add("is-stamped"); badge.classList.remove("is-shake"); void badge.offsetWidth; if (bad) badge.classList.add("is-shake"); setTimeout(ok, reduce ? 300 : 900); clearTimeout(badge._t); if (bad) badge._t = setTimeout(() => { stamp.hidden = true; badge.classList.remove("is-stamped"); }, 2600); })
  };
}

function pwEye(pw, m) {
  const b = h("button", { type: "button", class: "lg-eye", "aria-label": "Show password", "aria-pressed": "false", onclick: () => { const on = pw.type === "password"; pw.type = on ? "text" : "password"; b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "Hide password" : "Show password"); if (document.activeElement === pw || on) m.state(on ? "peek" : "cover"); pw.focus(); } }, svg("eye"));
  return b;
}

function renderForgot(prefill = "") {
  document.title = "Forgot password | SublimeHR admin";
  const m = mascot();
  const user = h("input", { class: "adm-in", id: "fg-u", autocomplete: "username", placeholder: "Your username" }); user.value = prefill;
  const box = h("div", { class: "ck-form" });
  const btn = h("button", { class: "adm-btn adm-btn--go adm-btn--lg adm-btn--wide", type: "submit" }, "Ask for a new password", svg("arrow"));
  let shell_;
  const form = h("form", { class: "ck-form", onsubmit: async (e) => {
    e.preventDefault(); btn.disabled = true;
    try { await api("/forgot", { method: "POST", body: { username: user.value.trim() } }); m.state("happy"); shell_.stamp("Request sent");
      box.replaceChildren(h("p", { class: "adm-note" }, svg("check"), "Done. If that username exists, your admin now sees your request under the bell in the panel and can send you a link to choose a new password."), h("button", { type: "button", class: "adm-btn adm-btn--ghost adm-btn--wide", onclick: () => renderLogin("", user.value.trim()) }, "Back to clock in"));
    } catch (x) { fail(x); btn.disabled = false; m.state("sad"); }
  } },
    h("div", { class: "ck-form__h" }, h("h2", {}, "Lost your password?"), h("p", {}, "Tell us your username. An admin sends you a link to choose a new one.")),
    box);
  box.append(h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "fg-u" }, "Username"), inIc("user", user)), btn, h("button", { type: "button", class: "adm-link lg-backlink", onclick: () => renderLogin("", user.value.trim()) }, "Back to clock in"));
  user.addEventListener("input", () => { m.state(user.value.trim().length >= 3 ? "happy" : "watch"); shell_.name(user.value.trim()); });
  shell_ = loginShell(form, m, { name: prefill || null });
  user.focus();
}

function renderReset() {
  document.title = "Choose a new password | SublimeHR admin";
  const token = new URLSearchParams(location.hash.split("?")[1] || "").get("token") || "";
  const m = mascot();
  const err = h("p", { class: "adm-err", role: "alert", hidden: true });
  const pw = h("input", { class: "adm-in", id: "rs-p", type: "password", autocomplete: "new-password", placeholder: "10 characters or more" });
  const pw2 = h("input", { class: "adm-in", id: "rs-q", type: "password", autocomplete: "new-password", placeholder: "The same again" });
  [pw, pw2].forEach((x) => { x.addEventListener("focus", () => m.state(x.type === "password" ? "cover" : "peek")); x.addEventListener("blur", () => m.state("")); });
  const btn = h("button", { class: "adm-btn adm-btn--go adm-btn--lg adm-btn--wide", type: "submit" }, "Save my new password", svg("arrow"));
  let shell_;
  const form = h("form", { class: "ck-form", onsubmit: async (e) => {
    e.preventDefault(); err.hidden = true;
    if (pw.value.trim() !== pw2.value.trim()) { err.textContent = "The two passwords are not the same."; err.hidden = false; m.state("sad"); shell_.stamp("Not the same", true); return; }
    btn.disabled = true;
    try { await api("/reset", { method: "POST", body: { token, password: pw.value.trim() } }); m.state("in"); await shell_.stamp("New password saved"); history.replaceState(null, "", "#/"); toast("Password saved. Clock in with it now."); renderLogin(); }
    catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; m.state("sad"); }
  } },
    h("div", { class: "ck-form__h" }, h("h2", {}, "Choose a new password"), h("p", {}, "Pick one only you know. A short sentence is easy to remember.")),
    err,
    h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "rs-p" }, "New password"), inIc("lock", pw, pwEye(pw, m))),
    h("div", { class: "adm-field" }, h("label", { class: "adm-label", for: "rs-q" }, "Type it again"), inIc("lock", pw2)),
    btn,
    h("button", { type: "button", class: "adm-link lg-backlink", onclick: () => { history.replaceState(null, "", "#/"); renderLogin(); } }, "Back to clock in"));
  shell_ = loginShell(form, m);
  pw.focus();
}

const brand = (k) => h("span", { class: "bd bd--" + k, "aria-hidden": "true" }, { google: "G", bing: "B", ga: "GA", meta: "M", code: "</>" }[k]);

/* ---------------- users ---------------- */
const ROLES = {
  admin: { icon: "shield", text: "Everything: pages, Google, enquiries, users and settings.", can: ["Edit and publish every page", "Google & SEO, codes and redirections", "Add, pause and remove people", "Delete enquiries for good"] },
  editor: { icon: "edit", text: "Pages, photos, Google titles and enquiries. No users or settings.", can: ["Edit and publish every page", "Upload photos", "Google titles and descriptions", "Read and answer enquiries"] }
};

/* ---------------- activity log ---------------- */
const KIND = (a) => /^published|^restored|^put back$/.test(a.action) ? "pub" : /delet|threw away|removed/.test(a.action) ? "del" : /draft/.test(a.action) ? "draft" : /^signed in|password/.test(a.action) ? "sign" : /added|uploaded|made a/.test(a.action) ? "add" : "edit";
const KIND_IC = { pub: "upload", del: "trash", draft: "draft", sign: "signin", add: "plus", edit: "edit" };

/* ---------------- deleted items ---------------- */

/* ---------------- login, forgot password, new password ---------------- */
const inIc = (ic, input, extra) => h("div", { class: "lg-in" }, h("span", { class: "lg-in__ic" }, svg(ic)), input, extra || null);


async function loadMods(force) {
  if (S.mods && !force) return;
  const d = await api("/bundle/load", { method: "POST", body: { page: "-", blocks: ["modules", "modules.conf", "footer.columns", "industries"] } });
  const conf = d.blocks["modules.conf"]?.value || {};
  S.mods = (d.blocks.modules?.value || []).map((m) => ({ slug: m.slug, name: m.name, short: m.short, icon: m.icon, offline: !!m.offline, story: !!conf[m.slug] }));
  S.foot = d.blocks["footer.columns"]?.value || [];
  S.inds = d.blocks.industries?.value || [];
}

function miniIn(obj, key, label, ph = "") {
  const i = h("input", { class: "adm-in", "aria-label": label, placeholder: ph || label });
  i.value = unEnt(obj[key]);
  i.oninput = () => { obj[key] = reEnt(i.value); i.dispatchEvent(new CustomEvent("mini", { bubbles: true })); };
  return i;
}

async function viewProducts() {
  await loadMods(true);
  if (!S.icons) S.icons = (await api("/icons")).icons;
  const { drafts } = await api("/drafts");
  const dr = new Set(drafts.map((d) => d._id));
  const admin = S.me.role === "admin";
  const run = async (fn, ok) => { try { const r = await fn(); toast(ok); await loadMods(true); route(); return r; } catch (e) { fail(e); } };
  const on = S.mods.filter((m) => !m.offline).length, off = S.mods.length - on;
  const grid = h("div", { class: "pr-grid" });
  const q = h("input", { class: "adm-in pr-find", type: "search", placeholder: "Find a product", "aria-label": "Find a product" });
  function card(m, i) {
    const sc = screenOf("module-" + m.slug), href = editHref(sc), path = `/software/${m.slug}/`;
    return h("article", { class: "adm-card pr-card" + (m.offline ? " is-off" : "") },
      h("div", { class: "pr-card__top" },
        h("span", { class: "pr-card__ic", html: S.icons[m.icon] || S.icons.grid || "" }),
        h("span", { class: "pr-card__pills" },
          h("span", { class: "adm-pill adm-pill--" + (m.offline ? "read" : "ok") }, h("span", { class: "adm-dot adm-dot--" + (m.offline ? "off" : "good") }), m.offline ? "Offline" : "Online"),
          dr.has(sc.id) ? h("span", { class: "adm-pill adm-pill--edited" }, "Draft") : null),
        kebab([
          ["edit", "Edit", href],
          ["eye", "Preview", () => previewDialog(sc)],
          m.offline ? null : ["globe", "View on the website", path, { ext: true }],
          ["copy", "Duplicate", () => run(() => api(`/products/${m.slug}/duplicate`, { method: "POST" }), "Copy made. It stays offline until you switch it on.")],
          i > 0 ? ["up", "Move up", () => run(() => api(`/products/${m.slug}/move`, { method: "POST", body: { dir: "up" } }), "Moved up. Menus follow the new order.")] : null,
          i < S.mods.length - 1 ? ["down", "Move down", () => run(() => api(`/products/${m.slug}/move`, { method: "POST", body: { dir: "down" } }), "Moved down. Menus follow the new order.")] : null,
          [m.offline ? "eye" : "eyeoff", m.offline ? "Put online" : "Take offline", () => run(() => api(`/products/${m.slug}`, { method: "PATCH", body: { offline: !m.offline } }), m.offline ? "Online. It is back in the menus and the sitemap." : "Offline. It has left every page, menu and the sitemap.")],
          admin ? ["trash", "Delete", () => { if (confirm(`Delete "${m.name}"? Its page goes to Deleted items, where you can put it back, and its address sends visitors to Features.`)) run(() => api(`/products/${m.slug}`, { method: "DELETE" }), "Deleted. It is in Deleted items."); }, { bad: true }] : null
        ], "More for " + m.name)),
      h("h2", { class: "adm-h3 pr-card__t" }, h("a", { href }, m.name)),
      h("p", { class: "pr-card__p" }, strip(m.short)),
      h("p", { class: "pr-card__addr" }, svg("link"), h("span", {}, "sublimehr.com" + path)),
      h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm pr-card__go", href }, svg("edit"), "Edit"));
  }
  function draw() {
    const w = q.value.trim().toLowerCase();
    const list = S.mods.map((m, i) => [m, i]).filter(([m]) => !w || (m.name + " " + strip(m.short) + " " + m.slug).toLowerCase().includes(w));
    grid.replaceChildren(...(list.length ? list.map(([m, i]) => card(m, i)) : [emptyState("grid", w ? "No product matches" : "No products yet", w ? "Try another word." : "Add the first one with Add product.")]));
  }
  q.addEventListener("input", draw);
  draw();
  shell("Products", "Every product has its own page, a place in the Product menu and a card on Features", h("button", { class: "adm-btn adm-btn--go adm-btn--sm", type: "button", onclick: addProductDialog }, svg("plus"), "Add product"),
    whatIs("grid", "Each product is one page of the website, at sublimehr.com/software/… Edit its words, switch it on or off, or add a new one. The Product drop-down, the Features page and Google's sitemap follow by themselves.", { pill: `${on} online${off ? ` · ${off} offline` : ""}`, tone: off ? "ok" : "good" }),
    h("div", { class: "pr-tools" }, q, h("a", { class: "pr-shared", href: editHref(screenOf("modshared")) }, svg("pages"), h("span", {}, h("b", {}, "Headings every product page shares"), h("small", {}, "Titles like “Before & after” and “Where it shines”")), svg("arrow"))),
    grid);
}

function addProductDialog() {
  const name = h("input", { class: "adm-in", id: "np-name", placeholder: "e.g. Performance reviews", autocomplete: "off" });
  const addr = h("p", { class: "adm-help np-addr" });
  const slug = () => name.value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  const paint = () => { addr.textContent = "Its address: sublimehr.com/software/" + (slug() || "…") + "/"; };
  name.oninput = paint; paint();
  const go = h("button", { class: "adm-btn adm-btn--go", type: "submit" }, svg("plus"), "Add product");
  const form = h("form", { class: "adm-stack", onsubmit: async (e) => {
    e.preventDefault(); if (!name.value.trim()) return name.focus();
    go.disabled = true;
    try { const r = await api("/products", { method: "POST", body: { name: name.value.trim() } }); d.close(); await loadMods(true); toast("Added. Fill it in, then switch it on."); location.hash = "#/edit/module-" + r.slug; }
    catch (x) { fail(x); go.disabled = false; }
  } }, fieldWrap("Product name", "np-name", name, { half: false }), addr,
    h("p", { class: "adm-note" }, svg("info"), "A new product starts offline, so nobody sees a half-written page. Switch on “Show on the website” when it is ready."),
    h("div", { class: "adm-dlg__acts" }, go));
  const d = dialog("Add a product", form);
  name.focus();
}

function productSide(sc, prod, changed) {
  const el = h("div", { class: "pe-side" });
  const slug = prod.slug, path = `/software/${slug}/`;
  function paint() {
    const where = [];
    if (!prod.offline) {
      where.push(["top", "Header", "Product drop-down", "#/edit/header?tab=menu"]);
      where.push(["pages", "Features page", "The list of every product", screenOf("features") ? editHref(screenOf("features")) : "#/pages"]);
    }
    (S.foot || []).forEach(([t, links]) => { if ((links || []).some(([, u]) => u === path)) where.push(["bottom", "Footer", `Column “${strip(t)}”`, "#/menus"]); });
    (S.inds || []).forEach((x) => { if ((x.modules || []).includes(slug)) where.push(["pages", "Industries page", strip(x.name), screenOf("industries") ? editHref(screenOf("industries")) : "#/pages"]); });
    if (!prod.offline) where.push(["google", "Google", "Listed in the sitemap", "#/seo-engines"]);
    const ic = h("span", { class: "pe-ic", html: S.icons?.[prod.icon] || "" });
    el.replaceChildren(
      h("section", { class: "adm-card pe-card" }, h("h2", { class: "adm-h3" }, "Icon"),
        h("div", { class: "pe-icon" }, ic, h("span", {}, h("b", {}, strip(prod.name)), h("small", {}, "In menus, cards and the page banner")),
          h("button", { type: "button", class: "adm-btn adm-btn--ghost adm-btn--sm", onclick: () => iconDialog(prod.icon, (n) => { prod.icon = n; changed(); paint(); }) }, "Change icon"))),
      h("section", { class: "adm-card pe-card" }, h("h2", { class: "adm-h3" }, "Address"),
        h("p", { class: "pe-addr" }, svg("link"), h("span", {}, "sublimehr.com" + path)),
        h("div", { class: "pe-row" },
          h("button", { type: "button", class: "adm-btn adm-btn--ghost adm-btn--sm", onclick: async () => { try { await navigator.clipboard.writeText("https://sublimehr.com" + path); toast("Address copied"); } catch { toast("Could not copy", true); } } }, svg("copy"), "Copy"),
          prod.offline ? null : h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: path, target: "_blank", rel: "noopener" }, svg("ext"), "Open"),
          h("button", { type: "button", class: "adm-btn adm-btn--ghost adm-btn--sm", onclick: () => addressDialog(slug) }, svg("edit"), "Change"))),
      h("section", { class: "adm-card pe-card" }, h("h2", { class: "adm-h3" }, "Where it shows"),
        where.length ? h("ul", { class: "pe-where" }, where.map(([i, a, b, href]) => h("li", {}, h("a", { href }, svg(i), h("span", {}, h("b", {}, a), h("small", {}, b)))))) :
          h("p", { class: "adm-note" }, svg("eyeoff"), "Offline: it is on no page, menu or sitemap. Switch on “Show on the website” to put it back.")));
  }
  paint();
  return { el, paint };
}

function addressDialog(slug) {
  const inp = h("input", { class: "adm-in", id: "pa-slug" }); inp.value = slug;
  const go = h("button", { class: "adm-btn adm-btn--go", type: "submit" }, "Change the address");
  const d = dialog("Change the address",
    h("form", { class: "adm-stack", onsubmit: async (e) => {
      e.preventDefault();
      if (S.dirty && !confirm("You have changes that are not saved. Changing the address throws them away. Go on?")) return;
      go.disabled = true;
      try { const r = await api(`/products/${slug}/address`, { method: "POST", body: { slug: inp.value } }); d.close(); S.dirty = false; await loadMods(true); toast("Address changed. The old one sends visitors here."); location.hash = "#/edit/module-" + r.slug; }
      catch (x) { fail(x); go.disabled = false; }
    } }, fieldWrap("sublimehr.com/software/ …", "pa-slug", inp, { half: false, help: "Letters, numbers and dashes." }),
      h("p", { class: "adm-note" }, svg("info"), "The old address keeps working: it sends visitors and Google to the new one (a 301 redirection you can see in Link redirection)."),
      h("div", { class: "adm-dlg__acts" }, go)));
  inp.focus(); inp.select();
}

function reorder(list, arr, redraw, onCh, { right, left } = {}) {
  if (!list) return;
  let from = null;
  [...list.children].forEach((li, i) => {
    const g = li.querySelector(":scope > .mt__line .dg"); if (!g) return;
    g.addEventListener("pointerdown", () => (li.draggable = true));
    li.addEventListener("dragstart", (e) => { if (e.target !== li) return; from = i; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); li.classList.add("is-drag"); e.stopPropagation(); });
    li.addEventListener("dragend", () => { li.draggable = false; li.classList.remove("is-drag"); list.querySelectorAll(".is-dover").forEach((x) => x.classList.remove("is-dover")); from = null; });
    li.addEventListener("dragover", (e) => { if (from === null) return; e.preventDefault(); e.stopPropagation(); li.classList.add("is-dover"); });
    li.addEventListener("dragleave", () => li.classList.remove("is-dover"));
    li.addEventListener("drop", (e) => { if (from === null) return; e.preventDefault(); e.stopPropagation(); const [x] = arr.splice(from, 1); arr.splice(i, 0, x); from = null; redraw(); onCh(); });
    g.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" && right) { e.preventDefault(); right(i); return; }
      if (e.key === "ArrowLeft" && left) { e.preventDefault(); left(i); return; }
      const j = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : -1; if (j < 0 || j >= arr.length) return;
      e.preventDefault(); [arr[i], arr[j]] = [arr[j], arr[i]]; redraw(); onCh();
      list.children[j]?.querySelector(":scope > .mt__line .dg")?.focus();
    });
  });
}

function linkListEd(arr, onCh, { add = "Add a link" } = {}) {
  const box = h("div", { class: "mt" });
  function draw() {
    const ol = h("ol", { class: "mt__list" }, arr.map((row, i) => h("li", { class: "mt__it" },
      h("div", { class: "mt__line" }, grip(strip(row[0])),
        (() => { const o = { v: row[0] }; const inp = miniIn(o, "v", "Words"); inp.addEventListener("input", () => { row[0] = o.v; onCh(); }); return inp; })(),
        linkEd(row[1], (v) => { row[1] = v; onCh(); }, `${strip(row[0])}: goes to`),
        mtBtn("trash", `Remove “${strip(row[0])}”`, () => { if (!confirm(`Remove "${strip(row[0])}"?`)) return; arr.splice(i, 1); draw(); onCh(); }, true)))));
    box.replaceChildren(arr.length ? ol : h("p", { class: "adm-empty" }, "No links yet."),
      h("button", { type: "button", class: "rd__add", onclick: () => { arr.push(["New link", ""]); draw(); onCh(); box.querySelector(".mt__list > li:last-child input")?.select(); } }, svg("plus"), add));
    reorder(ol, arr, draw, onCh);
  }
  draw();
  return box;
}

function menuTreeEd(items, onCh) {
  const box = h("div", { class: "mt mt--tree" });
  const nest = (i) => { const it = items[i], prev = items[i - 1]; if (!prev || prev.kind === "products" || it.kind === "products" || (it.children || []).length) return; (prev.children ||= []).push({ label: it.label, small: "", href: it.href, icon: "arrow" }); items.splice(i, 1); draw(); onCh(); };
  const unnest = (i, j) => { const kids = items[i].children; const [x] = kids.splice(j, 1); if (!kids.length) delete items[i].children; items.splice(i + 1, 0, { label: x.label, href: x.href }); draw(); onCh(); };
  function draw() {
    const ol = h("ol", { class: "mt__list" }, items.map((it, i) => {
      const prod = it.kind === "products", kids = it.children || [];
      const lbl = miniIn(it, "label", "Words in the menu"); lbl.addEventListener("input", onCh);
      const canNest = i > 0 && !prod && !kids.length && items[i - 1].kind !== "products";
      const sub = kids.length ? h("ol", { class: "mt__list mt__sub" }, kids.map((x, j) => {
        const l = miniIn(x, "label", "Words"), sm = miniIn(x, "small", "Small line under it"); l.oninput = sm.oninput = null;
        l.addEventListener("input", () => { x.label = reEnt(l.value); onCh(); }); sm.addEventListener("input", () => { x.small = reEnt(sm.value); onCh(); });
        const ic = h("button", { type: "button", class: "mt__ic", "aria-label": `Icon of “${strip(x.label)}”: change`, title: "Change icon", html: S.icons?.[x.icon || "arrow"] || "", onclick: (e) => { e.preventDefault(); iconDialog(x.icon || "arrow", (n) => { x.icon = n; draw(); onCh(); }); } });
        return h("li", { class: "mt__it" }, h("div", { class: "mt__line mt__line--sub" }, grip(strip(x.label)), ic, h("span", { class: "mt__two" }, l, sm), linkEd(x.href, (v) => { x.href = v; onCh(); }, `${strip(x.label)}: goes to`),
          h("span", { class: "mt__acts" }, mtBtn("outdent", "Move it to the menu bar", () => unnest(i, j)), mtBtn("trash", `Remove “${strip(x.label)}”`, () => { if (!confirm(`Remove "${strip(x.label)}"?`)) return; kids.splice(j, 1); if (!kids.length) delete it.children; draw(); onCh(); }, true))));
      })) : null;
      return h("li", { class: "mt__it" + (kids.length || prod ? " has-kids" : "") },
        h("div", { class: "mt__line" }, grip(strip(it.label)), lbl, linkEd(it.href, (v) => { it.href = v; onCh(); }, `${strip(it.label)}: goes to`),
          h("span", { class: "mt__acts" },
            canNest ? mtBtn("indent", `Put it in the drop-down of “${strip(items[i - 1].label)}”`, () => nest(i)) : null,
            prod ? null : mtBtn("plus", `Add a sub-link under “${strip(it.label)}”`, () => { (it.children ||= []).push({ label: "New link", small: "", href: "", icon: "arrow" }); draw(); onCh(); box.querySelectorAll(".mt__list > li")[i]?.querySelector(".mt__sub > li:last-child input")?.select(); }),
            mtBtn("trash", `Remove “${strip(it.label)}”`, () => { if (!confirm(kids.length ? `Remove "${strip(it.label)}" and its ${kids.length} sub-links?` : `Remove "${strip(it.label)}"?`)) return; items.splice(i, 1); draw(); onCh(); }, true))),
        prod ? h("p", { class: "mt__note" }, svg("grid"), `Its drop-down lists your ${(S.mods || []).filter((m) => !m.offline).length} online products by itself. `, h("a", { href: "#/products" }, "Change them in Products")) : null,
        sub);
    }));
    box.replaceChildren(ol, h("button", { type: "button", class: "rd__add", onclick: () => { items.push({ label: "New link", href: "" }); draw(); onCh(); box.querySelector(":scope > .mt__list > li:last-child input")?.select(); } }, svg("plus"), "Add a link to the menu bar"));
    reorder(ol, items, draw, onCh, { right: nest });
    [...ol.children].forEach((li, i) => reorder(li.querySelector(":scope > .mt__sub"), items[i].children, draw, onCh, { left: (j) => unnest(i, j) }));
  }
  draw();
  return box;
}

function panelsEd(items, onCh) {
  const box = h("div", { class: "adm-stack" });
  function draw() {
    const drops = items.filter((it) => it.kind === "products" || (it.children || []).length);
    box.replaceChildren(...(drops.length ? drops.map((it) => {
      const on = !!it.panel?.title;
      const fs = h("fieldset", { class: "adm-group" + (on ? "" : " is-off") },
        h("legend", { class: "adm-group__t" }, `Drop-down of “${strip(it.label)}”`),
        h("span", { class: "fsw pn-sw" }, h("small", {}, "Show the panel"), sw(on, (v) => { if (v) it.panel = { eyebrow: unEnt(it.label), title: unEnt(it.label), text: "", cta: "Learn more", href: it.href, ...(it._panel || {}) }; else { it._panel = it.panel; delete it.panel; } draw(); onCh(); }, `Show the panel of ${strip(it.label)}`)),
        on ? fieldsEd(it.panel, [{ k: "eyebrow", label: "Small word on top" }, { k: "title", label: "Title" }, { k: "text", label: "Line", type: "long" }, { k: "cta", label: "Link words" }, { k: "href", label: "Goes to", type: "link" }], onCh) : h("p", { class: "adm-help" }, "Off: the drop-down shows only its links."));
      return fs;
    }) : [emptyState("menus", "No drop-downs", "Give a menu link sub-links in Menu links and its drop-down shows up here.")]));
  }
  draw();
  return box;
}

function columnEd(arr, i, onCh) {
  const col = arr[i]; if (!col) return h("p", { class: "adm-empty" }, "This column is gone.");
  if (!Array.isArray(col[1])) col[1] = [];
  const o = { v: col[0] }, title = miniIn(o, "v", "Column title"); title.id = nid();
  title.addEventListener("input", () => { col[0] = o.v; onCh(); S.tabHook?.rename(i, title.value); });
  return h("div", { class: "adm-stack" },
    fieldWrap("Column title", title.id, title),
    fieldWrap("Links", null, linkListEd(col[1], onCh), { half: false, help: "Drag the dots to change the order. The same links are in Menus." }),
    h("p", { class: "qmini" }, h("button", { type: "button", class: "qrow__b is-bad", onclick: () => { if (confirm(`Remove the column "${strip(col[0])}" and its links?`)) S.tabHook?.remove(i); } }, svg("trash"), "Remove this column")));
}

async function viewMenus(qs) {
  if (!S.icons) S.icons = (await api("/icons")).icons;
  const keys = ["nav.menu", "footer.columns", "footer.legal", "footer.show"];
  const d = await api("/bundle/load", { method: "POST", body: { page: "menus", blocks: keys } });
  const B = {}; for (const k of keys) B[k] = clone(d.blocks[k]?.value);
  if (!B["nav.menu"] || !B["footer.columns"]) return shell("Menus", null, null, emptyState("menus", "The menus are not ready yet", "Publish the website once from the dashboard, then come back."));
  const bar = saveBar(async () => {
    const blocks = {}; for (const k of keys) if (JSON.stringify(B[k]) !== JSON.stringify(d.blocks[k].value)) blocks[k] = B[k];
    await api("/bundle", { method: "PUT", body: { page: "menus", name: "Menus", mode: "publish", blocks } });
    for (const k of keys) d.blocks[k].value = clone(B[k]);
    S.foot = clone(B["footer.columns"]);
  });
  let cur = qs?.get("m") || "header";
  const listEl = h("nav", { class: "mn__list", "aria-label": "Menus" });
  const pane = h("section", { class: "adm-card mn__pane", "aria-live": "polite" });
  const menus = () => [
    { id: "header", name: "Header menu", ic: "top", n: B["nav.menu"].items.length + B["nav.menu"].items.reduce((a, x) => a + (x.children || []).length, 0), used: ["Menu bar on every page", "Phone menu"], open: ["Open the header builder", "#/edit/header?tab=menu"] },
    ...B["footer.columns"].map(([t, links], i) => ({ id: "col-" + i, name: strip(t) || `Column ${i + 1}`, ic: "bottom", n: (links || []).length, used: [`Footer, column ${i + 1}`], open: ["Open the footer builder", "#/edit/footer?tab=col-" + i] })),
    { id: "legal", name: "Legal links", ic: "bottom", n: B["footer.legal"].length, used: ["Last line of the footer" + (B["footer.show"]?.legal === false ? " (switched off)" : "")], open: ["Open the footer builder", "#/edit/footer?tab=last"] }];
  const onCh = () => { bar.dirty(); drawList(); };
  function drawList() {
    listEl.replaceChildren(h("p", { class: "mn__h" }, "Menus"),
      ...menus().map((m) => h("button", { type: "button", class: "mn__it", "aria-current": m.id === cur ? "true" : null, onclick: () => { cur = m.id; drawList(); drawPane(); } }, svg(m.ic), h("span", {}, h("b", {}, m.name), h("small", {}, `${m.n} link${m.n === 1 ? "" : "s"}`)))),
      h("button", { type: "button", class: "rd__add mn__add", onclick: () => { B["footer.columns"].push(["New column", []]); cur = "col-" + (B["footer.columns"].length - 1); onCh(); drawPane(); pane.querySelector("input")?.select(); } }, svg("plus"), "Add a footer column"));
  }
  function drawPane() {
    const all = menus(), m = all.find((x) => x.id === cur) || all[0]; cur = m.id;
    let body;
    if (m.id === "header") body = [h("p", { class: "adm-tababout" }, "Left to right as in the menu bar. A link with sub-links opens a drop-down; the → button (or the right arrow key on the dots) tucks a link into the drop-down before it."), menuTreeEd(B["nav.menu"].items, onCh)];
    else if (m.id === "legal") body = [linkListEd(B["footer.legal"], onCh)];
    else {
      const i = +m.id.slice(4), col = B["footer.columns"][i];
      if (!Array.isArray(col[1])) col[1] = [];
      const o = { v: col[0] }, t = miniIn(o, "v", "Column title"); t.id = nid();
      t.addEventListener("input", () => { col[0] = o.v; onCh(); pane.querySelector(".mn__head h2").textContent = t.value || `Column ${i + 1}`; });
      body = [fieldWrap("Column title", t.id, t), fieldWrap("Links", null, linkListEd(col[1], onCh), { half: false }),
        h("p", { class: "qmini" }, h("button", { type: "button", class: "qrow__b is-bad", onclick: () => { if (!confirm(`Remove the column "${strip(col[0])}" and its links?`)) return; B["footer.columns"].splice(i, 1); cur = "header"; onCh(); drawPane(); } }, svg("trash"), "Remove this column"))];
    }
    pane.replaceChildren(h("div", { class: "mn__head" }, h("h2", { class: "adm-h2" }, m.name), h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: m.open[1] }, svg("eye"), m.open[0])),
      h("div", { class: "mn__used" }, h("small", {}, "Used in"), m.used.map((u) => h("span", { class: "adm-pill" }, u))), ...body);
  }
  drawList(); drawPane();
  shell("Menus", "Every list of links on the website, in one place", null,
    whatIs("menus", "The header menu, each footer column and the legal links. Change the words, choose where each link goes from the list of pages, and drag the dots to change the order. Publishing updates every page.", { pill: `${menus().length} menus` }),
    h("div", { class: "mn" }, listEl, pane), bar.el);
}

// entity text (Mission &amp; vision) is shown as typed and stored back with & written safely
const unEnt = (s) => { const t = document.createElement("textarea"); t.innerHTML = String(s ?? ""); return t.value; };
const reEnt = (s) => String(s).replace(/&(?![a-z]+;|#\d+;)/gi, "&amp;").replace(/</g, "&lt;");

/* ---------------- products ---------------- */
// the small cards beside a product: icon, address, where it shows

/* ---------------- link lists and the menu tree ---------------- */
// drag the dots to move a row, or use the arrow keys on them (right and left nest and un-nest where that is possible)
const mtBtn = (ic, label, fn, bad) => h("button", { type: "button", class: "mt__b" + (bad ? " is-bad" : ""), "aria-label": label, title: label, onclick: (e) => { e.preventDefault(); fn(); } }, svg(ic));
// [[words, address], …]: a footer column or the legal links
// the header: links in the bar; a link with sub-links opens a drop-down
// the panel beside the links when a drop-down opens

/* ---------------- Menus: every list of links in one place ---------------- */

/* ---------------- the page editor ---------------- */

/* ---------------- header & footer builders: the live picture ---------------- */
// The real page, built on the server with the unsaved edits, in a browser frame. Each part has an outline and a
// pencil label; clicking a part opens its tab. The picture follows every change after a short pause.


Object.assign(ICONS, {
  eyeoff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.6 8.6 2 12 2 12s4 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/></svg>',
  indent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M10 12h10M10 18h10M4 10l3 2-3 2"/></svg>',
  outdent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M10 12h10M10 18h10M7 10l-3 2 3 2"/></svg>',
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></svg>',
  building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h2a2 2 0 0 1 2 2v10M3 21h18M8 7h4M8 11h4M8 15h4"/></svg>',
  robot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 14h.01M15 14h.01M2 13v3M22 13v3"/></svg>'
});

function seoDefaults(x = {}) {
  return { index: x.index !== false, sitemap: x.sitemap !== false, llms: x.llms !== false, bots: { ...(x.bots || {}) }, ld: { ...(x.ld || {}) }, business: { sameAs: [], ...(x.business || {}) }, robotsExtra: x.robotsExtra || "", llmsExtra: x.llmsExtra || "" };
}

function robotsText(seo) {
  const named = AI_BOTS.filter((b) => b[3]).map((b) => b[0]);
  return `User-agent: *\n${seo.index ? "Allow: /" : "Disallow: /"}\n\n# AI / answer-engine crawlers are welcome\n${named.map((b) => `User-agent: ${b}\n${seo.bots[b] === false ? "Disallow" : "Allow"}: /`).join("\n")}\n\n` +
    AI_BOTS.filter((b) => !b[3] && seo.bots[b[0]] === false).map((b) => `User-agent: ${b[0]}\nDisallow: /\n\n`).join("") +
    (seo.robotsExtra.trim() ? seo.robotsExtra.trim() + "\n\n" : "") + (seo.sitemap ? "Sitemap: https://sublimehr.com/sitemap.xml\n" : "");
}

async function viewSeoEngines() {
  await settingsPage(({ seo, bar }) => {
    const pre = codeBox(robotsText(seo));
    const warn = h("p", { class: "adm-note adm-note--bad", hidden: seo.index }, svg("info"), "Search engines are told to stay away. Google will drop every page within days. Switch it back on as soon as the website is ready.");
    const ch = () => { pre.textContent = robotsText(seo); warn.hidden = seo.index; bar.dirty(); };
    const extra = h("textarea", { class: "adm-ta", rows: 3, placeholder: "User-agent: SomeBot\nDisallow: /", "aria-label": "Extra lines for robots.txt" });
    extra.value = seo.robotsExtra; extra.oninput = () => { seo.robotsExtra = extra.value; ch(); };
    shell("Search engines", "Let Google and Bing in, and tell them where every page is", null,
      whatIs("globe", "Search engines read two files before anything else: robots.txt (where they may go) and the sitemap (every page to look at). Both are written for you; here you decide what they say.", { link: ["Open Google Search Console", "https://search.google.com/search-console"], pill: seo.index ? "Open to search engines" : "Hidden from search engines", tone: seo.index ? "good" : "bad" }),
      warn,
      stCard("Who may visit", null,
        stRow("Show the website in search engines", "On for a live website. Off adds “noindex” to every page and blocks every crawler.", sw(seo.index, (v) => { seo.index = v; ch(); }, "Show the website in search engines"), { chip: [openChip("/robots.txt")] }),
        stRow("Sitemap", "A list of every page at sublimehr.com/sitemap.xml, made again each time you publish. Pages marked “Hide from Google” and offline products are left out.", sw(seo.sitemap, (v) => { seo.sitemap = v; ch(); }, "Make a sitemap"), { chip: [openChip("/sitemap.xml")] })),
      stCard("robots.txt", "What crawlers read first. Built from the switches here and on AI & answer engines.",
        stRow("Extra lines", "For a rule a developer gave you. Leave empty if unsure.", extra, { full: true }),
        h("div", { class: "st-row st-row--full" }, h("div", { class: "st-row__t" }, h("b", {}, "The file after you save")), pre)),
      bar.el);
  });
}

async function viewSeoBusiness() {
  await settingsPage(({ seo, bar }) => {
    const b = seo.business;
    const pre = codeBox("");
    const json = () => { const o = { "@type": "Organization", name: "SublimeHR" }; if (b.legalName) o.legalName = b.legalName; if (b.email) o.email = b.email; if (b.phone) o.telephone = b.phone; if (b.street || b.city || b.country) o.address = { "@type": "PostalAddress", ...(b.street && { streetAddress: b.street }), ...(b.city && { addressLocality: b.city }), ...(b.region && { addressRegion: b.region }), ...(b.postal && { postalCode: b.postal }), ...(b.country && { addressCountry: b.country }) }; if ((b.sameAs || []).length) o.sameAs = b.sameAs; pre.textContent = JSON.stringify(o, null, 2); };
    const inp = (k, ph, label) => { const i = h("input", { class: "adm-in", placeholder: ph, "aria-label": label }); i.value = b[k] || ""; i.oninput = () => { b[k] = i.value; json(); bar.dirty(); }; return i; };
    const same = h("textarea", { class: "adm-ta", rows: 4, placeholder: "https://www.linkedin.com/company/…\nhttps://www.facebook.com/…", "aria-label": "Profiles elsewhere" });
    same.value = (b.sameAs || []).join("\n"); same.oninput = () => { b.sameAs = same.value.split("\n").map((s) => s.trim()).filter(Boolean); json(); bar.dirty(); };
    json();
    const n = ["legalName", "email", "phone", "street", "city", "country"].filter((k) => b[k]).length;
    shell("Business details", "Who is behind the website, for Google's company panel", null,
      whatIs("building", "Google shows a panel about a company next to its results: name, address, phone and profiles. These details are sent with every page in a form Google reads. Leave a field empty to leave it out.", { pill: n ? `${n} of 6 filled in` : "Nothing filled in yet", tone: n >= 4 ? "good" : "ok" }),
      stCard("Company", null,
        stRow("Registered name", "The legal name, if it differs from SublimeHR.", inp("legalName", "Sublimity Software Pvt. Ltd.", "Registered name")),
        stRow("Email", "A public address for customers.", inp("email", "hello@sublimehr.com", "Email")),
        stRow("Phone for Google", "Leave empty to use the phone from Company details.", inp("phone", "+91-…", "Phone"))),
      stCard("Address", "Where the company is registered.",
        stRow("Street", null, inp("street", "Street and number", "Street")),
        stRow("City", null, inp("city", "Jaipur", "City")),
        stRow("State", null, inp("region", "Rajasthan", "State")),
        stRow("PIN code", null, inp("postal", "302001", "PIN code")),
        stRow("Country", "Two letters, like IN.", inp("country", "IN", "Country"))),
      stCard("Profiles elsewhere", "Google links these to the company.",
        stRow("Profile addresses", "One per line: LinkedIn, Facebook, Instagram, YouTube…", same, { full: true }),
        h("div", { class: "st-row st-row--full" }, h("div", { class: "st-row__t" }, h("b", {}, "What Google receives")), pre)),
      bar.el);
  });
}

async function viewSeoSchema() {
  await settingsPage(({ seo, bar }) => {
    const rows = [
      ["org", "Company (Organization)", "Name, logo, phone and the details from Business details. Every page."],
      ["website", "Website (WebSite)", "The site name Google shows above results. Every page."],
      ["software", "Software (SoftwareApplication)", "SublimeHR as an app, with its plans and prices. Home and Features."],
      ["faq", "Questions (FAQPage)", "Questions and answers Google can show under a result. FAQ and every product page."],
      ["crumbs", "Breadcrumbs (BreadcrumbList)", "The Home › Page trail Google shows instead of the address. Inner pages."],
      ["service", "Products (Service)", "Each product as a service SublimeHR offers. Every product page."]];
    const on = () => rows.filter(([k]) => seo.ld[k] !== false).length;
    const pill = h("span");
    shell("Structured data", "Facts about the website that Google reads directly", null,
      whatIs("code", "Besides the words people read, each page carries small labelled facts for Google: who the company is, what the questions are, where the page sits. They can earn richer results. Leave them all on unless a developer asks otherwise.", { link: ["Test a page in Google's Rich Results Test", "https://search.google.com/test/rich-results?url=https%3A%2F%2Fsublimehr.com%2F"], pill: `${on()} of ${rows.length} on` }),
      stCard("Kinds of data", null, ...rows.map(([k, name, text]) => stRow(name, text, sw(seo.ld[k] !== false, (v) => { seo.ld[k] = v; bar.dirty(); }, name)))),
      bar.el);
  });
}

async function viewSeoAi() {
  await settingsPage(({ seo, bar }) => {
    const extra = h("textarea", { class: "adm-ta", rows: 4, placeholder: "## Contact\n- Sales: …", "aria-label": "Extra lines for llms.txt" });
    extra.value = seo.llmsExtra; extra.oninput = () => { seo.llmsExtra = extra.value; bar.dirty(); };
    const allowed = AI_BOTS.filter(([k]) => seo.bots[k] !== false).length;
    shell("AI & answer engines", "How ChatGPT, Claude, Perplexity and Gemini read the website", null,
      whatIs("spark", "AI assistants answer questions with what they read on websites. llms.txt is a short summary of SublimeHR written for them, and each AI crawler can be let in or kept out.", { link: ["Open llms.txt", "/llms.txt"], pill: `${allowed} of ${AI_BOTS.length} crawlers allowed`, tone: allowed ? "good" : "ok" }),
      stCard("Summary for AI", null,
        stRow("llms.txt", "A plain summary of the products, pages and FAQs, made again each time you publish.", sw(seo.llms, (v) => { seo.llms = v; bar.dirty(); }, "Make llms.txt"), { chip: [openChip("/llms.txt")] }),
        stRow("Extra lines at the end", "Anything else AI assistants should know, in plain sentences.", extra, { full: true })),
      stCard("AI crawlers", "Off writes a “Disallow” for that crawler in robots.txt.",
        ...AI_BOTS.map(([k, who, text]) => stRow(k, `${who}. ${text}`, sw(seo.bots[k] !== false, (v) => { seo.bots[k] = v; bar.dirty(); }, "Allow " + k)))),
      bar.el);
  });
}

async function viewSeoMore() {
  await settingsPage(({ seo, bar }) => {
    shell("More settings", "Files Google reads, and starting over", null,
      whatIs("gear", "The files below are written again each time you publish. Open them to see what search engines and AI assistants get.", { pill: "Written on every publish" }),
      stCard("Files", null,
        stRow("sitemap.xml", "Every page for search engines.", openChip("/sitemap.xml")),
        stRow("robots.txt", "Where crawlers may go.", openChip("/robots.txt")),
        stRow("llms.txt", "The summary for AI assistants.", openChip("/llms.txt"))),
      stCard("Website address", null,
        stRow("Main address", "Used in every link Google receives. Change it in Company details.", h("a", { class: "adm-btn adm-btn--ghost adm-btn--sm", href: "#/edit/company" }, svg("edit"), "Company details"))),
      stCard("Start over", null,
        stRow("Google & SEO switches back to the original", "Search engines, Structured data and AI & answer engines go back to all on, and the extra lines are emptied. Business details, codes and redirections stay.", h("button", { type: "button", class: "adm-btn adm-btn--ghost adm-btn--sm is-bad", onclick: async () => {
          if (!confirm("Put the Google & SEO switches back to the original and publish?")) return;
          Object.assign(seo, seoDefaults({ business: seo.business })); bar.dirty(); await S.save?.();
        } }, svg("undo"), "Back to the original"))),
      bar.el);
  });
}

const AI_BOTS = [
  ["GPTBot", "OpenAI", "Reads pages to train ChatGPT.", true], ["OAI-SearchBot", "OpenAI", "Finds pages for ChatGPT search answers."],
  ["ClaudeBot", "Anthropic", "Reads pages to train Claude.", true], ["Claude-SearchBot", "Anthropic", "Finds pages for Claude's search answers."],
  ["PerplexityBot", "Perplexity", "Finds pages for Perplexity answers.", true], ["Google-Extended", "Google", "Lets Gemini learn from the pages. Google Search is not affected.", true],
  ["Applebot-Extended", "Apple", "Lets Apple Intelligence learn from the pages."], ["CCBot", "Common Crawl", "An open copy of the web many AI tools learn from."],
  ["Bytespider", "ByteDance", "TikTok's AI crawler."], ["meta-externalagent", "Meta", "Meta AI's crawler."]];
// the robots.txt the build writes, so the screen shows exactly what search engines will read
const codeBox = (text) => h("pre", { class: "st-code" }, text);


// The login is an employee badge on a lanyard: the person on it watches the pointer, covers the eyes while a
// password is typed, and the badge is stamped "Clocked in" (or "Not on the roster") when the form is sent.
const hm = (d = new Date()) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });


/* ---------------- router ---------------- */
async function route() {
  if (!S.me) return location.hash.startsWith("#/reset") ? renderReset() : renderLogin();
  const [path, query = ""] = location.hash.slice(1).split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  const qs = new URLSearchParams(query);
  document.querySelectorAll("dialog.adm-dlg").forEach((d) => d.remove()); // a window belongs to the page it was opened on
  S.save = null; closeMenus();
  try {
    await loadMods();
    if (!parts.length) await viewDashboard();
    else if (parts[0] === "pages") await viewPages();
    else if (parts[0] === "modules" || parts[0] === "products") await viewProducts();
    else if (parts[0] === "menus") await viewMenus(qs);
    else if (parts[0] === "edit") await viewEdit(parts[1], qs.get("tab"));
    else if (parts[0] === "page") location.replace("#/pages");
    else if (parts[0] === "block") { const p = placeOf(parts[1], "block"); if (p) location.replace(editHref(p.s, p.t.id)); else await viewBlock(parts[1]); }
    else if (parts[0] === "seo") { const sc = parts[1] && screenForPath(parts[1]); if (sc) location.replace(editHref(sc, "seo")); else await viewSeo(); }
    else if (parts[0] === "enquiries") await viewEnquiries(query);
    else if (parts[0] === "media") await viewMedia();
    else if (parts[0] === "settings") await viewSettingsHub();
    else if (parts[0] === "google-codes" || parts[0] === "seo-verify") await viewVerify();
    else if (parts[0] === "seo-tracking") await viewTracking();
    else if (parts[0] === "seo-engines") await viewSeoEngines();
    else if (parts[0] === "seo-business") await viewSeoBusiness();
    else if (parts[0] === "seo-schema") await viewSeoSchema();
    else if (parts[0] === "seo-ai") await viewSeoAi();
    else if (parts[0] === "seo-more") await viewSeoMore();
    else if (parts[0] === "trash") await viewTrash();
    else if (parts[0] === "redirects") await viewRedirects(qs);
    else if (parts[0] === "users") await viewUsers(qs);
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
  if (!S.me) return location.hash.startsWith("#/reset") ? renderReset() : renderLogin();
  try { newCount = ((await api("/enquiries?status=new")).total) || 0; } catch { /* ignore */ }
  lastHash = location.hash; route();
}
boot();
