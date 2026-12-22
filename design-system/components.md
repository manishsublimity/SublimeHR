# Component registry

Reuse before you build. A repeated section is the same class everywhere, variants use modifiers.

| Component | Class / source | Anatomy and spacing | Pages |
|---|---|---|---|
| Module card | `.md` (`src/home2.mjs`, `src/modpage.mjs`, `src/pages.mjs`; CSS in `navmenu.css`, block "round nine") | grid 48px icon + name row; 14px; description (clamp 4); 14px; pill button bottom. Hover: `ul` slides up from the bottom at its own height. 22px padding. | home, features hub, related modules on every module page |
| Module hero | `hero(m)` in `modpage.mjs` | stage with cast, chips, headline, two CTAs | all module pages and the redesigned pages |
| Before / after | `.mba` (`before(m)` in `modpage.mjs`, JS in `mod2.js`, CSS at the end of `mod10.css`) | left card (headline, three pills, two stat tiles, one button); right scene (chaos collage on a tiled floor, thought bubble, Subi tidies, a screen lists problem and solution) | 10 module pages |
| Closing band | `closeBand(o)` / `.mbk` | headline, cast wave, card with 2 links | module and redesigned pages |
| Features rows | `.frow` | icon, title, tagline, summary, benefits, "Includes" box, demo button | features hub |
| Industry stack | `.istk` | pills nav, 9 coloured cards | industries |
| Lamp (day / night) | `.lamp`, `static/assets/js/lamp.js` | fixed top right; unique class prefix `lamp__`, `lfx`; never reuse `nudge`, `menu`, `go` | every page |
| Subi guide | `[data-guide]` | bottom right, bubble, menu | every page |

## Admin panel (`/admin`, `admin/admin.css`, every class prefixed `adm-`)

Same tokens as the site: Unbounded headings, Figtree body, ink rail, `--world` blue for the current item and primary buttons, sun yellow for "changed" and unread counts, 28px radius with one 8px corner, pill buttons 52 / 44 / 36, spacing 4 to 96. Panel background is paper `#F5F7FC`.

