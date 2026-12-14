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
  return {
    title: o.title || title,
    description: o.description || description,
    noindex: !!o.noindex,
    ogImage: o.ogImage || "",
    canonical: o.canonical || ""
  };
}

const escA = (s = "") => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
export function headExtra() {
  const s = state.settings || {};
  const out = [];
  if (s.googleVerify) out.push(`<meta name="google-site-verification" content="${escA(s.googleVerify)}">`);
  if (s.bingVerify) out.push(`<meta name="msvalidate.01" content="${escA(s.bingVerify)}">`);
  if (/^G-[A-Z0-9]+$/i.test(s.ga4 || "")) out.push(`<script async src="https://www.googletagmanager.com/gtag/js?id=${s.ga4}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${s.ga4}")</script>`);
  if (s.headCode) out.push(s.headCode);
  return out.length ? "\n" + out.join("\n") : "";
}

export const settings = () => state.settings || {};
export const registry = () => reg;
