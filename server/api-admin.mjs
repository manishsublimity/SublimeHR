// Admin JSON API (mounted at /admin/api). Every route needs a signed-in user; users and settings need an admin.
import express from "express";
import { ObjectId } from "mongodb";
import { Readable } from "node:stream";
import { rm } from "node:fs/promises";
import { randomBytes, createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { basename } from "node:path";

const UPLOADS = fileURLToPath(new URL("../dist/uploads/", import.meta.url));
import { col, media, TEXT_GROUPS } from "./db.mjs";
import { requireUser, requireAdmin, checkPassword, hashPassword, passwordProblem, setSession, clearSession, lockedFor, noteFail, noteOk, publicUser } from "./auth.mjs";
import { rebuild, buildStatus } from "./builder.mjs";
import { spawn } from "node:child_process";
import { wrap, editorGuard, csvCell } from "./safe.mjs";
const ROOT = fileURLToPath(new URL("..", import.meta.url));

const r = express.Router();
r.use(express.json({ limit: "4mb" }));
const by = (req) => req.user?.username || "system";
const log = (req, action, target, detail = "") => col("activity").insertOne({ at: new Date(), by: by(req), action, target, detail: String(detail).slice(0, 300) });
const KEEP = 25;

async function keepRevision(ref, value, user) {
  await col("revisions").insertOne({ ref, value, at: new Date(), by: user });
  const old = await col("revisions").find({ ref }).sort({ at: -1 }).skip(KEEP).project({ _id: 1 }).toArray();
  if (old.length) await col("revisions").deleteMany({ _id: { $in: old.map((o) => o._id) } });
}
const publish = async (res, extra = {}) => { const b = await rebuild(); res.json({ ok: b.ok, build: b, ...(b.ok ? {} : { error: "Saved, but the new version could not be built. Visitors still see the last good version. Use History to undo this change." }), ...extra }); };

// ---------------- session ----------------
r.post("/login", wrap(async (req, res) => {
  const ip = req.ip, wait = lockedFor(ip);
  if (wait) return res.status(429).json({ ok: false, error: `Too many attempts. Try again in ${Math.ceil(wait / 60000)} minutes.` });
  const username = String(req.body.username || "").trim().toLowerCase();
  const user = await col("users").findOne({ username, disabled: { $ne: true } });
  if (!checkPassword(req.body.password, user)) { noteFail(ip); return res.status(401).json({ ok: false, error: "Wrong username or password." }); }
  noteOk(ip);
  await col("users").updateOne({ _id: user._id }, { $set: { lastLogin: new Date() } });
  setSession(req, res, user);
  await col("activity").insertOne({ at: new Date(), by: user.username, action: "signed in", target: "", detail: "" });
  res.json({ ok: true, user: publicUser(user) });
}));
r.post("/logout", (req, res) => { clearSession(res); res.json({ ok: true }); });

// forgot password: the request waits in the admins' bell; an admin sends a reset link from Users
const sha = (x) => createHash("sha256").update(String(x)).digest("hex");
r.post("/forgot", wrap(async (req, res) => {
  const ip = req.ip, wait = lockedFor(ip);
  if (wait) return res.status(429).json({ ok: false, error: `Too many attempts. Try again in ${Math.ceil(wait / 60000)} minutes.` });
  noteFail(ip); // counts towards the same limit as wrong passwords
  const username = String(req.body.username || "").trim().toLowerCase().slice(0, 60);
  const user = username && (await col("users").findOne({ username, disabled: { $ne: true } }));
  if (user) await col("resetRequests").updateOne({ _id: user.username }, { $set: { at: new Date(), name: user.name || user.username } }, { upsert: true });
  res.json({ ok: true });
}));
r.post("/reset", wrap(async (req, res) => {
  const token = String(req.body.token || "");
  const user = token.length > 20 && (await col("users").findOne({ resetHash: sha(token), resetExp: { $gt: new Date() } }));
  if (!user) return res.status(400).json({ ok: false, error: "This link has expired or was already used. Ask an admin for a new one." });
  const bad = passwordProblem(req.body.password); if (bad) return res.status(400).json({ ok: false, error: bad });
  await col("users").updateOne({ _id: user._id }, { $set: hashPassword(req.body.password), $unset: { resetHash: "", resetExp: "" }, $inc: { tokenVersion: 1 } });
  await col("resetRequests").deleteOne({ _id: user.username });
  await col("activity").insertOne({ at: new Date(), by: user.username, action: "set a new password", target: "account", detail: "" });
  res.json({ ok: true });
}));

r.use(wrap(requireUser));
r.use(editorGuard); // editors cannot put scripts into page texts
r.get("/me", (req, res) => res.json({ ok: true, user: publicUser(req.user), groups: TEXT_GROUPS }));
// the bell: unread enquiries, drafts waiting and (for admins) people who forgot their password
r.get("/notices", wrap(async (req, res) => {
  const [enq, unread, drafts, resets] = await Promise.all([
    col("enquiries").find({ status: "new" }).sort({ createdAt: -1 }).limit(5).project({ ref: 1, name: 1, company: 1, formName: 1, createdAt: 1 }).toArray(),
    col("enquiries").countDocuments({ status: "new" }),
    col("drafts").find().project({ name: 1, at: 1, by: 1 }).toArray(),
    req.user.role === "admin" ? col("resetRequests").find().toArray() : []
  ]);
  res.json({ ok: true, enquiries: enq, unread, drafts, resets });
}));
r.put("/me/password", wrap(async (req, res) => {
  if (!checkPassword(req.body.current, req.user)) return res.status(400).json({ ok: false, error: "The current password is not right." });
  const bad = passwordProblem(req.body.password); if (bad) return res.status(400).json({ ok: false, error: bad });
  await col("users").updateOne({ _id: req.user._id }, { $set: hashPassword(req.body.password), $inc: { tokenVersion: 1 } });
  const u = await col("users").findOne({ _id: req.user._id });
  setSession(req, res, u); await log(req, "changed own password", "account");
  res.json({ ok: true });
}));

// ---------------- dashboard ----------------
r.get("/overview", wrap(async (req, res) => {
  const days = Math.min(365, Math.max(7, +req.query.days || 30)), since = new Date(Date.now() - days * 864e5), prev = new Date(Date.now() - 2 * days * 864e5);
  const [byDay, byForm, byStatus, total, inPeriod, inPrev, edited, fields, seoDocs, pages, recent, latest] = await Promise.all([
    col("enquiries").aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, n: { $sum: 1 } } }, { $sort: { _id: 1 } }]).toArray(),
    col("enquiries").aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: "$formName", n: { $sum: 1 } } }]).toArray(),
    col("enquiries").aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]).toArray(),
    col("enquiries").countDocuments(),
    col("enquiries").countDocuments({ createdAt: { $gte: since } }),
    col("enquiries").countDocuments({ createdAt: { $gte: prev, $lt: since } }),
    col("content").countDocuments({ edited: true }),
    col("content").countDocuments(),
    col("seo").find().toArray(),
    col("pages").find().toArray(),
    col("activity").find({ action: { $ne: "signed in" } }).sort({ at: -1 }).limit(8).toArray(),
    col("enquiries").find().sort({ createdAt: -1 }).limit(5).project({ ref: 1, name: 1, company: 1, formName: 1, status: 1, createdAt: 1 }).toArray()
  ]);
  const seoMap = Object.fromEntries(seoDocs.map((s) => [s._id, s]));
  const seoScore = pages.map((p) => { const s = seoMap[p._id] || {}; return seoCheck(s.title || p.title, s.description || p.description).level; });
  res.json({ ok: true, days, byDay, byForm, byStatus, total, inPeriod, inPrev, edited, fields, seo: { good: seoScore.filter((l) => l === "good").length, ok: seoScore.filter((l) => l === "ok").length, bad: seoScore.filter((l) => l === "bad").length, pages: pages.length }, recent, latest, build: buildStatus(), media: await col("media.files").countDocuments(), drafts: await col("drafts").find().project({ name: 1, at: 1, by: 1 }).toArray() });
}));