| Component | Class | Anatomy |
|---|---|---|
| Shell | `.adm-shell`, `.adm-rail`, `.adm-main` | 264px ink rail (brand, grouped 44px nav rows); under 1024px the burger in the top bar opens the rail as a drawer |
| Top bar | `.tb`, `.tb-h1`, `.tb-sub`, `.tb-acts`, `.tb-qa`, `.tb-ib`, `.tb-me`, `.tb-pop`, `.tb-note` | sticky, min 68px: burger / back, title + one line, page actions, + Quick add (Ctrl K), bell with count, user chip with menu; under 1280px Quick add and the chip shrink to icons; under 768px icons sit on row 1, title row 2, actions row 3 |
| Quick add | `.qa-dlg`, `.qa-row` | Ctrl K palette: search, arrow keys, jobs and screens |
| Row menu | `.km`, `.km__btn`, `.km__list`, `.km__it` (`.is-bad` for delete) | 36px ⋮ button, 230px menu, 40px rows with icon |
| Tooltip | `.tt`, `.tt-box` | (i) 22px, opens on hover, focus or tap; ink box max 280px |
| List row | `.tbar`, `.pl`, `.pl-row` (`--enq`, `--seo`, `--bin`) | toolbar (search, filter chips, select); 40px icon, name + address, what, pill, time, action, ⋮; extra columns drop under 1280 / 768px |
| Pagination | `.pgn`, `.pgn__b`, `.pgn__per` | "Showing a–b of n", 36px page buttons, rows per page 10/20/50/100 (remembered) |
| Empty state | `.es` | 56px icon tile, title, one line, one button |
| What is this | `.wi` | top of settings screens: 48px icon, one plain sentence, optional link and pill |
| Setting row | `.st-card`, `.st-row`, `.st-open`, `.bd--*` | label + help left, control right (260–420px); "Open ↗" chip to the outside service; brand badge |
| Save bar | `.sb` | sticky pill at the bottom: "All changes saved" / "You have changes that are not saved" + Save (Ctrl S) |
| Switch | `.sw-t`, `.fsw`, `.tabsw` | 44 × 26px; a hidden part fades its fields (`.is-off`) |
| Quiet row | `.qrow`, `.qrow__b` | under the editor: status · History · Back to the original · Throw away the draft |
| Image field | `.ip` | dashed drop zone, 120px preview, Upload + Pick from photos, × to clear |
| Link chooser | `.lk`, `.lk__pop` | face shows name and "Group · /path"; search, group tabs, sticky group headings, custom link |
| Drag handle | `.dg` (`.is-drag`, `.is-dover`) | 28 × 36px grip; drag or arrow keys reorder |
| Header & footer preview | `.hf`, `.hf__chrome`, `.hf__stage` | browser frame with the real page scaled from 1280px; hover outline + ✎ label, click opens the tab |
| Redirections | `.rd`, `.rd__row`, `.rd__add` | old address → link chooser, × remove, dashed add row |
| People | `.ut-team`, `.ut-grid`, `.ut-card`, `.ut-add`, `.ut-rc` | avatar with online dot, role select, status, last sign-in, ⋮; dashed add tile; role cards |
| Activity log | `.al-day`, `.al-row`, `.al-ic--*`, `.al-chip`, `.al-x` | grouped by day, coloured icon per kind, item chip, avatar, time; repeats fold into ×n |
| Avatar | `.av` (`--admin`, `--s`, `--m`, `--l`) | initials, blue for admins, teal for editors |
| Login (Clock in) | `.ck`, `.ck-art`, `.ck-clock`, `.ck-sheet`, `.ck-row`, `.ck-lan`, `.ck-badge`, `.ck-f`, `.ck-stamp`, `.ck-form` (inputs still `.lg-in`, `.lg-eye`, `.lg-private`) | paper grid left with eyebrow, H1, live punch clock and a timesheet; world-blue panel right with a lanyard and a staff badge (ink top with slot, photo 88px with 22/22/22/6 corners, name, barcode, form). Stamp sits where the barcode is. Under 1024px one column, no lanyard; under 768px only H1 and badge |
| Card | `.adm-card` | white, 24px padding, stack gap 16px |
| Stat | `.adm-stat` (+ `--sun`, `--mint`, `--lilac`) | number, label, one line of context |
| Editor split | `.adm-split`, `.adm-prev` | form left, sticky live preview right (desktop / phone toggle); stacks under 1280px |
| Field | `.adm-field`, `.adm-in`, `.adm-ta`, `.adm-sel` | label row with actions, 44px input; changed value gets `.is-edited` (sun border) |
| List item editor | `.adm-item` (details), `.adm-tools` | title row with move, duplicate, remove (36px); body holds nested fields |
| Save bar | `.adm-save` | sticky at the bottom of the card: status text + primary button |
| Table | `.adm-table` (`--stack` turns rows into cards under 768px) | |
| Google preview | `.adm-serp` | address, blue title, grey description |
| Dialog | `.adm-dlg` | history, icon picker, photo picker, enquiry detail; `--wide` (1200px) for the page preview |
| Rail groups | `.adm-nav__lbl` | sentence-case group label (Content, Menus, Inbox, Settings) above its 44px rows |
| Page editor | `.adm-ed` (`--solo` without the Google panel) | content card left, 400px Google & sharing panel right (sticky); one column under 1280px; solo screens max 880px |
| Section tabs | `.adm-tabs`, `.adm-tab`, `.adm-tabsel` | 36px pills in page order, current one ink; under 768px a select replaces them; each tab opens with `.adm-tababout` (paper box, one plain sentence) |
| Field group | `.adm-group` (fieldset) | 16px inner radius with one 4px corner, 16px padding, legend as label |
| Row editor | `.adm-item` + `.adm-item__n` + `.adm-rowgrid` | numbered title row; body is a grid of fields, 220px minimum per column |
| Google & sharing | `.adm-seo`, `.adm-seo__sec`, `.adm-checks`, `.adm-meter`, `.adm-share`, `.adm-rule` | collapsible sections (Google, Social sharing, Search rules, Advanced); 4px length meter (mint in range, sun short, coral-red long); share card 1200 × 630; rules are a 22px checkbox with a bold line and one help line |
| Pages list | `.pl-row` | replaces the old `.adm-ptable`: name + address, what you change, status pill, Edit and ⋮ (Preview, View, Google & sharing) |
| Picture field | `.adm-imgpick`, `.adm-thumb` | 64 × 44 thumbnail (8px radius) next to the address and Choose photo |

## Consent

| Component | Class | Anatomy |
|---|---|---|
| Cookie notice | `.cookienote`, `__title`, `__text`, `__row`, `__btn`, `__btn--yes` | fixed card, title, one text with the Privacy link, Reject and Accept side by side. Made by `static/assets/js/consent.js`; on every page while a tracking tool is on. `.ck` is the home page clock: never use it here |
| Form consent row | `.cf-field.cf-agree` | tick box and one line, last row of the three forms, error under it |

## Known component debts
- Button variants (17) do not map to the 3-size scale yet.
- Hero scene stage, demos (`dmx__*`) and form pages each carry their own card radius and padding.
- Privacy, Terms and 404 still use the old layout.

## Admin v3: products, menus, builders, SEO

| Component | Class | Anatomy |
|---|---|---|
| Product cards | `.pr-grid`, `.pr-card`, `.pr-card__ic`, `.pr-pill` | 48px icon, Online / Offline pill, ⋮, name, short line, address, Edit |
| Product editor side | `.pe-col`, `.pe-card` | right column of the product editor: Icon, Address (Copy, Open, Change), Where it shows, then Google & sharing |
| Menu list | `.mn`, `.mn-list`, `.mn-item`, `.mn-pane` | menus on the left with link counts, pane on the right with Used in pills |
| Link tree | `.mt`, `.mt__row`, `.mt__acts` (116px), `.mt__kids` | grip, words, link chooser, nest / unnest / sub-link / icon / remove; under 600px (container query) the chooser goes under the words |
| Live builder state | `.hf__state` | "Live picture" status above the iframe |
| Add tab | `.adm-tab--add` | dashed pill, + Column |
| Code box | `.st-code` | robots.txt / JSON-LD preview, mono 13px on paper |
| Search engine rows | `.sm-*` | switch rows in the SEO screens |
| Notes | `.adm-note`, `.adm-note--bad` | one-line paper note, red variant for a problem |
