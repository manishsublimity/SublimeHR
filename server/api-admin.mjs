// Admin JSON API (mounted at /admin/api). Every route needs a signed-in user; users and settings need an admin.
import express from "express";
import { ObjectId } from "mongodb";
import { Readable } from "node:stream";
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { basename } from "node:path";

const UPLOADS = fileURLToPath(new URL("../dist/uploads/", import.meta.url));
import { col, media, TEXT_GROUPS } from "./db.mjs";
import { requireUser, requireAdmin, checkPassword, hashPassword, passwordProblem, setSession, clearSession, lockedFor, noteFail, noteOk, publicUser } from "./auth.mjs";
import { rebuild, buildStatus } from "./builder.mjs";

const r = express.Router();
r.use(express.json({ limit: "4mb" }));
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const by = (req) => req.user?.username || "system";
const log = (req, action, target, detail = "") => col("activity").insertOne({ at: new Date(), by: by(req), action, target, detail: String(detail).slice(0, 300) });
const KEEP = 25;

async function keepRevision(ref, value, user) {
  await col("revisions").insertOne({ ref, value, at: new Date(), by: user });
  const old = await col("revisions").find({ ref }).sort({ at: -1 }).skip(KEEP).project({ _id: 1 }).toArray();
  if (old.length) await col("revisions").deleteMany({ _id: { $in: old.map((o) => o._id) } });
}
const publish = async (res, extra = {}) => { const b = await rebuild(); res.json({ ok: b.ok, build: b, ...extra }); };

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

r.use(wrap(requireUser));
r.get("/me", (req, res) => res.json({ ok: true, user: publicUser(req.user), groups: TEXT_GROUPS }));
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
  res.json({ ok: true, days, byDay, byForm, byStatus, total, inPeriod, inPrev, edited, fields, seo: { good: seoScore.filter((l) => l === "good").length, ok: seoScore.filter((l) => l === "ok").length, bad: seoScore.filter((l) => l === "bad").length, pages: pages.length }, recent, latest, build: buildStatus(), media: await col("media.files").countDocuments() });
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
r.put("/seo", wrap(async (req, res) => {
  const p = String(req.body.path || "");
  if (!(await col("pages").findOne({ _id: p }))) return res.status(404).json({ ok: false, error: "Unknown page" });
  const clean = (v, n) => String(v || "").trim().slice(0, n);
  const doc = { title: clean(req.body.title, 120), description: clean(req.body.description, 320), noindex: !!req.body.noindex, ogImage: clean(req.body.ogImage, 300), canonical: clean(req.body.canonical, 300), focus: clean(req.body.focus, 80), updatedAt: new Date(), updatedBy: by(req) };
  await col("seo").updateOne({ _id: p }, { $set: doc }, { upsert: true });
  await log(req, "changed Google settings", p);
  await publish(res);
}));

// ---------------- settings: Google codes and redirects ----------------
r.get("/settings", wrap(async (req, res) => {
  const [g, rd] = await Promise.all([col("settings").findOne({ _id: "google" }), col("settings").findOne({ _id: "redirects" })]);
  res.json({ ok: true, google: g || {}, redirects: rd?.list || [] });
}));
r.put("/settings", requireAdmin, wrap(async (req, res) => {
  const g = req.body.google || {};
  const google = { googleVerify: String(g.googleVerify || "").trim().slice(0, 200), bingVerify: String(g.bingVerify || "").trim().slice(0, 200), ga4: String(g.ga4 || "").trim().toUpperCase().slice(0, 30), headCode: String(g.headCode || "").slice(0, 5000) };
  if (google.ga4 && !/^G-[A-Z0-9]+$/.test(google.ga4)) return res.status(400).json({ ok: false, error: "The Analytics ID looks like G-XXXXXXX." });
  const list = (req.body.redirects || []).map((x) => ({ from: String(x.from || "").trim(), to: String(x.to || "").trim() })).filter((x) => x.from && x.to);
  for (const x of list) if (!x.from.startsWith("/")) return res.status(400).json({ ok: false, error: `"${x.from}" must start with /` });
  await col("settings").updateOne({ _id: "google" }, { $set: google }, { upsert: true });
  await col("settings").updateOne({ _id: "redirects" }, { $set: { list } }, { upsert: true });
  await log(req, "changed site settings", "Google & redirects");
  await publish(res);
}));