// ---------------- content: list of everything editable ----------------
r.get("/sections", wrap(async (req, res) => {
  const docs = await col("content").find({}, { projection: { value: 0, default: 0 } }).toArray();
  const groups = {};
  for (const d of docs) {
    const g = (groups[d.group] ||= { name: d.group, blocks: [], texts: 0, textsEdited: 0, updatedAt: null });
    if (d.type === "collection") g.blocks.push({ key: d.key, label: d.meta?.label || d.key, help: d.meta?.help || "", edited: !!d.edited, updatedAt: d.updatedAt, updatedBy: d.updatedBy });
    else { g.texts++; if (d.edited) g.textsEdited++; }
    if (d.updatedAt && (!g.updatedAt || d.updatedAt > g.updatedAt)) g.updatedAt = d.updatedAt;
  }
  res.json({ ok: true, groups: Object.values(groups) });
}));

// one block (structured content)
r.get("/block/:key", wrap(async (req, res) => {
  const d = await col("content").findOne({ _id: "c:" + req.params.key });
  if (!d) return res.status(404).json({ ok: false, error: "Not found" });
  const revs = await col("revisions").find({ ref: d._id }).sort({ at: -1 }).project({ value: 0 }).toArray();
  res.json({ ok: true, block: d, revisions: revs });
}));
r.put("/block/:key", wrap(async (req, res) => {
  const _id = "c:" + req.params.key, d = await col("content").findOne({ _id });
  if (!d) return res.status(404).json({ ok: false, error: "Not found" });
  const value = req.body.value;
  if (value === undefined || (Array.isArray(d.default) && !Array.isArray(value))) return res.status(400).json({ ok: false, error: "This block expects a list." });
  await keepRevision(_id, d.value, d.updatedBy || "code");
  const same = JSON.stringify(value) === JSON.stringify(d.default);
  await col("content").updateOne({ _id }, { $set: { value, edited: !same, updatedAt: new Date(), updatedBy: by(req) } });
  await log(req, "edited", d.meta?.label || d.key, d.group);
  await publish(res);
}));
r.post("/block/:key/reset", wrap(async (req, res) => {
  const _id = "c:" + req.params.key, d = await col("content").findOne({ _id });
  if (!d) return res.status(404).json({ ok: false, error: "Not found" });
  await keepRevision(_id, d.value, d.updatedBy || "code");
  await col("content").updateOne({ _id }, { $set: { value: d.default, edited: false, updatedAt: new Date(), updatedBy: by(req) } });
  await log(req, "reset to default", d.meta?.label || d.key, d.group);
  await publish(res);
}));

// texts of one group (page)
r.get("/texts", wrap(async (req, res) => {
  const list = await col("content").find({ type: "text", group: String(req.query.group || "") }).sort({ order: 1 }).toArray();
  res.json({ ok: true, texts: list.map((d) => ({ key: d.key, value: d.value, default: d.default, edited: !!d.edited, plain: !!d.meta?.plain, vars: d.meta?.vars || [], updatedAt: d.updatedAt, updatedBy: d.updatedBy })) });
}));
r.put("/texts", wrap(async (req, res) => {
  const changes = req.body.changes || {};
  let n = 0;
  for (const [key, value] of Object.entries(changes)) {
    const _id = "t:" + key, d = await col("content").findOne({ _id });
    if (!d || typeof value !== "string" || value === d.value) continue;
    await keepRevision(_id, d.value, d.updatedBy || "code");
    await col("content").updateOne({ _id }, { $set: { value, edited: value !== d.default, updatedAt: new Date(), updatedBy: by(req) } });
    n++;
  }
  if (!n) return res.json({ ok: true, changed: 0 });
  await log(req, "edited", `${n} text${n > 1 ? "s" : ""}`, req.body.group || "");
  await publish(res, { changed: n });
}));
r.get("/revisions/:ref", wrap(async (req, res) => {
  const revs = await col("revisions").find({ ref: req.params.ref }).sort({ at: -1 }).toArray();
  res.json({ ok: true, revisions: revs });
}));
r.post("/revisions/:id/restore", wrap(async (req, res) => {
  const rev = await col("revisions").findOne({ _id: new ObjectId(req.params.id) });
  if (!rev) return res.status(404).json({ ok: false, error: "That version is gone." });
  if (rev.ref.startsWith("s:")) {
    const p = rev.ref.slice(2), now = await col("seo").findOne({ _id: p });
    if (now) await keepRevision(rev.ref, now, now.updatedBy || "code");
    await col("seo").updateOne({ _id: p }, { $set: { ...cleanSeo(rev.value), updatedAt: new Date(), updatedBy: by(req) } }, { upsert: true });
    await log(req, "restored earlier Google settings", p);
    return publish(res);
  }
  const d = await col("content").findOne({ _id: rev.ref });
  await keepRevision(rev.ref, d.value, d.updatedBy || "code");
  await col("content").updateOne({ _id: rev.ref }, { $set: { value: rev.value, edited: JSON.stringify(rev.value) !== JSON.stringify(d.default), updatedAt: new Date(), updatedBy: by(req) } });
  await log(req, "restored an earlier version", d.meta?.label || d.key, d.group);
  await publish(res);
}));

