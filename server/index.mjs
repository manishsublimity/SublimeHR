// SublimeHR web server: the website (dist/), the admin panel (/admin), the JSON API (/api) and uploaded photos.
//   npm start            (PORT, MONGODB_URI, ADMIN_USER, ADMIN_PASSWORD in .env; see .env.example)
import express from "express";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { connect, col, media } from "./db.mjs";
import { initSecret, bootstrapOwner } from "./auth.mjs";
import { rebuild } from "./builder.mjs";
import publicApi from "./api-public.mjs";
import adminApi from "./api-admin.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist"), adminDir = join(root, "admin");
const PORT = +process.env.PORT || 4321;

try { await connect(); } catch (e) {
  console.error(`Cannot reach MongoDB (${process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/sublimehr"}). Start MongoDB first.\n${e.message}`);
  process.exit(1);
}
await initSecret();
const note = await bootstrapOwner();
if (note) console.log(note);

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY ? +process.env.TRUST_PROXY || process.env.TRUST_PROXY : "loopback");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (req.path.startsWith("/admin")) { res.setHeader("X-Robots-Tag", "noindex, nofollow"); res.setHeader("X-Frame-Options", "SAMEORIGIN"); res.setHeader("Cache-Control", "no-store"); }
  next();
});

// API
app.use("/api", publicApi);
app.use("/admin/api", adminApi);
app.use(["/api", "/admin/api"], (req, res) => res.status(404).json({ ok: false, error: "No such address in the API." }));
app.use("/admin", express.static(adminDir, { index: "index.html" }));

// uploaded photos (from MongoDB, so they work before the next build too)
app.get("/uploads/:name", async (req, res, next) => {
  const f = await col("media.files").findOne({ filename: req.params.name, "metadata.trashed": { $ne: true } });
  if (!f) return next();
  res.setHeader("Content-Type", f.metadata?.type || "application/octet-stream");
  res.setHeader("Cache-Control", "public, max-age=86400");
  if (f.metadata?.type === "image/svg+xml") res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'");
  media().openDownloadStream(f._id).on("error", next).pipe(res);
});

// redirects set in the panel (old address -> new address, 301)
let redirects = new Map(), redirectsAt = 0;
app.use(async (req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  if (Date.now() - redirectsAt > 5000) {
    const d = await col("settings").findOne({ _id: "redirects" });
    redirects = new Map((d?.list || []).map((x) => [x.from.replace(/\/$/, "") || "/", x.to]));
    redirectsAt = Date.now();
  }
  const to = redirects.get(req.path.replace(/\/$/, "") || "/");
  to ? res.redirect(301, to) : next();
});

// the website
app.use(express.static(dist, { extensions: ["html"], setHeaders: (res, p) => { if (p.endsWith(".html")) res.setHeader("Cache-Control", "no-cache"); } }));
app.use((req, res) => { res.status(404); existsSync(join(dist, "404.html")) ? res.sendFile(join(dist, "404.html")) : res.send("Not found"); });

// build once at start so dist/ matches the database
const b = await rebuild();
console.log(b.ok ? `Site built in ${b.ms} ms.` : "The first build failed, see above.");
app.listen(PORT, () => console.log(`SublimeHR running: website http://localhost:${PORT}/  admin http://localhost:${PORT}/admin/`));
