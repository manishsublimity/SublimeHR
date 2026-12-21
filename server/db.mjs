// MongoDB: the connection, the collections and the content snapshot the build lays over the code defaults.
//
// Collections
//   content     one document per editable block (_id "c:<key>") or text (_id "t:<key>"):
//               { type, key, value, default, edited, meta, group, order, updatedAt, updatedBy }
//               `default` is what the code says, `value` is what the site shows. While `edited` is false the
//               build keeps `value` equal to the code default, so the database always holds the live content.
//   pages       every built page: { _id: path, title, description } (the code defaults)
//   seo         Google settings per page: { _id: path, title, description, noindex, ogImage, canonical, focus }
//   settings    { _id: "google" } verification and analytics, { _id: "redirects", list }, { _id: "secret" }
//   revisions   earlier versions of a block or text: { ref, value, at, by } (latest 25 per item)
//   enquiries   form submissions from the website
//   users       admin panel users (scrypt password hashes)
//   activity    who changed what and when
//   media.*     uploaded images (GridFS bucket "media"), served at /uploads/<name>
import { MongoClient, GridFSBucket } from "mongodb";

try { process.loadEnvFile?.(new URL("../.env", import.meta.url)); } catch { /* no .env: defaults below */ }

export const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/sublimehr";
let client = null, db = null;

export async function connect({ timeout = 4000 } = {}) {
  if (db) return db;
  client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: timeout, appName: "sublimehr-cms" });
  await client.connect();
  db = client.db();
  await Promise.all([
    db.collection("revisions").createIndex({ ref: 1, at: -1 }),
    db.collection("enquiries").createIndex({ createdAt: -1 }),
    db.collection("enquiries").createIndex({ form: 1, status: 1 }),
    db.collection("activity").createIndex({ at: -1 }),
    db.collection("users").createIndex({ username: 1 }, { unique: true }),
    db.collection("content").createIndex({ type: 1, group: 1 })
  ]);
  return db;
}
export const close = async () => { if (client) await client.close(); client = db = null; };
export const col = (name) => { if (!db) throw new Error("MongoDB is not connected"); return db.collection(name); };
export const media = () => new GridFSBucket(db, { bucketName: "media" });
export const isConnected = () => !!db;

// What the build needs: every edited value, the Google settings per page and the site-wide settings.
export async function loadSnapshot() {
  const snap = { collections: {}, texts: {}, seo: {}, settings: {} };
  for (const d of await col("content").find({ edited: true }).toArray()) {
    if (d.type === "collection") snap.collections[d.key] = d.value;
    else snap.texts[d.key] = d.value;
  }
  for (const d of await col("seo").find().toArray()) snap.seo[d._id] = d;
  const g = await col("settings").findOne({ _id: "google" });
  if (g) snap.settings = g;
  const r = await col("settings").findOne({ _id: "redirects" });
  snap.redirects = r?.list || [];
  return snap;
}

// The group a text belongs to in the panel, from its key ("home.hero.h1" → Home page).
export const TEXT_GROUPS = {
  home: "Home page", module: "Module pages", industries: "Industries page", pricing: "Pricing page", integrations: "Integrations page",
  contact: "Contact page", about: "About page", custom: "Custom development page", faq: "FAQ page", demo: "Book a demo page",
  quote: "Get pricing page", features: "Features page", footer: "Header & footer", nav: "Header & footer", forms: "Forms",
  legal: "Privacy & terms", "404": "Page not found"
};
export const groupOf = (key) => TEXT_GROUPS[key.split(".")[0]] || "Other";

// After every build: record every editable field with its current code default (new ones are inserted with the
// default as their value, untouched ones follow the code), and the list of pages.
export async function saveRegistry(reg) {
  const now = new Date(), ops = [];
  const add = (_id, type, key, def, meta, group, order) => {
    ops.push({ updateOne: { filter: { _id }, update: { $set: { type, key, default: def, meta, group, order, seenAt: now }, $setOnInsert: { value: def, edited: false, createdAt: now } }, upsert: true } });
    ops.push({ updateOne: { filter: { _id, edited: false }, update: { $set: { value: def } } } });
  };
  let i = 0;
  for (const [k, r] of Object.entries(reg.collections)) { const { default: def, key, ...meta } = r; add("c:" + k, "collection", k, def, meta, meta.group || "Other", i++); }
  for (const [k, r] of Object.entries(reg.texts)) add("t:" + k, "text", k, r.default, { plain: !!r.plain, vars: r.vars || [] }, groupOf(k), r.order);
  if (ops.length) await col("content").bulkWrite(ops, { ordered: false });
  const pops = Object.values(reg.pages).map((p) => ({ updateOne: { filter: { _id: p.path }, update: { $set: { title: p.title, description: p.description, seenAt: now } }, upsert: true } }));
  if (pops.length) await col("pages").bulkWrite(pops, { ordered: false });
}