// search across every text and block
r.get("/search", wrap(async (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  if (q.length < 2) return res.json({ ok: true, hits: [] });
  const hits = [];
  for (const d of await col("content").find().toArray()) {
    const s = JSON.stringify(d.value).toLowerCase(), at = s.indexOf(q);
    if (at < 0 && !d.key.toLowerCase().includes(q) && !(d.meta?.label || "").toLowerCase().includes(q)) continue;
    hits.push({ type: d.type, key: d.key, group: d.group, label: d.meta?.label || d.key, snippet: at >= 0 ? JSON.stringify(d.value).slice(Math.max(0, at - 40), at + 80) : "" });
    if (hits.length >= 60) break;
  }
  res.json({ ok: true, hits });
}));

// ---------------- Google & SEO ----------------
function seoCheck(title = "", desc = "") {
  const tips = [];
  if (title.length < 30) tips.push("The title is short; 30 to 60 characters work best.");
  if (title.length > 65) tips.push("The title is long; Google cuts it after about 60 characters.");
  if (desc.length < 110) tips.push("The description is short; aim for 120 to 160 characters.");
  if (desc.length > 165) tips.push("The description is long; Google cuts it after about 160 characters.");
  if (!/sublime ?hr/i.test(title)) tips.push("Put the brand name SublimeHR in the title.");
  return { level: tips.length === 0 ? "good" : tips.length <= 1 ? "ok" : "bad", tips };
}
r.get("/seo", wrap(async (req, res) => {
  const [pages, seo] = await Promise.all([col("pages").find().sort({ _id: 1 }).toArray(), col("seo").find().toArray()]);
  const map = Object.fromEntries(seo.map((s) => [s._id, s]));
  const rows = pages.map((p) => { const s = map[p._id] || {}; const title = s.title || p.title, description = s.description || p.description; return { path: p._id, defaults: { title: p.title, description: p.description }, title: s.title || "", description: s.description || "", noindex: !!s.noindex, ogImage: s.ogImage || "", canonical: s.canonical || "", focus: s.focus || "", live: { title, description }, check: seoCheck(title, description) }; });
  const seen = {}; rows.forEach((x) => (seen[x.live.title] = (seen[x.live.title] || 0) + 1));
  rows.forEach((x) => { if (seen[x.live.title] > 1) { x.check.tips.push("Another page has the same title."); x.check.level = "bad"; } });
  res.json({ ok: true, pages: rows });
}));
// every SEO field a page can have; empty means "use the page's own"
const SEO_TEXT = { title: 120, description: 320, focus: 80, ogTitle: 120, ogDescription: 320, ogImage: 300, twTitle: 120, twDescription: 320, twImage: 300, keywords: 300, canonical: 300 };
const SEO_FLAGS = ["noindex", "nofollow", "nosnippet", "noimageindex", "noarchive", "nopreview"];
function cleanSeo(b = {}) {
  const doc = {};
  for (const [k, n] of Object.entries(SEO_TEXT)) doc[k] = String(b[k] || "").trim().slice(0, n);
  for (const k of SEO_FLAGS) doc[k] = !!b[k];
  return doc;
}
async function saveSeo(p, body, req) {
  if (!(await col("pages").findOne({ _id: p }))) throw Object.assign(new Error("Unknown page"), { status: 404 });
  const old = await col("seo").findOne({ _id: p });
  if (old) await keepRevision("s:" + p, old, old.updatedBy || "code");
  await col("seo").updateOne({ _id: p }, { $set: { ...cleanSeo(body), updatedAt: new Date(), updatedBy: by(req) } }, { upsert: true });
}
// quick edit from Pages & titles: only the title and the description change, the rest stays
r.patch("/seo", wrap(async (req, res) => {
  const p = String(req.body.path || "");
  const body = { ...((await col("seo").findOne({ _id: p })) || {}) };
  for (const k of ["title", "description"]) if (typeof req.body[k] === "string") body[k] = req.body[k];
  try { await saveSeo(p, body, req); } catch (e) { return res.status(e.status || 400).json({ ok: false, error: e.message }); }
  await log(req, "changed the Google title of", p);
  await publish(res);
}));
r.put("/seo", wrap(async (req, res) => {
  const p = String(req.body.path || "");
  try { await saveSeo(p, req.body, req); } catch (e) { return res.status(e.status || 400).json({ ok: false, error: e.message }); }
  await log(req, "changed Google settings", p);
  await publish(res);
}));

