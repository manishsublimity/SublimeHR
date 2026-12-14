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

The rail is grouped the way an editor thinks: **Content** (Pages, Software modules, FAQs, Photos), **Menus** (Header menu, Footer menu), **Inbox** (Enquiries) and **Settings** (Site settings, Google & SEO, Link redirection, Users, Activity log).

| Screen | What it does |
|---|---|
| Dashboard | Unread enquiries, enquiries over 7/30/90/365 days with a daily chart and per-form totals, pages ready for Google, drafts waiting to be published, latest changes, last publish |
| Pages | A table of every page: number, name and address, what you change there, status (Live or Draft waiting), Edit and View. Search finds any text on the website and opens the right page and section |
| Page editor | The page's sections as tabs **in the order they appear on the website** (Home: Banner, Industry stories, Dashboard, Industry rhythm, Phone walkthrough, One day, Try it live, Flip cards, Role screens, Modules, Why SublimeHR, Numbers, Ask Subi, Closing band, Subi & sound). Each tab starts with one plain sentence about the section, then fields with human labels and help ("Main title", "Job titles of the seven people", "What it says"). Lists are numbered cards with move, duplicate and remove; lists of short lines are one per line; icons, colours and photos have pickers; comparison cells are Tick, Dash or Words. Buttons: View page, Preview (desktop or phone), History (every field of the page), Back to the original, Save draft, Publish changes |
| Google & sharing (right of each page) | **Google**: preview, checks (title and description length, brand, focus keyword), focus keyword, SEO title and meta description with length meters. **Social sharing**: share card preview, title, description and picture for Facebook, WhatsApp and LinkedIn, and separate X fields that fall back to them. **Search rules** (this page only): hide from Google, do not follow links, no text under the title, keep pictures out of Google Images, no saved copy, no share preview. **Advanced**: keywords, canonical address |
| Software modules | The ten module pages, each with its own editor (Banner, Problem & solution, Features, Before & after, Capabilities, Live demo or Flip cards, Where it shines, FAQs), plus the headings all module pages share. A module screen saves only its own module, so two people can work on two modules at once |
| Drafts | Save draft keeps changes without touching the website; the page shows "Draft waiting" and the dashboard lists it. Publish changes puts the draft and anything new live in one step; Throw away the draft drops it |
| Header menu / Footer menu | Menu bar words and drop-downs; text under the footer logo, link columns (drag order with the arrows), legal links |
| Google & SEO | Ready / could be better / needs attention for every page, how it shows in Google, what to improve, and an Improve button that opens the page's Google panel |
| Enquiries | Every form entry (Book a demo, Get a quote, Contact) with search, form and status filters, detail view, status, team notes, reply by email / WhatsApp / call, Excel (CSV) download |
| Photos | Upload by drag and drop (PNG, JPG, WebP, GIF, AVIF, SVG up to 10 MB), copy address, delete. Stored in MongoDB GridFS and copied to `dist/uploads` on build |
| Site settings | Cards for Company details, Forms, Google & SEO, Google codes & analytics, Link redirection, Header menu, Footer menu, Photos, Users, Activity log, Lists for apps |
| Users | Admins (everything) and editors (content, photos, SEO, enquiries); block or delete |
| Activity log | Who changed, drafted, published or reset what, and when |

What each editor screen shows (pages, tabs, labels, help) is written in `admin/schema.js`. To show a new field, add one line there: `T("key", "Label", "help")` for a text or `B("key", "Label", "help", shape)` for a list or object.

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
- Run `node build.mjs`; the registry in MongoDB updates itself.
- Add the field to its page and tab in `admin/schema.js` so editors see it with a plain label.
