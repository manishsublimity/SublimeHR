# SublimeHR admin panel (CMS)

Every heading, paragraph, list, card, table, FAQ, plan, module, footer link and Google title on the site can be changed from `/admin`, without touching code. Content lives in MongoDB. Each save rebuilds the static site in about half a second, so visitors still get fast, SEO-friendly HTML pages.

## How it works

```
MongoDB (content, seo, settings, enquiries, users, media)
   │  snapshot
   ▼
build.mjs ──► src/*.mjs templates (c(), t(), seo()) ──► dist/  (static HTML, sitemap, robots, llms.txt)
   ▲                                                          │
   │ rebuild after every save                                 ▼
server/index.mjs (Express) ── /admin (panel) ── /admin/api ── /api (public JSON) ── /uploads (GridFS photos)
```

- `src/cms.mjs` holds the helpers the templates use: `c(key, default, meta)` for a block (list, table, object), `t(key, default)` for one piece of text, `tf()` for text with `{placeholders}`, `seo(path, title, description)` for the page head, and `headExtra()` for Search Console, Bing and Analytics tags.
- The code keeps the original content as the default. MongoDB keeps the edited value with an `edited` flag. Fields nobody edited follow the code, so a code update still reaches them.
- With nothing edited the build output is byte-for-byte the same as the site before the CMS.
- If MongoDB is down, `node build.mjs` warns and builds from the code defaults. `npm run build:code` always builds from code.

## Setup

1. Install Node 20.6+ and MongoDB (local, or a free MongoDB Atlas cluster).
2. `npm install`
3. Copy `.env.example` to `.env` and fill in `MONGODB_URI`, `ADMIN_USER`, `ADMIN_PASSWORD` (10+ characters) and `ADMIN_NAME`. `.env` is never committed.
4. `npm run db:seed` loads all current content into MongoDB.
5. `npm start` and open `http://localhost:4330/admin`. The first admin user is made from `.env` when the database has no users.

`npm run dev` restarts the server when `server/` or `src/` changes.

## The panel

| Screen | What it does |
|---|---|
| Dashboard | Unread enquiries, enquiries over 7/30/90/365 days with a daily chart and per-form totals, pages ready for Google, fields changed, recent changes, last publish |
| Pages & content | One card per page (Home, Module pages, Industries, Pricing, Integrations, Contact, About, Custom development, FAQ, Book a demo, Get pricing, Features, Header & footer, Forms, Site settings, Privacy & terms, Page not found), plus search across every text |
| Page editor | Every text of the page grouped by section, next to a live preview (desktop or phone) that reloads after saving. Changed fields are marked, each has "Use original" and "History" |
| Block editor | Lists, cards and tables: add, duplicate, move, remove, icon picker, colour picker, photo picker, history with restore, reset to original |
| Google & SEO | Per page: Google title and description with a Google preview and character counters, focus phrase tips, share picture, canonical, hide from Google (also leaves the sitemap) |
| Enquiries | Every form entry (Book a demo, Get a quote, Contact) with search, form and status filters, detail view, status, team notes, reply by email / WhatsApp / call, Excel (CSV) download |
| Photos | Upload by drag and drop (PNG, JPG, WebP, GIF, AVIF, SVG up to 10 MB), copy address, delete. Stored in MongoDB GridFS and copied to `dist/uploads` on build |
| Site settings | Search Console and Bing codes, Google Analytics 4 ID, extra head code, 301 redirects |
| Users | Admins (everything) and editors (content, photos, SEO, enquiries); block or delete |
| Activity | Who changed what and when |

Security: scrypt passwords, signed HttpOnly SameSite cookie, sign-in locked for 15 minutes after 5 failures, password change signs out other devices, the panel is `noindex` and never cached.

## Forms

`static/assets/js/form.js` posts to `/api/leads` first. The server saves the enquiry (reference BD-/GQ-/CT-0001), then forwards it to the Google Apps Script (`site.formEndpoint`) so the Sheet and the email alerts keep working. If the site is served without this server (plain static host), the form falls back to the Apps Script, then to WhatsApp.

## Public JSON API

`GET /api/health`, `/api/content`, `/api/content/:key`, `/api/modules`, `/api/modules/:slug`, `/api/faqs`, `/api/plans`, `/api/industries`, `/api/integrations`, `/api/reports`, `/api/compare`, `/api/glance`, `/api/why`, `/api/customAreas`, `/api/process`, `/api/pages`, and `POST /api/leads`.

## Backup and move

- `npm run db:export` writes all content, SEO and settings to `database/sublimehr-content.json`.
- `npm run db:import -- --yes` loads that file into another database.
- `npm run admin:create -- <username> <password> [admin|editor]` adds a user or resets a password.

## Deploy

Run `npm start` on any Node host (VPS with pm2, Render, Railway) with `.env` set, behind nginx or Cloudflare (`TRUST_PROXY=1`). The server serves the built site, `/admin`, the APIs and the photos on one port. A plain static host can still serve `dist/`, but then edits need a rebuild and upload.

## Adding a new editable field in code

- Text: `t("page.section.name", "Default text")` inside a template.
- Block: `c("page.section", [ ...default data ], { label: "Name in the panel", group: "Page name", help: "One line for the editor" })`.
- Run `node build.mjs`; the registry in MongoDB updates itself and the field shows up in the panel.