// ---------------- page bundles: everything one editor screen shows, with drafts ----------------
const list = (v) => (Array.isArray(v) ? v : []).map(String).slice(0, 400);
// draft fields are kept as [name, value] pairs: names such as "404.eyebrow" hold dots, which MongoDB would read as nested paths
const pairs = (x) => (Array.isArray(x) ? Object.fromEntries(x) : {});
// a path picks one item inside a block: "slug" keys of an object, or {slug: "payroll"} for the list item with that slug
const BAD_KEY = /^(__proto__|constructor|prototype)$|^\$/;
function cleanPath(p) {
  if (!Array.isArray(p) || p.length > 6) return null;
  const out = [];
  for (const x of p) {
    if (typeof x === "string" || typeof x === "number") { if (BAD_KEY.test(String(x))) return null; out.push(x); }
    else if (x && typeof x === "object" && Object.keys(x).length === 1) { const [k, v] = Object.entries(x)[0]; if (BAD_KEY.test(k) || typeof v !== "string") return null; out.push({ [k]: v }); }
    else return null;
  }
  return out.length ? out : null;
}
function getAt(v, path) { for (const p of path) v = typeof p === "object" ? (Array.isArray(v) ? v.find((x) => x && x[Object.keys(p)[0]] === Object.values(p)[0]) : undefined) : v?.[p]; return v; }
function setAt(root, path, value) {
  let v = root;
  path.forEach((p, i) => {
    const last = i === path.length - 1;
    if (typeof p === "object") { const [k, want] = Object.entries(p)[0]; const j = Array.isArray(v) ? v.findIndex((x) => x && x[k] === want) : -1; if (j < 0) throw Object.assign(new Error("That item is no longer on the list."), { status: 409 }); if (last) v[j] = value; else v = v[j]; }
    else if (last) v[p] = value; else v = v[p];
    if (!last && (v == null || typeof v !== "object")) throw Object.assign(new Error("That item is no longer on the list."), { status: 409 });
  });
  return root;
}
const partId = (k, p) => k + " " + JSON.stringify(p);
function cleanParts(x) {
  return (Array.isArray(x) ? x : []).slice(0, 60).map((p) => ({ key: String(p?.key || ""), path: cleanPath(p?.path), value: p?.value })).filter((p) => p.key && p.path);
}
async function seoRow(p) {
  const page = await col("pages").findOne({ _id: p });
  if (!page) return null;
  const s = (await col("seo").findOne({ _id: p })) || {};
  const row = { path: p, defaults: { title: page.title, description: page.description } };
  for (const k of Object.keys(SEO_TEXT)) row[k] = s[k] || "";
  for (const k of SEO_FLAGS) row[k] = !!s[k];
  return row;
}
r.post("/bundle/load", wrap(async (req, res) => {
  const page = String(req.body.page || ""), tk = list(req.body.texts), bk = list(req.body.blocks), sp = req.body.seo ? String(req.body.seo) : "";
  const ids = [...tk.map((k) => "t:" + k), ...bk.map((k) => "c:" + k)];
  const [docs, draft] = await Promise.all([col("content").find({ _id: { $in: ids } }).toArray(), col("drafts").findOne({ _id: page })]);
  const dT = pairs(draft?.texts), dB = pairs(draft?.blocks);
  const texts = {}, blocks = {};
  for (const d of docs) {
    const x = { value: d.value, default: d.default, edited: !!d.edited, updatedAt: d.updatedAt, updatedBy: d.updatedBy };
    if (d.type === "text") { Object.assign(x, { plain: !!d.meta?.plain, vars: d.meta?.vars || [] }); if (d.key in dT) { x.live = x.value; x.value = dT[d.key]; x.drafted = true; } texts[d.key] = x; }
    else { x.meta = d.meta || {}; if (d.key in dB) { x.live = x.value; x.value = dB[d.key]; x.drafted = true; } blocks[d.key] = x; }
  }
  for (const p of cleanParts(draft?.parts)) {
    const x = blocks[p.key]; if (!x) continue;
    try { const v = setAt(JSON.parse(JSON.stringify(x.value)), p.path, p.value); if (!x.drafted) x.live = x.value; x.value = v; x.drafted = true; } catch { /* the item is gone */ }
  }
  let seo = sp ? await seoRow(sp) : null;
  if (seo && draft?.seo) seo = { ...seo, ...draft.seo, drafted: true };
  res.json({ ok: true, texts, blocks, seo, draft: draft ? { at: draft.at, by: draft.by } : null });
}));
r.put("/bundle", wrap(async (req, res) => {
  const page = String(req.body.page || "").slice(0, 120), mode = req.body.mode === "draft" ? "draft" : "publish";
  if (!page) return res.status(400).json({ ok: false, error: "Which page?" });
  const inT = req.body.texts || {}, inB = req.body.blocks || {}, inS = req.body.seo || null;
  if (mode === "draft") {
    const old = (await col("drafts").findOne({ _id: page })) || {};
    const t = pairs(old.texts), b = pairs(old.blocks);
    for (const [k, v] of Object.entries(inT)) if (typeof v === "string") t[k] = v;
    for (const [k, v] of Object.entries(inB)) if (v !== undefined) b[k] = v;
    const parts = new Map(cleanParts(old.parts).map((p) => [partId(p.key, p.path), p]));
    for (const p of cleanParts(req.body.parts)) parts.set(partId(p.key, p.path), p);
    const set = { at: new Date(), by: by(req), name: String(req.body.name || page).slice(0, 120), texts: Object.entries(t), blocks: Object.entries(b), parts: [...parts.values()] };
    if (inS) set.seo = { path: String(inS.path || ""), ...cleanSeo(inS) };
    await col("drafts").updateOne({ _id: page }, { $set: set }, { upsert: true });
    await log(req, "saved a draft of", set.name);
    return res.json({ ok: true, draft: true });
  }
  // publish: the stored draft first, then what came with this request
  const draft = (await col("drafts").findOne({ _id: page })) || {};
  const texts = { ...pairs(draft.texts), ...inT }, blocks = { ...pairs(draft.blocks), ...inB }, seo = inS || draft.seo || null;
  const partMap = new Map([...cleanParts(draft.parts), ...cleanParts(req.body.parts)].map((p) => [partId(p.key, p.path), p]));
  for (const p of partMap.values()) {
    if (!(p.key in blocks)) { const d = await col("content").findOne({ _id: "c:" + p.key }); if (!d) continue; blocks[p.key] = JSON.parse(JSON.stringify(d.value)); }
    try { blocks[p.key] = setAt(blocks[p.key], p.path, p.value); } catch (e) { return res.status(e.status || 400).json({ ok: false, error: e.message }); }
  }
  let n = 0;
  for (const [key, value] of Object.entries(texts)) {
    const _id = "t:" + key, d = await col("content").findOne({ _id });
    if (!d || typeof value !== "string" || value === d.value) continue;
    await keepRevision(_id, d.value, d.updatedBy || "code");
    await col("content").updateOne({ _id }, { $set: { value, edited: value !== d.default, updatedAt: new Date(), updatedBy: by(req) } });
    n++;
  }
  for (const [key, value] of Object.entries(blocks)) {
    const _id = "c:" + key, d = await col("content").findOne({ _id });
    if (!d || value === undefined || JSON.stringify(value) === JSON.stringify(d.value)) continue;
    if (Array.isArray(d.default) !== Array.isArray(value)) return res.status(400).json({ ok: false, error: `"${d.meta?.label || key}" expects a ${Array.isArray(d.default) ? "list" : "set of fields"}.` });
    await keepRevision(_id, d.value, d.updatedBy || "code");
    await col("content").updateOne({ _id }, { $set: { value, edited: JSON.stringify(value) !== JSON.stringify(d.default), updatedAt: new Date(), updatedBy: by(req) } });
    n++;
  }
  if (seo?.path) {
    const before = await seoRow(seo.path);
    const changed = before && Object.keys(cleanSeo(seo)).some((k) => cleanSeo(seo)[k] !== before[k]);
    if (changed) { try { await saveSeo(seo.path, seo, req); n++; } catch (e) { return res.status(e.status || 400).json({ ok: false, error: e.message }); } }
  }
  await col("drafts").deleteOne({ _id: page });
  if (!n) return res.json({ ok: true, changed: 0 });
  await log(req, "published", String(req.body.name || page), `${n} change${n > 1 ? "s" : ""}`);
  await publish(res, { changed: n });
}));
r.post("/bundle/discard", wrap(async (req, res) => {
  await col("drafts").deleteOne({ _id: String(req.body.page || "") });
  await log(req, "threw away the draft of", String(req.body.name || req.body.page || ""));
  res.json({ ok: true });
}));
r.post("/bundle/reset", wrap(async (req, res) => {
  const ids = [...list(req.body.texts).map((k) => "t:" + k), ...list(req.body.blocks).map((k) => "c:" + k)];
  let n = 0;
  for (const d of await col("content").find({ _id: { $in: ids }, edited: true }).toArray()) {
    await keepRevision(d._id, d.value, d.updatedBy || "code");
    await col("content").updateOne({ _id: d._id }, { $set: { value: d.default, edited: false, updatedAt: new Date(), updatedBy: by(req) } });
    n++;
  }
  for (const p of cleanParts(req.body.parts)) {
    const d = await col("content").findOne({ _id: "c:" + p.key }); if (!d) continue;
    const orig = getAt(d.default, p.path); if (orig === undefined) continue;
    let v; try { v = setAt(JSON.parse(JSON.stringify(d.value)), p.path, JSON.parse(JSON.stringify(orig))); } catch { continue; }
    if (JSON.stringify(v) === JSON.stringify(d.value)) continue;
    await keepRevision(d._id, d.value, d.updatedBy || "code");
    await col("content").updateOne({ _id: d._id }, { $set: { value: v, edited: JSON.stringify(v) !== JSON.stringify(d.default), updatedAt: new Date(), updatedBy: by(req) } });
    n++;
  }
  if (req.body.seo) { const s = await col("seo").findOne({ _id: String(req.body.seo) }); if (s) { await keepRevision("s:" + s._id, s, s.updatedBy || "code"); await col("seo").deleteOne({ _id: s._id }); n++; } }
  await col("drafts").deleteOne({ _id: String(req.body.page || "") });
  await log(req, "put back the original of", String(req.body.name || req.body.page || ""), `${n} field${n === 1 ? "" : "s"}`);
  if (!n) return res.json({ ok: true, changed: 0 });
  await publish(res, { changed: n });
}));
// the latest saved versions of every field of one page
r.post("/bundle/history", wrap(async (req, res) => {
  const refs = [...list(req.body.texts).map((k) => "t:" + k), ...list(req.body.blocks).map((k) => "c:" + k), ...(req.body.seo ? ["s:" + req.body.seo] : [])];
  const revs = await col("revisions").find({ ref: { $in: refs } }).sort({ at: -1 }).limit(60).toArray();
  res.json({ ok: true, revisions: revs });
}));
r.get("/drafts", wrap(async (req, res) => res.json({ ok: true, drafts: (await col("drafts").find().project({ name: 1, at: 1, by: 1 }).toArray()) })));

