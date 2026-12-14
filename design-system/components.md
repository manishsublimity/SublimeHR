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
| Shell | `.adm-shell`, `.adm-rail`, `.adm-top`, `.adm-main` | 264px ink rail (brand, nav 44px rows, user + links at the bottom); under 1024px a 56px ink top bar opens the rail as a drawer |
| Page head | `.adm-head` | breadcrumb, H1, actions on the right |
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
| Pages table | `.adm-ptable` | number, page name + address, what you change, status pill, Edit (primary) and View |
| Picture field | `.adm-imgpick`, `.adm-thumb` | 64 × 44 thumbnail (8px radius) next to the address and Choose photo |

## Known component debts
- Button variants (17) do not map to the 3-size scale yet.
- Hero scene stage, demos (`dmx__*`) and form pages each carry their own card radius and padding.
- Privacy, Terms and 404 still use the old layout.
