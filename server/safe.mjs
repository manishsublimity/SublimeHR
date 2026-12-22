// Safety helpers shared by the server: async route wrapper, the check on what an editor may write, CSV cells.
import { col } from "./db.mjs";

// Express 4 does not catch a rejected async handler; without this one bad request would stop the whole server
export const wrap = (fn) => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);

/* ---------------- what an editor may write ----------------
   Page texts may hold simple HTML (bold, links, line breaks). Editors can use the tags below; a tag that is already
   on the site word for word (an icon drawing, for example) may stay. Anything else could run a script for every
   visitor or for an admin, so it is refused. Admins are not limited: they can add code in Tracking & ads anyway. */
const TAG = "(?:b|strong|em|i|u|s|br|hr|span|small|sup|sub|a|p|ul|ol|li|mark|code|div|h2|h3|h4)";
const ATTR = `\\s+(?:class|href|target|rel|title|lang|dir|aria-hidden|aria-label)="[^"<>]*"`;
const PLAIN = new RegExp(`^<(?:/${TAG}\\s*|${TAG}(?:${ATTR})*\\s*/?)>$`, "i");
const ANY = /<[a-z!/?][^>]*>?/gi;
const NAMED = { colon: ":", tab: "", newline: "", quot: '"', apos: "'", lt: "<", gt: ">", amp: "&" };
const decode = (s) => s.replace(/&#x([0-9a-f]+);?/gi, (m, h) => String.fromCodePoint(Math.min(parseInt(h, 16) || 32, 0x10ffff))).replace(/&#(\d+);?/g, (m, d) => String.fromCodePoint(Math.min(+d || 32, 0x10ffff))).replace(/&(\w+);/g, (m, n) => NAMED[n.toLowerCase()] ?? m);
const strings = function* (v) {
  if (typeof v === "string") yield v;
  else if (Array.isArray(v)) for (const x of v) yield* strings(x);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { yield k; yield* strings(x); }
};
export function unsafeText(s, known = new Set()) {
  for (const [tag] of s.matchAll(ANY)) if (!PLAIN.test(tag) && !known.has(tag)) return true;
  const flat = decode(decode(s)).replace(/[\u0000-\u0020\u007f-\u00a0\u200b-\u200f\u2028\u2029]+/g, "");
  if (/(?:javascript|vbscript):|data:text\/html/i.test(flat)) return true;
  // text that tries to leave an attribute: a quote and then onclick=, onerror= …
  const bare = s.replace(ANY, " ");
  return /["'`][^]*?[\s"'/]on[a-z]{3,}\s*=/i.test(" " + bare);
}
export const editorGuard = wrap(async (req, res, next) => {
  if (req.user?.role === "admin" || !["POST", "PUT", "PATCH"].includes(req.method) || !req.body || Buffer.isBuffer(req.body)) return next();
  if (/^\/(?:me\/password|enquiries|bundle\/(?:load|history))/.test(req.path)) return next();
  const list = [...strings(req.body)];
  if (!list.some((s) => unsafeText(s))) return next();
  const known = new Set();
  for (const d of await col("content").find({}, { projection: { value: 1, default: 1 } }).toArray()) for (const s of strings([d.value, d.default])) for (const [tag] of s.matchAll(ANY)) known.add(tag);
  const bad = list.find((s) => unsafeText(s, known));
  if (!bad) return next();
  res.status(400).json({ ok: false, error: `This text holds code an editor cannot add: “${bad.slice(0, 60)}”. Simple bold, links and line breaks are fine. Ask an admin for anything else.` });
});

/* ---------------- CSV ----------------
   Excel runs a cell that starts with = + - @ as a formula. Visitors write these cells, so such a cell gets an
   apostrophe in front; plain phone numbers like +91 98765 43210 stay as they are. */
export function csvCell(v) {
  let s = String(v instanceof Date ? v.toISOString() : v ?? "");
  if (/^\s*[=+\-@\t\r]/.test(s) && !/^[+-]?[\d\s()]+(?:-\d+)*$/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

/* ---------------- headers ---------------- */
const SITE_CSP = "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'";
const ADMIN_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self'; frame-src 'self'; " + SITE_CSP;
export function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  const admin = /^\/admin(?:\/|$)/i.test(req.path);
  res.setHeader("Content-Security-Policy", admin ? ADMIN_CSP : SITE_CSP);
  if (req.secure) res.setHeader("Strict-Transport-Security", "max-age=31536000");
  if (admin) { res.setHeader("X-Robots-Tag", "noindex, nofollow"); res.setHeader("Cache-Control", "no-store"); }
  next();
}

/* ---------------- at most N per hour for one key ---------------- */
export function hourly(max) {
  const seen = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, l] of seen) if (!l.some((t) => now - t < 3600e3)) seen.delete(k); }, 600e3).unref();
  return (key) => {
    const now = Date.now(), l = (seen.get(key) || []).filter((t) => now - t < 3600e3);
    if (l.length >= max) return false;
    l.push(now); seen.set(key, l); return true;
  };
}