// ---------------- enquiries ----------------
const enqFilter = (q) => {
  const f = {};
  if (q.form) f.form = q.form;
  if (q.status) f.status = q.status;
  if (q.q) { const re = new RegExp(String(q.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); f.$or = [{ name: re }, { email: re }, { company: re }, { phone: re }, { ref: re }, { message: re }]; }
  return f;
};
r.get("/enquiries", wrap(async (req, res) => {
  const page = Math.max(1, +req.query.page || 1), per = 25, f = enqFilter(req.query);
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
  await log(req, "deleted an enquiry", d?.ref || req.params.id);
  res.json({ ok: true });
}));
r.get("/enquiries.csv", wrap(async (req, res) => {
  const cols = ["ref", "createdAt", "formName", "status", "name", "company", "email", "phone", "size", "industry", "plan", "modules", "customization", "demoDate", "message", "page", "notes"];
  const q = (v) => `"${String(v instanceof Date ? v.toISOString() : v ?? "").replace(/"/g, '""')}"`;
  const rows = (await col("enquiries").find(enqFilter(req.query)).sort({ createdAt: -1 }).toArray()).map((d) => cols.map((c) => q(d[c])).join(","));
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="sublimehr-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send("﻿" + [cols.join(","), ...rows].join("\r\n"));
}));

// ---------------- media ----------------
const TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif", "image/svg+xml": "svg" };
r.get("/media", wrap(async (req, res) => {
  const files = await col("media.files").find().sort({ uploadDate: -1 }).toArray();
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
  await media().delete(f._id);
  await rm(UPLOADS + basename(f.filename), { force: true }); // the copy made for static hosting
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
  await col("users").insertOne({ username, name: String(req.body.name || username).slice(0, 60), role: req.body.role === "admin" ? "admin" : "editor", ...hashPassword(req.body.password), createdAt: new Date() });
  await log(req, "added a user", username);
  res.json({ ok: true });
}));
r.patch("/users/:username", requireAdmin, wrap(async (req, res) => {
  const u = await col("users").findOne({ username: req.params.username });
  if (!u) return res.status(404).json({ ok: false, error: "Not found" });
  const set = {}, inc = {};
  if (req.body.role) set.role = req.body.role === "admin" ? "admin" : "editor";
  if (typeof req.body.disabled === "boolean") { set.disabled = req.body.disabled; inc.tokenVersion = 1; }
  if (req.body.password) { const bad = passwordProblem(req.body.password); if (bad) return res.status(400).json({ ok: false, error: bad }); Object.assign(set, hashPassword(req.body.password)); inc.tokenVersion = 1; }
  if (u.username === req.user.username && (set.role === "editor" || set.disabled)) return res.status(400).json({ ok: false, error: "You cannot remove your own admin access." });
  await col("users").updateOne({ _id: u._id }, { $set: set, ...(Object.keys(inc).length ? { $inc: inc } : {}) });
  await log(req, "changed a user", u.username, Object.keys(set).filter((k) => k !== "hash" && k !== "salt").join(", ") + (set.hash ? " password" : ""));
  res.json({ ok: true });
}));
r.delete("/users/:username", requireAdmin, wrap(async (req, res) => {
  if (req.params.username === req.user.username) return res.status(400).json({ ok: false, error: "You cannot delete yourself." });
  await col("users").deleteOne({ username: req.params.username });
  await log(req, "deleted a user", req.params.username);
  res.json({ ok: true });
}));

// ---------------- icon set (for the icon picker) ----------------
r.get("/icons", wrap(async (req, res) => {
  const { icon, iconNames } = await import("../src/icons.mjs");
  res.json({ ok: true, icons: Object.fromEntries(iconNames().map((n) => [n, icon(n)])) });
}));

// ---------------- activity and build ----------------
r.get("/activity", wrap(async (req, res) => res.json({ ok: true, list: await col("activity").find().sort({ at: -1 }).limit(200).toArray() })));
r.get("/build", (req, res) => res.json({ ok: true, ...buildStatus() }));
r.post("/build", wrap(async (req, res) => { await log(req, "rebuilt the site", ""); await publish(res); }));

r.use((err, req, res, next) => { console.error(err); res.status(500).json({ ok: false, error: "Something went wrong on the server: " + (err.message || err) }); });
export default r;
