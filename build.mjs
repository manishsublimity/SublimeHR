// Static site generator for SublimeHR. Run: node build.mjs  → outputs ./dist
// The content comes from MongoDB (what the admin panel saved) laid over the defaults in src/. With no database
// (or with --no-db) the code defaults are used, so the output is the same as before the CMS existed.
import { mkdirSync, writeFileSync, rmSync, cpSync, createWriteStream, mkdtempSync, readdirSync, readFileSync, existsSync, renameSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";
import { setCms, registry } from "./src/cms.mjs";

let DB = null, snap = {};
if (!process.argv.includes("--no-db")) {
  try {
    DB = await import("./server/db.mjs");
    await DB.connect({ timeout: 2500 });
    snap = await DB.loadSnapshot();
  } catch (e) {
    console.warn("MongoDB not reachable, building from the code defaults (" + (e.code || e.message).toString().slice(0, 80) + ")");
    DB = null;
  }
}
setCms(snap);
// the templates read the CMS while they load, so they are imported after it is filled
const { site, modules, faqs, plans, industries } = await import("./src/data.mjs");
const P = await import("./src/pages.mjs");
const { home2 } = await import("./src/home2.mjs");

const root = dirname(fileURLToPath(import.meta.url));
// The site is made in a temporary folder and moved into dist/ file by file only when every page is ready. A build
// that fails leaves the live website as it was, and visitors never meet a half-empty folder.
const dist = join(root, "dist");
const out = mkdtempSync(join(tmpdir(), "sublimehr-build-"));
process.on("exit", () => rmSync(out, { recursive: true, force: true }));
cpSync(join(root, "static"), out, { recursive: true });

const routes = [
  ["/", home2("/"), 1.0],
  ["/features/", P.features(), 0.9],
  ...modules.map((m) => [`/software/${m.slug}/`, P.moduleDetail(m), 0.8]),
  ["/industries/", P.industriesPage(), 0.8],
  ["/pricing/", P.pricing(), 0.9],
  ["/integrations/", P.integrationsPage(), 0.7],
  ["/custom-development/", P.customDev(), 0.7],
  ["/about/", P.about(), 0.6],
  ["/faq/", P.faqPage(), 0.7],
  ["/contact/", P.contact(), 0.8],
  ["/book-demo/", P.bookDemo(), 0.9],
  ["/get-pricing/", P.getPricing(), 0.8],
  ["/privacy/", P.privacy(), 0.2],
  ["/terms/", P.terms(), 0.2]
];

// Google & SEO settings from the admin panel (Search engines, Structured data, AI & answer engines, Business details).
// With nothing set, every switch is on and the pages come out exactly as the templates wrote them.
const SS = { index: true, sitemap: true, llms: true, bots: {}, ld: {}, business: {}, robotsExtra: "", llmsExtra: "", ...(snap.settings?.seo || {}) };
const LD_TYPES = { org: "Organization", website: "WebSite", software: "SoftwareApplication", faq: "FAQPage", crumbs: "BreadcrumbList", service: "Service" };
const ldOff = new Set(Object.entries(LD_TYPES).filter(([k]) => SS.ld[k] === false).map(([, t]) => t));
const B = SS.business || {};
const bizOn = ["legalName", "email", "street", "city", "region", "postal", "country", "phone"].some((k) => String(B[k] || "").trim()) || (B.sameAs || []).length;
function finish(html) {
  if (SS.index === false) html = html.replace(/<meta name="robots" content="[^"]*">/g, '<meta name="robots" content="noindex, nofollow">');
  if (SS.llms === false) html = html.replace(/<link rel="alternate" type="text\/plain" title="LLM summary" href="\/llms\.txt">/g, "");
  if (ldOff.size || bizOn) html = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, j) => {
    let d; try { d = JSON.parse(j); } catch { return m; }
    const g = (d["@graph"] || [d]).filter((n) => !ldOff.has(n["@type"]));
    for (const n of g) if (n["@type"] === "Organization" && bizOn) {
      if (B.legalName) n.legalName = B.legalName;
      if (B.email) n.email = B.email;
      if (B.phone && n.contactPoint?.[0]) n.contactPoint[0].telephone = B.phone;
      if (B.street || B.city || B.country) n.address = { "@type": "PostalAddress", ...(B.street && { streetAddress: B.street }), ...(B.city && { addressLocality: B.city }), ...(B.region && { addressRegion: B.region }), ...(B.postal && { postalCode: B.postal }), ...(B.country && { addressCountry: B.country }) };
      if ((B.sameAs || []).length) n.sameAs = B.sameAs;
    }
    if (!g.length) return "";
    return `<script type="application/ld+json">${JSON.stringify(d["@graph"] ? { ...d, "@graph": g } : g[0])}</script>`;
  });
  return html;
}

