// Public JSON API: the live content for other apps (mobile app, partner sites) and the website forms.
//   GET  /api/health
//   GET  /api/content               every block and text, as the site shows them
//   GET  /api/content/:key          one block (modules, faqs, plans, ...) or text (home.hero.h1)
//   GET  /api/modules[/:slug]  /api/faqs  /api/plans  /api/industries  /api/integrations  /api/reports
//   GET  /api/pages                 every page with its Google title and description
//   POST /api/leads                 a website form (book a demo, get a quote, contact)
import express from "express";
import { col, isConnected } from "./db.mjs";

const router = express.Router();
const MAX_PER_HOUR = 5;
const recent = new Map(); // email -> [timestamps]

async function current(key) {
  const d = (await col("content").findOne({ _id: "c:" + key })) || (await col("content").findOne({ _id: "t:" + key }));
  return d ? d.value : undefined;
}

router.get("/health", (req, res) => res.json({ ok: true, service: "SublimeHR CMS", db: isConnected() }));

router.get("/content", async (req, res) => {
  const out = { blocks: {}, texts: {} };
  for (const d of await col("content").find({}, { projection: { type: 1, key: 1, value: 1 } }).toArray()) (d.type === "collection" ? out.blocks : out.texts)[d.key] = d.value;
  res.json(out);
});
router.get("/content/:key", async (req, res) => {
  const v = await current(req.params.key);
  v === undefined ? res.status(404).json({ ok: false, error: "Unknown key" }) : res.json(v);
});

for (const key of ["modules", "faqs", "plans", "industries", "integrations", "reports", "compare", "glance", "why", "customAreas", "process"]) {
  router.get("/" + key, async (req, res) => res.json((await current(key)) ?? []));
}
router.get("/modules/:slug", async (req, res) => {
  const m = ((await current("modules")) || []).find((x) => x.slug === req.params.slug);
  m ? res.json(m) : res.status(404).json({ ok: false, error: "No such module" });
});
router.get("/pages", async (req, res) => {
  const seo = Object.fromEntries((await col("seo").find().toArray()).map((s) => [s._id, s]));
  res.json((await col("pages").find().sort({ _id: 1 }).toArray()).map((p) => ({ path: p._id, title: seo[p._id]?.title || p.title, description: seo[p._id]?.description || p.description, noindex: !!seo[p._id]?.noindex })));
});

// ---- website forms ----------------------------------------------------------------------------
const FORMS = { book_demo: "Book a demo", request_quote: "Get a quote", contact_sales: "Contact", newsletter: "Newsletter" };
const clip = (v, n = 2000) => String(v ?? "").trim().slice(0, n);

router.post("/leads", express.text({ type: "*/*", limit: "64kb" }), async (req, res) => {
  let p;
  try { p = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {}; } catch { return res.status(400).json({ ok: false, errors: ["Invalid request."] }); }
  if (p.website) return res.json({ ok: true }); // honeypot: pretend all is well
  const form = FORMS[p.intent] ? p.intent : "contact_sales";
  const errors = [];
  const email = clip(p.email, 200).toLowerCase();
  const news = form === "newsletter"; // the footer sign-up asks for an email only
  if (!news && !clip(p.name)) errors.push("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.push("Please enter a valid email.");
  if (!news && !/\d{6,}/.test(String(p.phone || "").replace(/\D/g, ""))) errors.push("Please enter a valid phone number.");
  if (!news && form !== "contact_sales" && !clip(p.company)) errors.push("Please enter your company.");
  if (errors.length) return res.status(422).json({ ok: false, errors });
  const now = Date.now(), times = (recent.get(email) || []).filter((t) => now - t < 3600e3);
  if (times.length >= MAX_PER_HOUR) return res.status(429).json({ ok: false, errors: ["Too many requests from this email. Please try again in an hour."] });
  times.push(now); recent.set(email, times);

  const count = await col("enquiries").countDocuments({ form });
  const prefix = { book_demo: "BD", request_quote: "GQ", contact_sales: "CT", newsletter: "NL" }[form];
  const doc = {
    ref: `${prefix}-${String(count + 1).padStart(4, "0")}`, form, formName: FORMS[form], status: "new", createdAt: new Date(),
    name: clip(p.name, 200), email, phone: clip(p.phone, 60), company: clip(p.company, 200), size: clip(p.size, 40), industry: clip(p.industry, 100),
    plan: clip(p.plan, 60), modules: clip(p.modules, 600), customization: clip(p.customization, 100), demoDate: clip(p.demo_date, 80), message: clip(p.message, 4000),
    page: clip(p.page, 300), referrer: clip(p.referrer, 300), utm: { source: clip(p.utm_source, 100), medium: clip(p.utm_medium, 100), campaign: clip(p.utm_campaign, 100) },
    ip: req.ip, userAgent: clip(req.headers["user-agent"], 300), notes: ""
  };
  await col("enquiries").insertOne(doc);

  // also send it on to the Google Apps Script (sheet + email alerts), if one is set in Company details
  const site = await current("site");
  const endpoint = site?.formEndpoint;
  if (!news && endpoint && /^https:\/\/script\.google\.com\//.test(endpoint)) {
    fetch(endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...p, client_ip: req.ip }), redirect: "follow", signal: AbortSignal.timeout(15000) })
      .then((r) => r.json()).then((r) => col("enquiries").updateOne({ _id: doc._id }, { $set: { forwarded: !!r?.ok, forwardedAt: new Date() } }))
      .catch((e) => col("enquiries").updateOne({ _id: doc._id }, { $set: { forwarded: false, forwardError: String(e.message || e).slice(0, 200) } }));
  }
  res.json({ ok: true, ref: doc.ref });
});

export default router;