// ---------------- settings: Google codes and redirects ----------------
// Google & SEO switches and business details (see build.mjs): only known keys, plain values
const SEO_BOTS = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "OAI-SearchBot", "Claude-SearchBot", "Applebot-Extended", "CCBot", "Bytespider", "meta-externalagent"];
function cleanSiteSeo(x) {
  const str = (v, n = 200) => String(v ?? "").trim().slice(0, n);
  const b = x.business || {};
  return {
    index: x.index !== false, sitemap: x.sitemap !== false, llms: x.llms !== false,
    bots: Object.fromEntries(SEO_BOTS.map((k) => [k, (x.bots || {})[k] !== false])),
    ld: Object.fromEntries(["org", "website", "software", "faq", "crumbs", "service"].map((k) => [k, (x.ld || {})[k] !== false])),
    business: { legalName: str(b.legalName), email: str(b.email), phone: str(b.phone, 40), street: str(b.street), city: str(b.city, 100), region: str(b.region, 100), postal: str(b.postal, 20), country: str(b.country, 60),
      sameAs: (Array.isArray(b.sameAs) ? b.sameAs : []).map((u) => str(u, 300)).filter((u) => /^https?:\/\//.test(u)).slice(0, 12) },
    robotsExtra: str(x.robotsExtra, 2000), llmsExtra: str(x.llmsExtra, 5000)
  };
}
r.get("/settings", wrap(async (req, res) => {
  const [g, rd] = await Promise.all([col("settings").findOne({ _id: "google" }), col("settings").findOne({ _id: "redirects" })]);
  res.json({ ok: true, google: g || {}, redirects: rd?.list || [] });
}));
r.put("/settings", requireAdmin, wrap(async (req, res) => {
  const g = req.body.google || {};
  const google = { googleVerify: String(g.googleVerify || "").trim().slice(0, 200), bingVerify: String(g.bingVerify || "").trim().slice(0, 200), ga4: String(g.ga4 || "").trim().toUpperCase().slice(0, 30), metaPixel: String(g.metaPixel || "").replace(/\s/g, "").slice(0, 20), headCode: String(g.headCode || "").slice(0, 5000) };
  if (google.ga4 && !/^G-[A-Z0-9]+$/.test(google.ga4)) return res.status(400).json({ ok: false, error: "The Analytics ID looks like G-XXXXXXX." });
  if (google.metaPixel && !/^\d{10,20}$/.test(google.metaPixel)) return res.status(400).json({ ok: false, error: "The Meta Pixel ID is only digits, like 1816432046317337." });
  // old addresses are kept as paths: "old-page", "sublimehr.com/old-page" and full links all become "/old-page/"
  const toPath = (v) => { let x = String(v || "").trim(); if (!x) return ""; x = x.replace(/^https?:\/\/[^/]+/i, "").replace(/^(www\.)?sublimehr\.com/i, ""); if (!x.startsWith("/")) x = "/" + x; return x.replace(/\s+/g, "-"); };
  const list = Array.isArray(req.body.redirects) ? req.body.redirects.map((x) => ({ from: toPath(x.from), to: String(x.to || "").trim() })).filter((x) => x.from && x.to) : null;
  if (list) for (const x of list) {
    if (x.from === "/") return res.status(400).json({ ok: false, error: "The home page cannot be redirected." });
    if (x.from.replace(/\/$/, "") === x.to.replace(/\/$/, "")) return res.status(400).json({ ok: false, error: `"${x.from}" goes to itself.` });
  }
  const set = { ...google };
  if (req.body.seo && typeof req.body.seo === "object") set.seo = cleanSiteSeo(req.body.seo);
  await col("settings").updateOne({ _id: "google" }, { $set: set }, { upsert: true });
  if (list) await col("settings").updateOne({ _id: "redirects" }, { $set: { list } }, { upsert: true });
  await log(req, "changed site settings", "Google & redirects");
  await publish(res);
}));

// ---------------- enquiries ----------------
const enqFilter = (q) => {
  const f = {};
  if (q.form) f.form = String(q.form);
  if (q.status) f.status = String(q.status);
  if (q.q) { const re = new RegExp(String(q.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); f.$or = [{ name: re }, { email: re }, { company: re }, { phone: re }, { ref: re }, { message: re }]; }
  return f;
};
r.get("/enquiries", wrap(async (req, res) => {
  const page = Math.max(1, +req.query.page || 1), per = [10, 20, 50, 100].includes(+req.query.per) ? +req.query.per : 10, f = enqFilter(req.query);
  const [list, total, counts] = await Promise.all([col("enquiries").find(f).sort({ createdAt: -1 }).skip((page - 1) * per).limit(per).toArray(), col("enquiries").countDocuments(f), col("enquiries").aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]).toArray()]);
  res.json({ ok: true, list, total, page, pages: Math.max(1, Math.ceil(total / per)), counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) });
}));
r.patch("/enquiries/:id", wrap(async (req, res) => {
  const set = {};
  if (["new", "read", "in-progress", "won", "lost", "spam"].includes(req.body.status)) { set.status = req.body.status; set.handledAt = new Date(); set.handledBy = by(req); }
  if (typeof req.body.notes === "string") set.notes = req.body.notes.slice(0, 4000);
  await col("enquiries").updateOne({ _id: new ObjectId(req.params.id) }, { $set: set });
  res.json({ ok: true });
}));
r.delete("/enquiries/:id", requireAdmin, wrap(async (req, res) => {
  const d = await col("enquiries").findOneAndDelete({ _id: new ObjectId(req.params.id) });
  if (d) await toBin(req, "enquiry", `${d.ref} · ${d.name}`, d);
  await log(req, "deleted an enquiry", d?.ref || req.params.id);
  res.json({ ok: true });
}));
r.get("/enquiries.csv", wrap(async (req, res) => {
  const cols = ["ref", "createdAt", "formName", "status", "name", "company", "email", "phone", "size", "industry", "plan", "modules", "customization", "demoDate", "message", "page", "notes"];
  const rows = (await col("enquiries").find(enqFilter(req.query)).sort({ createdAt: -1 }).toArray()).map((d) => cols.map((c) => csvCell(d[c])).join(","));
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="sublimehr-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send("﻿" + [cols.join(","), ...rows].join("\r\n"));
}));

