// Static site generator for SublimeHR. Run: node build.mjs  → outputs ./dist
// The content comes from MongoDB (what the admin panel saved) laid over the defaults in src/. With no database
// (or with --no-db) the code defaults are used, so the output is the same as before the CMS existed.
import { mkdirSync, writeFileSync, rmSync, cpSync, createWriteStream } from "node:fs";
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
const out = join(root, "dist");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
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

for (const [path, html] of routes) {
  const file = join(out, path, "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
writeFileSync(join(out, "404.html"), P.notFound());
const hidden = new Set(Object.entries(snap.seo || {}).filter(([, v]) => v.noindex).map(([p]) => p));
const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.filter(([p]) => !hidden.has(p)).map(([p, , pr]) => `  <url><loc>${site.url}${p}</loc><lastmod>${today}</lastmod><priority>${pr.toFixed(1)}</priority></url>`).join("\n")}
</urlset>
`
);

writeFileSync(
  join(out, "robots.txt"),
  `User-agent: *
Allow: /

# AI / answer-engine crawlers are welcome
User-agent: GPTBot
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /

Sitemap: ${site.url}/sitemap.xml
`
);

// llms.txt — concise, factual summary for AI answer engines (AEO/GEO)
writeFileSync(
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
`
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
  const files = await DB.col("media.files").find().toArray();
  if (files.length) mkdirSync(join(out, "uploads"), { recursive: true });
  for (const fl of files) await pipeline(DB.media().openDownloadStream(fl._id), createWriteStream(join(out, "uploads", fl.filename)));
  await DB.saveRegistry(registry());
  await DB.close();
}
console.log(`Built ${routes.length + 1} pages → dist/${DB ? " (content from MongoDB)" : ""}`);
