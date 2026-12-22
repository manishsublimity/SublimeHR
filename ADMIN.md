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

1. Install Node 20.19+ and MongoDB (local, or a free MongoDB Atlas cluster).
2. `npm install`
3. Copy `.env.example` to `.env` and fill in `MONGODB_URI`, `ADMIN_USER`, `ADMIN_PASSWORD` (10+ characters) and `ADMIN_NAME`. `.env` is never committed.
4. `npm run db:seed` loads all current content into MongoDB.
5. `npm start` and open `http://localhost:4330/admin`. The first admin user is made from `.env` when the database has no users.

`npm run dev` restarts the server when `server/` or `src/` changes.

## The panel

The rail is grouped the way an editor thinks: **Content** (Pages, Products, FAQs), **Menus, header & footer** (Menus, Header, Footer), **Inbox** (Enquiries), **Google & SEO** (Pages & titles, Search engines, Business details, Structured data, AI & answer engines, Verification, Tracking & ads, Link redirection, More settings) and **Settings** (Site details, Users, Activity log, Deleted items). Photos open from Site details and from every picture field.

Every screen has the same top bar: back, title, the screen's own buttons, **+ Quick add** (Ctrl K jumps to any screen or job), the bell (new enquiries, drafts waiting, people who asked for a new password) and your account menu. Ctrl S saves on any screen with a Save button. Lists show 10 rows a page (20, 50 or 100 can be picked and are remembered) and every row has a ⋮ menu. Help sits behind the (i) next to a label.

| Screen | What it does |
|---|---|
| Log in (Clock in) | A staff badge on a lanyard. The person on it follows the pointer, covers the eyes while the password is typed and the badge shows the typed name. Wrong details stamp "Not on the roster", right ones stamp "Clocked in 18:08". Forgot password and the reset page use the same badge. Under 768px only the headline and the badge show |
| Dashboard | Two independent columns (left: Enquiries over time, Waiting to be published, Website; right: Latest enquiries, Latest changes) so neither leaves a gap. Unread enquiries, enquiries over 7/30/90/365 days, pages ready for Google, drafts waiting, latest changes, last publish |
| Products | One card per product (Employee Management, Attendance, Payroll…): icon, Online/Offline, address, Edit and ⋮ (Preview, View, Duplicate, Move up/down, Take offline / Put online, Delete). Add product makes a new offline product with its own page. In the product editor the right column has the icon, the address (Copy, Open, Change: the old address redirects by itself) and where the product shows. Deleted products go to Deleted items and can be put back |
| Pages | Rows with name, address, what you change there, Live or Draft waiting, Edit and ⋮ (Preview, View on the website, Google & sharing). Search finds any text on the website |
| Page editor | Section tabs in page order, plain labels, link chooser for every button address (pick a page or type your own), drop zone for pictures, drag the grip to reorder list items. Buttons: Preview, Save draft (Ctrl S), Publish. Under the card: History, Back to the original, Throw away the draft |
| Menus | Every menu of the site on the left (Header menu, footer columns, legal links) with its link count; Add a footer column. On the right a link tree: drag or use the arrow keys to reorder, right/left arrow to nest under the link above, each link has words + a link chooser (pages, products, your own address). Save publishes |
| Header / Footer | Builders: the editor next to a live picture of the real header or footer, made on the server as you type. Point at a part to see what it is, click it to open its tab. Header tabs: Menu links, Drop-down panels, Button. Footer tabs: About, one tab per column (+ Column adds one), Get in touch (call, WhatsApp, email, address, each with a switch), Social links, Newsletter, Last line (copyright with {year}, legal links) |
| Google & sharing (right of each page) | Google preview and checks, focus keyword, SEO title and description with length meters, social sharing card, search rules, keywords and canonical address |
| Enquiries | Rows with ⋮ (Open, Reply by email, Mark won / in progress / spam, Delete), filters, search, CSV download |
| Pages & titles | Every page as ready / could be better / needs attention, with an Improve button and Quick edit (title and description with 60 / 160 meters, saved straight away) |
| Search engines | Let Google show the site (off = noindex everywhere), sitemap.xml switch, extra robots.txt lines with a live robots.txt preview |
| Business details | Legal name, email, phone, address and social profiles used in Google's company card, with the JSON-LD it makes |
| Structured data | Switches for Organization, WebSite, SoftwareApplication, FAQPage, BreadcrumbList, Service |
| AI & answer engines | llms.txt switch and extra lines; 10 AI crawlers (GPTBot, ClaudeBot, PerplexityBot…), off writes a Disallow |
| More settings | What the other SEO screens do not cover |
| Verification, Tracking & ads | Google and Bing codes; Google Analytics, Meta Pixel and extra head code. A sticky bar says whether everything is saved |
| Link redirection | Old address → new page, picked from the site's pages or typed. The old address is cleaned to a path (a pasted full address loses its domain, a missing / is added); empty rows are dropped; / and a page to itself are refused. Saved redirects become a 301 at once |
| Site details | Company details, Forms, Photos, Lists for apps, My account |
| Users | People cards: role, online now, last signed in, paused; ⋮ to set a new password (a one-time link or a typed password), pause or remove. Role cards say what admins and editors can do |
| Activity log | Grouped by day with filters (published, drafts, added, deleted, sign-ins) and a person filter; repeated saves fold into one row |
| Deleted items | Deleted enquiries, photos and users wait here. Put it back, or (admins) delete for good |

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

## Safety rules built in

- **Publishing** builds the site in a temporary folder and swaps the files in only when every page is ready. If a build fails, visitors keep the last good version and the panel says so.
- **Editors** can use bold, links, line breaks and similar tags in texts. Scripts, `onclick=` and `javascript:` links are refused. Admins are not limited.
- **Forms**: at most 5 enquiries per email and 20 per connection in an hour. Reference numbers are never used twice.
- **CSV export**: a cell that Excel would run as a formula gets an apostrophe in front.
- **Headers**: Content-Security-Policy, X-Frame-Options and, on https, HSTS (`server/safe.mjs`). A plain static host does not send them; set them there yourself.
- **Cookies**: Google Analytics, the Meta Pixel and scripts in "Extra code" load only after a visitor presses Accept. The words are under Pages → Privacy policy → Cookie notice.
- **Meta from the server**: `backend/google-apps-script/Code.gs` sends a Lead to Meta only when the visitor accepted. Paste the new file into Apps Script and deploy a new version, otherwise the old one keeps sending every lead.

## Deploy

Run `npm start` on any Node host (VPS with pm2, Render, Railway) with `.env` set, behind nginx or Cloudflare (`TRUST_PROXY=1`). The server serves the built site, `/admin`, the APIs and the photos on one port. A plain static host can still serve `dist/`, but then edits need a rebuild and upload.

## Adding a new editable field in code

- Text: `t("page.section.name", "Default text")` inside a template.
- Block: `c("page.section", [ ...default data ], { label: "Name in the panel", group: "Page name", help: "One line for the editor" })`.
- Run `node build.mjs`; the registry in MongoDB updates itself.
- Add the field to its page and tab in `admin/schema.js` so editors see it with a plain label.

## Live picture endpoint

`POST /admin/api/preview-page` (signed in) takes `{ page, texts, blocks }` with unsaved edits and returns `{ html }`: `server/preview.mjs` renders the page in a child process with the edits laid over the published content. The header and footer builders use it; nothing is saved.