// ---------------- media ----------------
const TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif", "image/svg+xml": "svg" };
r.get("/media", wrap(async (req, res) => {
  const files = await col("media.files").find({ "metadata.trashed": { $ne: true } }).sort({ uploadDate: -1 }).toArray();
  res.json({ ok: true, files: files.map((f) => ({ id: f._id, name: f.filename, url: "/uploads/" + f.filename, size: f.length, type: f.metadata?.type, alt: f.metadata?.alt || "", at: f.uploadDate, by: f.metadata?.by })) });
}));
r.post("/media", express.raw({ type: () => true, limit: "10mb" }), wrap(async (req, res) => {
  const type = String(req.headers["content-type"] || "").split(";")[0];
  if (!TYPES[type]) return res.status(400).json({ ok: false, error: "Upload a PNG, JPG, WebP, GIF, AVIF or SVG image." });
  if (!req.body?.length) return res.status(400).json({ ok: false, error: "The file is empty." });
  const base = decodeURIComponent(String(req.headers["x-filename"] || "image")).replace(/\.[a-z0-9]+$/i, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "image";
  let name = `${base}.${TYPES[type]}`, k = 1;
  while (await col("media.files").findOne({ filename: name })) name = `${base}-${++k}.${TYPES[type]}`;
  await new Promise((ok, bad) => Readable.from(req.body).pipe(media().openUploadStream(name, { metadata: { type, by: by(req), alt: "" } })).on("finish", ok).on("error", bad));
  await log(req, "uploaded a photo", name);
  res.json({ ok: true, url: "/uploads/" + name, name });
  rebuild(); // copies it into dist/uploads for static hosting
}));
r.delete("/media/:name", wrap(async (req, res) => {
  const f = await col("media.files").findOne({ filename: req.params.name });
  if (!f) return res.status(404).json({ ok: false, error: "Not found" });
  await col("media.files").updateOne({ _id: f._id }, { $set: { "metadata.trashed": true } });
  await rm(UPLOADS + basename(f.filename), { force: true }); // the copy made for static hosting
  await toBin(req, "photo", f.filename, { fileId: f._id, filename: f.filename });
  await log(req, "deleted a photo", f.filename);
  res.json({ ok: true });
}));

// ---------------- users ----------------
r.get("/users", requireAdmin, wrap(async (req, res) => res.json({ ok: true, users: (await col("users").find().sort({ createdAt: 1 }).toArray()).map(publicUser) })));
r.post("/users", requireAdmin, wrap(async (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) return res.status(400).json({ ok: false, error: "Username: 3 to 30 letters, numbers, dots or dashes." });
  const bad = passwordProblem(req.body.password); if (bad) return res.status(400).json({ ok: false, error: bad });
  if (await col("users").findOne({ username })) return res.status(400).json({ ok: false, error: "That username is taken." });
  await col("users").insertOne({ username, name: String(req.body.name || username).slice(0, 60), email: String(req.body.email || "").trim().slice(0, 120), role: req.body.role === "admin" ? "admin" : "editor", ...hashPassword(req.body.password), createdAt: new Date() });
  await log(req, "added a user", username);
  res.json({ ok: true });
}));
r.patch("/users/:username", requireAdmin, wrap(async (req, res) => {
  const u = await col("users").findOne({ username: req.params.username });
  if (!u) return res.status(404).json({ ok: false, error: "Not found" });
  const set = {}, inc = {};
  if (req.body.role) set.role = req.body.role === "admin" ? "admin" : "editor";
  if (typeof req.body.name === "string" && req.body.name.trim()) set.name = req.body.name.trim().slice(0, 60);
  if (typeof req.body.email === "string") set.email = req.body.email.trim().slice(0, 120);
  if (typeof req.body.disabled === "boolean") { set.disabled = req.body.disabled; inc.tokenVersion = 1; }
  if (req.body.password) { const bad = passwordProblem(req.body.password); if (bad) return res.status(400).json({ ok: false, error: bad }); Object.assign(set, hashPassword(req.body.password)); inc.tokenVersion = 1; }
  if (u.username === req.user.username && (set.role === "editor" || set.disabled)) return res.status(400).json({ ok: false, error: "You cannot remove your own admin access." });
  await col("users").updateOne({ _id: u._id }, { $set: set, ...(Object.keys(inc).length ? { $inc: inc } : {}) });
  await log(req, "changed a user", u.username, Object.keys(set).filter((k) => k !== "hash" && k !== "salt").join(", ") + (set.hash ? " password" : ""));
  res.json({ ok: true });
}));
r.delete("/users/:username", requireAdmin, wrap(async (req, res) => {
  if (req.params.username === req.user.username) return res.status(400).json({ ok: false, error: "You cannot delete yourself." });
  const u = await col("users").findOneAndDelete({ username: req.params.username });
  if (u) await toBin(req, "user", `${u.name || u.username} (${u.username})`, u);
  await col("resetRequests").deleteOne({ _id: req.params.username });
  await log(req, "deleted a user", req.params.username);
  res.json({ ok: true });
}));