for (const [path, html] of routes) {
  const file = join(out, path, "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, finish(html));
}
writeFileSync(join(out, "404.html"), finish(P.notFound()));
const hidden = new Set(Object.entries(snap.seo || {}).filter(([, v]) => v.noindex).map(([p]) => p));
const today = new Date().toISOString().slice(0, 10);
if (SS.sitemap !== false) writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.filter(([p]) => !hidden.has(p)).map(([p, , pr]) => `  <url><loc>${site.url}${p}</loc><lastmod>${today}</lastmod><priority>${pr.toFixed(1)}</priority></url>`).join("\n")}
</urlset>
`
);

// robots.txt: the four AI crawlers listed by name stay listed; any crawler switched off gets its own Disallow
const BOTS = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"], MORE_BOTS = ["OAI-SearchBot", "Claude-SearchBot", "Applebot-Extended", "CCBot", "Bytespider", "meta-externalagent"];
writeFileSync(
  join(out, "robots.txt"),
  `User-agent: *
${SS.index === false ? "Disallow: /" : "Allow: /"}

# AI / answer-engine crawlers are welcome
${BOTS.map((b) => `User-agent: ${b}\n${SS.bots[b] === false ? "Disallow" : "Allow"}: /`).join("\n")}

${MORE_BOTS.filter((b) => SS.bots[b] === false).map((b) => `User-agent: ${b}\nDisallow: /\n\n`).join("")}${String(SS.robotsExtra || "").trim() ? String(SS.robotsExtra).trim() + "\n\n" : ""}${SS.sitemap !== false ? `Sitemap: ${site.url}/sitemap.xml\n` : ""}`
);

// llms.txt — concise, factual summary for AI answer engines (AEO/GEO)
if (SS.llms !== false) writeFileSync(
  join(out, "llms.txt"),
  `# SublimeHR

> ${site.description}

SublimeHR is a multi-tenant, cloud-based HRMS with separate Admin/HR and Employee Self-Service panels, a native mobile app, role-based permissions, and English & Arabic (RTL) support. Website: ${site.url}. Phone/WhatsApp: ${site.phone}.

## Modules
${modules.map((m) => `- [${m.name}](${site.url}/software/${m.slug}/): ${m.summary}`).join("\n")}

## Pricing
${plans.map((p) => `- ${p.name}: ${p.price} ${p.unit} — ${p.desc}`).join("\n")}

## Industries
${industries.map((i) => `- ${i.name}: ${i.blurb}`).join("\n")}

## Key pages
- [Features](${site.url}/features/)
- [Pricing](${site.url}/pricing/)
- [Integrations](${site.url}/integrations/)
- [Custom Development](${site.url}/custom-development/)
- [FAQ](${site.url}/faq/)
- [Book a demo](${site.url}/book-demo/)
- [Get pricing](${site.url}/get-pricing/)
- [Contact](${site.url}/contact/)

## FAQ
${faqs.flatMap((g) => g.items).map(([q, a]) => `- **${q}** ${a}`).join("\n")}
${String(SS.llmsExtra || "").trim() ? "\n" + String(SS.llmsExtra).trim() + "\n" : ""}`
);

writeFileSync(
  join(out, "site.webmanifest"),
  JSON.stringify(
    {
      name: "SublimeHR",
      short_name: "SublimeHR",
      start_url: "/",
      display: "standalone",
      background_color: "#FFFFFF",
      theme_color: "#2F72B8",
      icons: [{ src: "/assets/img/sublimehr-logo.png", sizes: "717x639", type: "image/png" }]
    },
    null,
    2
  )
);

// redirects for static hosts (Netlify / Cloudflare Pages format); the Node server applies them itself
if (snap.redirects?.length) writeFileSync(join(out, "_redirects"), snap.redirects.filter((r) => r.from && r.to).map((r) => `${r.from} ${r.to} 301`).join("\n") + "\n");

if (DB) {
  // photos uploaded in the panel, so dist/ also works on a static host
  const files = await DB.col("media.files").find({ "metadata.trashed": { $ne: true } }).toArray();
  if (files.length) mkdirSync(join(out, "uploads"), { recursive: true });
  for (const fl of files) await pipeline(DB.media().openDownloadStream(fl._id), createWriteStream(join(out, "uploads", fl.filename)));
  await DB.saveRegistry(registry());
  await DB.close();
}

const filesIn = (d, base = "") => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesIn(join(d, e.name), base + e.name + "/") : [base + e.name])) : []);
const made = filesIn(out).sort((a, b) => a.endsWith(".html") - b.endsWith(".html")); // styles and scripts first, then the pages that use them
for (const f of made) {
  const from = join(out, f), to = join(dist, f), fresh = readFileSync(from);
  if (existsSync(to) && readFileSync(to).equals(fresh)) continue;
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to + ".new", fresh);
  try { renameSync(to + ".new", to); } catch { copyFileSync(from, to); rmSync(to + ".new", { force: true }); } // Windows: the file is being read
}
const keep = new Set(made);
for (const f of filesIn(dist)) if (!keep.has(f)) rmSync(join(dist, f), { force: true });
(function prune(d) { for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) prune(join(d, e.name)); if (d !== dist && !readdirSync(d).length) rmSync(d, { recursive: true, force: true }); })(dist);
console.log(`Built ${routes.length + 1} pages → dist/${DB ? " (content from MongoDB)" : ""}`);
