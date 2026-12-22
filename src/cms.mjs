// CMS runtime. The build loads the content saved in MongoDB (see server/store.mjs) into this module first,
// then imports the templates. Every editable value in the templates goes through one of these helpers:
//   c(key, default, meta)  a structured block (lists, cards, tables): returns the saved value or the default
//   t(key, default)        one piece of text or HTML inside a section
//   seo(path, title, desc) the Google title, description, robots and share image of a page
//   headExtra()            verification tags and analytics from the Google settings
// Each call is also recorded, so the admin panel knows every editable field, its page and its default.
// With nothing saved, every helper returns the default, so the built HTML is exactly what the code wrote.

const state = { collections: {}, texts: {}, seo: {}, settings: {} };
const reg = { collections: {}, texts: {}, pages: {} };
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

export function setCms(snap = {}) {
  state.collections = snap.collections || {};
  state.texts = snap.texts || {};
  state.seo = snap.seo || {};
  state.settings = snap.settings || {};
}

export function c(key, def, meta = {}) {
  if (!reg.collections[key]) reg.collections[key] = { key, default: clone(def), ...meta };
  return key in state.collections ? clone(state.collections[key]) : def;
}

let order = 0;
export function t(key, def) {
  if (!reg.texts[key]) reg.texts[key] = { key, default: def, order: order++ };
  return key in state.texts ? state.texts[key] : def;
}

// Text with placeholders, shared by many pages: tf("module.scen.title", "Where {name} shines.", { name })
export function tf(key, def, vars = {}) {
  if (!reg.texts[key]) reg.texts[key] = { key, default: def, order: order++, vars: Object.keys(vars) };
  const v = key in state.texts ? state.texts[key] : def;
  return String(v).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

// Text that sits inside an HTML attribute (a tooltip, a placeholder): plain text, escaped when it was edited.
export function ta(key, def) {
  if (!reg.texts[key]) reg.texts[key] = { key, default: def, order: order++, plain: true };
  if (!(key in state.texts)) return def;
  return String(state.texts[key]).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function seo(path, title, description) {
  if (!reg.pages[path]) reg.pages[path] = { path, title, description };
  const o = state.seo[path] || {};
  const S = {
    title: o.title || title,
    description: o.description || description,
    noindex: !!o.noindex,
    ogImage: o.ogImage || "",
    canonical: o.canonical || "",
    // robots: the page's own value unless a rule was set in the panel
    robots(def) {
      if (!o.nofollow && !o.nosnippet && !o.noimageindex && !o.noarchive) return def;
      // a page that is noindex by itself (404, previews) stays noindex whatever the panel says
      const hide = S.noindex || /\bnoindex\b/.test(def), nofollow = o.nofollow || /\bnofollow\b/.test(def);
      const r = [hide ? "noindex" : "index", nofollow ? "nofollow" : "follow"];
      if (o.nosnippet) r.push("nosnippet"); if (o.noimageindex) r.push("noimageindex"); if (o.noarchive) r.push("noarchive");
      if (!hide && !o.nosnippet) r.push("max-image-preview:large", "max-snippet:-1");
      return r.join(", ");
    },
    // share cards for Facebook, WhatsApp, LinkedIn and X; empty when "no preview" is ticked
    social({ url, image, title: t0 = S.title, description: d0 = S.description, esc: e0 }) {
      if (o.nopreview) return "";
      const e = e0 || ((s) => String(s).replace(/&(?!amp;|quot;|lt;|gt;|#\d+;)/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;"));
      // a picture from the panel is stored as /uploads/name.png; share cards need the full address
      const full = (u) => (u && u.startsWith("/") ? new URL(url).origin + u : u);
      const ot = o.ogTitle || t0, od = o.ogDescription || d0, oi = full(o.ogImage) || image;
      return `<meta property="og:type" content="website">
<meta property="og:site_name" content="SublimeHR">
<meta property="og:title" content="${e(ot)}">
<meta property="og:description" content="${e(od)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${oi}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${e(o.twTitle || ot)}">
<meta name="twitter:description" content="${e(o.twDescription || od)}">
<meta name="twitter:image" content="${full(o.twImage) || oi}">`;
    },
    keywords: o.keywords ? `\n<meta name="keywords" content="${escA(o.keywords)}">` : ""
  };
  return S;
}

const V = Date.now().toString(36);
const escA = (s = "") => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
export function headExtra() {
  const s = state.settings || {};
  const out = [];
  if (s.googleVerify) out.push(`<meta name="google-site-verification" content="${escA(s.googleVerify)}">`);
  if (s.bingVerify) out.push(`<meta name="msvalidate.01" content="${escA(s.bingVerify)}">`);
  // Google Analytics, the Meta Pixel and scripts from "Extra code" wait for the cookie notice (static/assets/js/consent.js).
  // The words are read even when no tool is on, so the panel always knows them.
  const ck = {
    title: t("legal.cookieTitle", "Cookies, your choice"),
    text: t("legal.cookieText", "We use analytics and advertising cookies to see which pages help and which ads work. The site works fully without them."),
    link: t("legal.cookieLink", "Privacy Policy"),
    yes: t("legal.cookieYes", "Accept"),
    no: t("legal.cookieNo", "Reject"),
    settings: t("legal.cookieSettings", "Cookie settings")
  };
  if (/^G-[A-Z0-9]+$/i.test(s.ga4 || "")) ck.ga4 = s.ga4;
  if (/^\d{10,20}$/.test(s.metaPixel || "")) ck.pixel = s.metaPixel;
  if (s.headCode) {
    // <meta> tags (site checks) do not track anybody: they stay in the page. Everything else waits.
    const rest = String(s.headCode).replace(/<!--[^]*?-->|<(script|noscript|style)\b[^]*?<\/\1\s*>|<meta\b[^>]*>/gi, (m) => { if (!/^<meta\b/i.test(m)) return m; out.push(m); return ""; }).trim();
    if (rest) ck.head = rest;
  }
  if (ck.ga4 || ck.pixel || ck.head) out.push(`<link rel="stylesheet" href="/assets/css/consent.css?v=${V}">
<script type="application/json" id="ck-cfg">${JSON.stringify(ck).replace(/</g, "\\u003c")}</script>
<script src="/assets/js/consent.js?v=${V}" defer></script>`);
  return out.length ? "\n" + out.join("\n") : "";
}

export const settings = () => state.settings || {};
export const registry = () => reg;