// a link the person opens to choose a new password (24 hours, one use)
r.post("/users/:username/reset-link", requireAdmin, wrap(async (req, res) => {
  const u = await col("users").findOne({ username: req.params.username });
  if (!u) return res.status(404).json({ ok: false, error: "Not found" });
  const token = randomBytes(24).toString("base64url");
  await col("users").updateOne({ _id: u._id }, { $set: { resetHash: sha(token), resetExp: new Date(Date.now() + 864e5) } });
  await log(req, "made a password link for", u.username);
  res.json({ ok: true, token });
}));
r.delete("/resets/:username", requireAdmin, wrap(async (req, res) => { await col("resetRequests").deleteOne({ _id: req.params.username }); res.json({ ok: true }); }));

// ---------------- live picture for the header and footer builders ----------------
// The real page, built with the unsaved edits, so the picture is exactly what Publish will make.
r.post("/preview-page", wrap(async (req, res) => {
  const path = req.body.path === "/" ? "/" : "/about/";
  const keep = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
  const html = await new Promise((ok, bad) => {
    const p = spawn(process.execPath, ["server/preview.mjs"], { cwd: ROOT, env: process.env });
    let out = "", err = "";
    const timer = setTimeout(() => { p.kill(); bad(new Error("The picture took too long.")); }, 20000);
    p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => { clearTimeout(timer); code === 0 && out ? ok(out) : bad(new Error("The picture could not be made: " + err.split("\n")[0].slice(0, 160))); });
    p.stdin.end(JSON.stringify({ path, texts: keep(req.body.texts), blocks: keep(req.body.blocks) }));
  });
  res.json({ ok: true, html });
}));

// ---------------- products (the software module pages) ----------------
// Each product is one item of the "modules" block; its office scene and cards live under its address in
// "modules.conf" / "modules.extra". A product taken offline leaves every page, menu and the sitemap.
async function editBlock(req, key, change) {
  const _id = "c:" + key, d = await col("content").findOne({ _id });
  if (!d) throw Object.assign(new Error("The " + key + " list is not ready yet. Rebuild once."), { status: 400 });
  const value = JSON.parse(JSON.stringify(d.value));
  const out = change(value);
  await keepRevision(_id, d.value, d.updatedBy || "code");
  await col("content").updateOne({ _id }, { $set: { value, edited: JSON.stringify(value) !== JSON.stringify(d.default), updatedAt: new Date(), updatedBy: by(req) } });
  return out;
}
const slugOf = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
async function freeSlug(base) {
  const list = (await col("content").findOne({ _id: "c:modules" }))?.value || [];
  let s = base || "product", n = 2;
  while (list.some((m) => m.slug === s)) s = `${base}-${n++}`;
  return s;
}
// a product that is online owns its address: a redirect left from a deleted or renamed product must not hide it
async function clearRedirect(slug) {
  const rd = (await col("settings").findOne({ _id: "redirects" }))?.list || [], at = `/software/${slug}`;
  const keep = rd.filter((x) => x.from.replace(/\/$/, "") !== at);
  if (keep.length !== rd.length) await col("settings").updateOne({ _id: "redirects" }, { $set: { list: keep } });
}
const blankProduct = (name, slug) => ({ slug, name, short: "One line about it", icon: "grid", tone: "", tagline: name, summary: "", problem: "", solution: "", benefits: [], features: [], useCases: [], faqs: [], offline: true });
r.post("/products", wrap(async (req, res) => {
  const name = String(req.body.name || "").trim().slice(0, 80);
  if (!name) return res.status(400).json({ ok: false, error: "Give the product a name." });
  const slug = await freeSlug(slugOf(req.body.slug || name));
  await editBlock(req, "modules", (v) => v.push(blankProduct(name, slug)));
  if (await col("content").findOne({ _id: "c:modules.extra" })) await editBlock(req, "modules.extra", (v) => { v[slug] ||= { caps: [], peeks: [] }; });
  await log(req, "added a product", name);
  res.json({ ok: true, slug });
}));
r.post("/products/:slug/duplicate", wrap(async (req, res) => {
  const list = (await col("content").findOne({ _id: "c:modules" }))?.value || [];
  const m = list.find((x) => x.slug === req.params.slug);
  if (!m) return res.status(404).json({ ok: false, error: "No such product." });
  const slug = await freeSlug(m.slug + "-copy");
  await editBlock(req, "modules", (v) => v.splice(v.findIndex((x) => x.slug === m.slug) + 1, 0, { ...JSON.parse(JSON.stringify(m)), slug, name: m.name + " (copy)", offline: true }));
  for (const k of ["modules.conf", "modules.extra"]) { const d = await col("content").findOne({ _id: "c:" + k }); if (d?.value?.[m.slug]) await editBlock(req, k, (v) => { v[slug] = JSON.parse(JSON.stringify(v[m.slug])); }); }
  await log(req, "duplicated a product", m.name);
  res.json({ ok: true, slug });
}));
r.patch("/products/:slug", wrap(async (req, res) => {
  let name = "";
  const found = await editBlock(req, "modules", (v) => { const m = v.find((x) => x.slug === req.params.slug); if (!m) return false; name = m.name; if (req.body.offline) m.offline = true; else delete m.offline; return true; });
  if (!found) return res.status(404).json({ ok: false, error: "No such product." });
  if (!req.body.offline) await clearRedirect(req.params.slug);
  await log(req, req.body.offline ? "took offline" : "put online", name);
  await publish(res);
}));
// new address: the product, its scene and cards move across, and the old address redirects to the new one
r.post("/products/:slug/address", wrap(async (req, res) => {
  const old = req.params.slug, slug = slugOf(req.body.slug);
  if (!slug) return res.status(400).json({ ok: false, error: "Use letters, numbers and dashes." });
  if (slug === old) return res.json({ ok: true, slug });
  const list = (await col("content").findOne({ _id: "c:modules" }))?.value || [];
  if (list.some((m) => m.slug === slug)) return res.status(400).json({ ok: false, error: "Another product already uses that address." });
  const found = await editBlock(req, "modules", (v) => { const m = v.find((x) => x.slug === old); if (m) m.slug = slug; return !!m; });
  if (!found) return res.status(404).json({ ok: false, error: "No such product." });
  for (const k of ["modules.conf", "modules.extra"]) { const d = await col("content").findOne({ _id: "c:" + k }); if (d?.value?.[old]) await editBlock(req, k, (v) => { v[slug] = v[old]; delete v[old]; }); }
  const from = `/software/${old}/`, to = `/software/${slug}/`;
  const rd = ((await col("settings").findOne({ _id: "redirects" }))?.list || []).filter((x) => x.from !== to).map((x) => (x.to === from ? { ...x, to } : x));
  await col("settings").updateOne({ _id: "redirects" }, { $set: { list: [...rd, { from, to }] } }, { upsert: true });
  const seo = await col("seo").findOne({ _id: from });
  if (seo) { await col("seo").insertOne({ ...seo, _id: to }).catch(() => {}); await col("seo").deleteOne({ _id: from }); }
  await log(req, "changed the address of", old, `${from} → ${to}`);
  await publish(res, { slug });
}));
r.post("/products/:slug/move", wrap(async (req, res) => {
  const by1 = req.body.dir === "up" ? -1 : 1;
  await editBlock(req, "modules", (v) => { const i = v.findIndex((x) => x.slug === req.params.slug), j = i + by1; if (i >= 0 && j >= 0 && j < v.length) [v[i], v[j]] = [v[j], v[i]]; });
  await log(req, "changed the order of", "Products");
  await publish(res);
}));
r.delete("/products/:slug", requireAdmin, wrap(async (req, res) => {
  const slug = req.params.slug;
  const item = await editBlock(req, "modules", (v) => { const i = v.findIndex((x) => x.slug === slug); return i < 0 ? null : v.splice(i, 1)[0]; });
  if (!item) return res.status(404).json({ ok: false, error: "No such product." });
  const extra = {};
  for (const k of ["modules.conf", "modules.extra"]) { const d = await col("content").findOne({ _id: "c:" + k }); if (d?.value?.[slug]) { extra[k] = d.value[slug]; await editBlock(req, k, (v) => { delete v[slug]; }); } }
  // the old address goes to the features page, so links and Google do not land on a missing page
  const rd = (await col("settings").findOne({ _id: "redirects" }))?.list || [];
  const from = `/software/${slug}/`;
  if (!rd.some((x) => x.from.replace(/\/$/, "") === from.replace(/\/$/, ""))) await col("settings").updateOne({ _id: "redirects" }, { $set: { list: [...rd, { from, to: "/features/", auto: true }] } }, { upsert: true });
  await toBin(req, "product", item.name, { item, extra });
  await log(req, "deleted a product", item.name);
  await publish(res);
}));

// ---------------- deleted items (bin) ----------------
async function toBin(req, kind, label, data) { await col("trash").insertOne({ kind, label, data, at: new Date(), by: by(req) }); }
r.get("/trash", wrap(async (req, res) => res.json({ ok: true, list: await col("trash").find(req.user.role === "admin" ? {} : { kind: { $ne: "user" } }).sort({ at: -1 }).project({ "data.hash": 0, "data.salt": 0, "data.resetHash": 0, "data.resetExp": 0 }).toArray() })));
r.post("/trash/:id/restore", wrap(async (req, res) => {
  const t = await col("trash").findOne({ _id: new ObjectId(req.params.id) });
  if (!t) return res.status(404).json({ ok: false, error: "It is no longer in Deleted items." });
  if (t.kind !== "photo" && req.user.role !== "admin") return res.status(403).json({ ok: false, error: "Only an admin can do this." });
  if (t.kind === "enquiry") await col("enquiries").insertOne(t.data);
  else if (t.kind === "user") { if (await col("users").findOne({ username: t.data.username })) return res.status(400).json({ ok: false, error: "Someone with that username exists again." }); await col("users").insertOne(t.data); }
  else if (t.kind === "photo") await col("media.files").updateOne({ _id: t.data.fileId }, { $unset: { "metadata.trashed": "" } });
  else if (t.kind === "product") {
    const list = (await col("content").findOne({ _id: "c:modules" }))?.value || [];
    if (list.some((m) => m.slug === t.data.item.slug)) return res.status(400).json({ ok: false, error: "A product with that address exists again." });
    await editBlock(req, "modules", (v) => v.push(t.data.item));
    for (const [k, val] of Object.entries(t.data.extra || {})) await editBlock(req, k, (v) => { v[t.data.item.slug] = val; });
    await clearRedirect(t.data.item.slug);
  }
  await col("trash").deleteOne({ _id: t._id });
  await log(req, "put back", t.label, t.kind);
  res.json({ ok: true });
  if (t.kind === "photo" || t.kind === "product") rebuild();
}));
r.delete("/trash/:id", requireAdmin, wrap(async (req, res) => {
  const t = await col("trash").findOne({ _id: new ObjectId(req.params.id) });
  if (!t) return res.json({ ok: true });
  if (t.kind === "photo") { try { await media().delete(t.data.fileId); } catch { /* already gone */ } }
  await col("trash").deleteOne({ _id: t._id });
  await log(req, "deleted for good", t.label, t.kind);
  res.json({ ok: true });
}));

// ---------------- icon set (for the icon picker) ----------------
r.get("/icons", wrap(async (req, res) => {
  const { icon, iconNames } = await import("../src/icons.mjs");
  res.json({ ok: true, icons: Object.fromEntries(iconNames().map((n) => [n, icon(n)])) });
}));

// ---------------- activity and build ----------------
r.get("/activity", wrap(async (req, res) => res.json({ ok: true, list: await col("activity").find().sort({ at: -1 }).limit(1000).toArray() })));
r.get("/build", (req, res) => res.json({ ok: true, ...buildStatus() }));
r.post("/build", wrap(async (req, res) => { await log(req, "rebuilt the site", ""); await publish(res); }));

r.use((err, req, res, next) => { console.error(err); res.status(500).json({ ok: false, error: err.type === "entity.parse.failed" ? "The request could not be read." : "Something went wrong on the server. Please try again." }); });
export default r;
