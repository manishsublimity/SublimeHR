// What each editor screen shows: the page, its sections (tabs, in page order) and every field with a plain label.
// A field points at a text (t) or at a block (b). Blocks are described by a shape:
//   "lines"                         a list of short texts, edited one per line
//   { rows: [col, ...] }            a list of rows with fixed parts (cols); col = "Label" or { label, type, help, options }
//   { fields: [ {k, label, ...} ] }  a set of named fields
//   { items: [ {k, label, ...} ], title: "k", add: "Add ..." }  a list of cards, each with named fields
// Field types: text (default), long, html, icon, color, number, image, select, lines, rows, object, tuple.
// Anything a shape leaves out (technical parts such as the stage HTML) is kept as it is.

const T = (key, label, help = "", o = {}) => ({ t: key, label, help, ...o });
const B = (key, label, help, shape, o = {}) => ({ b: key, label, help, shape, ...o });

const CAST = ["Aisha", "Karan", "Nadia", "Omar", "Priya", "Ravi", "Sara"];
const COLOURS = ["sun", "lilac", "mint", "coral", "ink", "white"];
const ICON = { label: "Icon", type: "icon" };

// the office scene in a page banner: the name badge, the three people and the chips
const scene = (base = "_hero") => ({
  k: base, label: "The office scene", type: "object", help: "The little office next to the title: the badge in the window, the three people and the floating chips.",
  fields: [
    { k: "who", label: "Badge in the window", type: "tuple", cols: ["Initials or figure", "Name", "Small line"] },
    { k: "pct", label: "Word next to the progress figure", optional: true },
    { k: "cast", label: "The three people", type: "rows", fixed: true, cols: [{ label: "Who", type: "select", options: CAST }, "Name tag"] },
    { k: "chips", label: "Floating chips", type: "rows", fixed: true, cols: [ICON, "Text"] }
  ]
});
const heroShape = (withScene = true) => ({
  fields: [
    { k: "tagline", label: "Main title", help: "The biggest line of the page (the H1)." },
    { k: "summary", label: "Paragraph under the title", type: "long" },
    { k: "name", label: "Name on the little window", help: "Also used in the page menu." },
    { k: "icon", label: "Icon of the little window", type: "icon" },
    { k: "features", label: "Lines in the little window", type: "lines", help: "One per line. The first four show, ticking one by one." },
    ...(withScene ? [scene()] : [])
  ]
});
const closeShape = {
  fields: [
    { k: "title", label: "Title" },
    { k: "lead", label: "Paragraph", type: "long" },
    { k: "say", label: "What Aisha says", help: "The speech bubble next to her." },
    { k: "card", label: "Card heading" },
    { k: "links", label: "Links in the card", type: "rows", cols: ["Words on the link", { label: "Opens (address)", help: "/contact/ or a full address" }] },
    { k: "small", label: "Small line under the links" }
  ]
};
const hero = (slug) => ({ id: "banner", name: "Banner", about: "The title, the paragraph and the little office at the top of the page.", fields: [B(`page.${slug}.hero`, "Banner", "", heroShape())] });
const close = (slug) => ({ id: "closing", name: "Closing band", about: "The last band of the page: title, paragraph, Aisha's bubble and the card with two links.", fields: [B(`page.${slug}.close`, "Closing band", "", closeShape)] });
const agreeText = T("forms.agree", "Consent line beside the tick box", "Shared by all three forms. The link to the Privacy Policy follows it by itself.");
const cookieTexts = [T("legal.cookieTitle", "Title"), T("legal.cookieText", "Text", "The link to the Privacy Policy follows it by itself."), T("legal.cookieLink", "Link words"), T("legal.cookieYes", "Accept button"), T("legal.cookieNo", "Reject button"), T("legal.cookieSettings", "Link in the footer")];
const legalTexts = [T("legal.updated", "Last updated line"), T("legal.contactTitle", "Contact box title"), T("legal.contactText", "Contact box text", "The phone number follows it by itself."), T("legal.contactOr", "Text after the phone number", "", { html: true })];
const legalShape = {
  fields: [
    { k: "title", label: "Page title" },
    { k: "intro", label: "Line under the title", type: "long" },
    { k: "sections", label: "Sections", type: "rows", cols: ["Heading", { label: "Paragraphs", type: "lines", help: "One paragraph per line." }] }
  ]
};

export const PAGES = [
  {
    id: "home", name: "Home page", path: "/", seo: "/", what: "Banner and every section of the home page",
    tabs: [
      { id: "banner", name: "Banner", about: "The big title, the line under it and the two buttons at the top of the home page. The office behind changes with the industry picked.", fields: [
        T("home.hero.h1", "Main title", "The biggest line of the page (the H1)."),
        T("home.hero.fact", "Line under the title"),
        T("home.hero.cta", "Main button"), T("home.hero.link", "Link next to the button"),
        T("home.hero.pick", "Industry picker: label"), T("home.hero.pickSmall", "Industry picker: small line"),
        T("home.hero.tip", "Subi's tip on the banner", "Shows when Subi points at this section.")] },
      { id: "industries", name: "Industry stories", about: "Each industry changes the banner office: its colour, its line, the job titles, the live feed and the six needs around the character.", fields: [
        B("home.industries", "Industries", "", { title: "name", add: "Add an industry", items: [
          { k: "name", label: "Industry name" }, { k: "icon", label: "Icon", type: "icon" },
          { k: "color", label: "Colour of the office", type: "color" }, { k: "on", label: "Text colour on it", type: "color" },
          { k: "lead", label: "Line for this industry", type: "long", help: "Shows under the main title when this industry is picked." },
          { k: "roles", label: "Job titles of the seven people", type: "lines", help: "Seven lines, in the order the people stand." },
          { k: "pains", label: "The usual headaches", type: "lines", help: "Three lines, shown in the Industry rhythm section." },
          { k: "needs", label: "Needs around the character", type: "rows", cols: [ICON, "Title", { label: "What it says", type: "long" }], help: "Six, in a circle around the character." },
          { k: "events", label: "Live feed lines", type: "rows", cols: [{ label: "Person (0 to 6)", type: "number" }, "What happened", { label: "Kind", type: "select", options: ["in", "leave", "swap", "other"] }] },
          { k: "props", label: "What each person holds", type: "lines", help: "Seven icon names, in the same order as the job titles." },
          { k: "hats", label: "What each person wears", type: "lines", help: "Seven lines: none, tie, headset, helmet, cap…" }] })] },
      { id: "dashboard", name: "Dashboard", about: "\"Behind every character, one dashboard\": the title, paragraph, three points and the link beside the dashboard.", fields: [
        T("home.prod.title", "Title"), T("home.prod.lead", "Paragraph", "", { long: true }),
        T("home.prod.point1", "Point 1"), T("home.prod.point2", "Point 2"), T("home.prod.point3", "Point 3"),
        T("home.prod.cta", "Link under the points"), T("home.prod.tip", "Subi's tip")] },
      { id: "rhythm", name: "Industry rhythm", about: "\"Every industry has its own rhythm\": the character with the needs around them. The needs and headaches come from Industry stories.", fields: [
        T("home.rhythm.title", "Title"), T("home.rhythm.sub1", "Heading over the headaches"), T("home.rhythm.sub2", "Heading over the modules"),
        T("home.rhythm.hint", "Hint line"), T("home.rhythm.say", "What the character says"), T("home.rhythm.tip", "Subi's tip")] },
      { id: "phone", name: "Phone walkthrough", about: "The phone that plays the employee app by itself, with its steps.", fields: [
        T("home.movie.title", "Title"), T("home.movie.lead", "Paragraph", "", { long: true }), T("home.movie.say", "What the character says"), T("home.movie.tip", "Subi's tip"),
        B("home.appSteps", "Steps on the phone", "In playing order.", { rows: [ICON, "Step", { label: "Line under it", type: "long" }] })] },
      { id: "day", name: "One day", about: "Aisha's working day on a timeline, from clock-in to payslip.", fields: [
        T("home.day.title", "Title"), T("home.day.lead", "Paragraph", "", { long: true }), T("home.day.tip", "Subi's tip"),
        B("home.dayStops", "Stops on the timeline", "", { rows: [{ label: "Place on the line (%)", type: "number" }, "Time", "Title", { label: "Text", type: "long" }] })] },
      { id: "lab", name: "Try it live", about: "The six small working demos. Each has a title and one line.", fields: [
        T("home.lab.title", "Title"), T("home.lab.lead", "Paragraph", "", { long: true }), T("home.lab.tip", "Subi's tip"),
        T("home.lab.clockTitle", "Demo 1: title"), T("home.lab.clockText", "Demo 1: line"),
        T("home.lab.leaveTitle", "Demo 2: title"), T("home.lab.leaveText", "Demo 2: line"),
        T("home.lab.payTitle", "Demo 3: title"), T("home.lab.payText", "Demo 3: line"),
        T("home.lab.permTitle", "Demo 4: title"), T("home.lab.permText", "Demo 4: line"),
        T("home.lab.hereTitle", "Demo 5: title"), T("home.lab.hereText", "Demo 5: line"),
        T("home.lab.rosterTitle", "Demo 6: title"), T("home.lab.rosterText", "Demo 6: line")] },
      { id: "flip", name: "Flip cards", about: "\"Things you didn't know HR could do\": cards with a question on the front and the answer on the back.", fields: [
        T("home.peek.title", "Title"), T("home.peek.lead", "Paragraph", "", { long: true }), T("home.peek.tip", "Subi's tip"),
        B("home.peeks", "Cards", "", { rows: [{ label: "Question (front)", type: "long" }, { label: "Answer (back)", type: "long" }, "Badge on the back", { label: "Colour", type: "select", options: COLOURS }] })] },
      { id: "roles", name: "Role screens", about: "\"Everyone sees a different company\": one tab per role, each with its character and line.", fields: [
        T("home.roles.title", "Title"), T("home.roles.lead", "Paragraph", "", { long: true }), T("home.roles.tip", "Subi's tip"),
        B("home.roles", "Roles", "", { rows: ["Role", { label: "Character (0 to 6)", type: "number" }, { label: "Line", type: "long" }] })] },
      { id: "modules", name: "Modules", about: "The ten module cards and the moving ticker. Module names and lines are edited under Software modules.", fields: [
        T("home.mods.title", "Title"), T("home.mods.link", "Link to all features"), T("home.mods.more", "Link on each card"), T("home.mods.tip", "Subi's tip"),
        B("home.ticker", "Ticker, second row", "The first row shows the module names by itself.", "lines")] },
      { id: "why", name: "Why SublimeHR", about: "\"Little things that save HR time\": six cards and a link.", fields: [
        T("home.why.title", "Title"), T("home.why.cta", "Link under the cards"),
        B("why", "Cards", "", { rows: [ICON, "Title", { label: "Text", type: "long" }] }),
        B("home.why.tags", "Work styles on the first card", "", "lines")] },
      { id: "numbers", name: "Numbers", about: "Four figures with a label and a line each. The figures count from the site itself.", fields: [
        T("home.score.n1", "Figure 1: label"), T("home.score.s1", "Figure 1: line"),
        T("home.score.n2", "Figure 2: label"), T("home.score.s2", "Figure 2: line"),
        T("home.score.n3", "Figure 3: label"), T("home.score.s3", "Figure 3: line"),
        T("home.score.n4", "Figure 4: label"), T("home.score.s4", "Figure 4: line")] },
      { id: "ask", name: "Ask Subi", about: "The chat where visitors pick a question. The answers come from the FAQ page.", fields: [
        T("home.ask.title", "Title"), T("home.ask.lead", "Paragraph"), T("home.ask.hello", "Subi's first message"),
        T("home.ask.popular", "Heading over the questions"), T("home.ask.note", "Note under the chat"), T("home.ask.placeholder", "Text inside the empty box", "", { plainOnly: true }), T("home.ask.tip", "Subi's tip"),
        B("homeFaqIds", "Questions offered here", "One per line. Each must match a question on the FAQ page word for word.", "lines")] },
      { id: "closing", name: "Closing band", about: "\"Meet your workforce\": the last band with the booking card.", fields: [
        T("home.meet.title", "Title"), T("home.meet.lead", "Paragraph"),
        T("home.meet.point1", "Point 1"), T("home.meet.point2", "Point 2"), T("home.meet.point3", "Point 3"),
        T("home.meet.cta", "Main button"), T("home.meet.link", "Link next to it"), T("home.meet.alt", "Line under the buttons", "", { html: true }),
        T("home.meet.pop1", "Pop-up 1"), T("home.meet.pop2", "Pop-up 2"), T("home.meet.pop3", "Pop-up 3"), T("home.meet.tip", "Subi's tip")] },
      { id: "subi", name: "Subi & sound", about: "The Subi helper in the corner and the sound nudge.", fields: [
        T("home.subi.label", "Subi's button"), T("home.subi.menuTitle", "Heading of Subi's menu"), T("home.sound.nudge", "Sound nudge"),
        B("home.subiMenu", "Subi's menu", "The first part is what the item does: leave it as it is.", { rows: [{ label: "Action (do not change)", readonly: true }, ICON, "Label"] })] }
    ]
  },
  {
    id: "features", name: "Features", path: "/features/", seo: "/features/", what: "The modules overview, the rows and the reports",
    tabs: [hero("features"),
      { id: "grid", name: "Modules grid", about: "The ten module tiles under the banner.", fields: [T("features.grid.title", "Title"), T("features.grid.lead", "Line under the title")] },
      { id: "rows", name: "Module rows", about: "One row per module. The content of each row comes from Software modules.", fields: [T("features.rows.title", "Title"), T("features.rows.includes", "Label over the feature list"), T("features.rows.try", "Demo button"), T("features.rows.tip", "Subi's tip")] },
      { id: "reports", name: "Reports", about: "The report types, also used on the Reports & Analytics page.", fields: [T("features.reports.title", "Title"), T("features.reports.tip", "Subi's tip"),
        B("reports", "Reports", "", { rows: ["Report", { label: "What it shows", type: "long" }] })] },
      close("features")]
  },
  {
    id: "industries", name: "Industries", path: "/industries/", seo: "/industries/", what: "The nine industry cards and their modules",
    tabs: [hero("industries"),
      { id: "cards", name: "Industry cards", about: "One coloured card per industry: what it is, how SublimeHR helps and the modules that fit.", fields: [
        T("industries.stack.title", "Title"), T("industries.stack.recommended", "Label over the modules"), T("industries.stack.tip", "Subi's tip"),
        B("industries", "Industries", "", { title: "name", add: "Add an industry", items: [
          { k: "name", label: "Name" }, { k: "icon", label: "Icon", type: "icon" }, { k: "blurb", label: "Line", type: "long" },
          { k: "how", label: "How SublimeHR helps", type: "lines", help: "One per line." },
          { k: "modules", label: "Modules that fit", type: "lines", help: "One module address per line, e.g. attendance-management." }] })] },
      { id: "glance", name: "At a glance", about: "The small tiles that jump to each card.", fields: [T("industries.glance.title", "Title"), T("industries.glance.more", "Link on each tile"), T("industries.glance.tip", "Subi's tip")] },
      { id: "closing", name: "Closing band", about: "\"Don't see your industry?\"", fields: [
        T("industries.cta.title", "Title"), T("industries.cta.lead", "Paragraph", "", { long: true }), T("industries.cta.say", "What Aisha says"), T("industries.cta.card", "Card heading"),
        T("industries.cta.link1", "Link 1"), T("industries.cta.link2", "Link 2"), T("industries.cta.small", "Small line"), T("industries.cta.tip", "Subi's tip")] }]
  },
  {
    id: "pricing", name: "Pricing", path: "/pricing/", seo: "/pricing/", what: "Plans, prices, the calculator and the comparison table",
    tabs: [hero("pricing"),
      { id: "plans", name: "Plans & calculator", about: "The team-size slider and the three plan cards.", fields: [
        T("pricing.calc.size", "Slider label"), T("pricing.calc.employees", "Word after the number"), T("pricing.calc.note", "Line under the slider"),
        T("pricing.calc.ribbon", "Ribbon on the favourite plan"), T("pricing.calc.tailored", "Line on the custom plan"), T("pricing.calc.fine", "Small print", "", { long: true }), T("pricing.calc.tip", "Subi's tip"),
        B("plans", "Plans", "", { title: "name", items: [
          { k: "name", label: "Plan name" }, { k: "price", label: "Price", help: "e.g. $4 or Custom" }, { k: "unit", label: "Under the price" },
          { k: "desc", label: "Line", type: "long" }, { k: "cta", label: "Button", type: "tuple", cols: ["Words", "Opens (address)"] },
          { k: "includes", label: "Line over the list", help: "e.g. Everything in Starter, plus:", optional: true },
          { k: "items", label: "What it includes", type: "lines", help: "One per line." }] })] },
      { id: "table", name: "Comparison table", about: "Every feature, side by side. Each plan cell is a tick, a dash or a short text.", fields: [
        T("pricing.table.title", "Title"), T("pricing.table.badge", "Badge on the middle plan"), T("pricing.table.tip", "Subi's tip"),
        B("compare", "Rows", "", { rows: ["Feature", { label: "Starter", type: "cell" }, { label: "Professional", type: "cell" }, { label: "Enterprise", type: "cell" }] })] },
      close("pricing")]
  },
  {
    id: "integrations", name: "Integrations", path: "/integrations/", seo: "/integrations/", what: "The hub and every tool it connects",
    tabs: [hero("integrations"),
      { id: "hub", name: "Hub", about: "The hub you plug tools into.", fields: [
        T("integrations.hub.title", "Title"), T("integrations.hub.lead", "Paragraph", "", { long: true }), T("integrations.hub.all", "Filter: everything"),
        T("integrations.hub.hub", "Name in the middle"), T("integrations.hub.connected", "Words after the count"), T("integrations.hub.note", "Note under the hub"), T("integrations.hub.tip", "Subi's tip")] },
      { id: "tools", name: "Tools", about: "The tools, grouped. The letter shows as its logo.", fields: [
        B("integrations", "Groups", "", { title: "group", add: "Add a group", items: [{ k: "group", label: "Group name" }, { k: "items", label: "Tools", type: "rows", cols: ["Logo letter", "Name", { label: "Line", type: "long" }] }] })] },
      close("integrations")]
  },
  {
    id: "custom", name: "Custom development", path: "/custom-development/", seo: "/custom-development/", what: "What you build and how you work",
    tabs: [hero("custom-development"),
      { id: "areas", name: "Areas", about: "The nine things you customize.", fields: [T("custom.areas.title", "Title"), T("custom.areas.tip", "Subi's tip"),
        B("customAreas", "Areas", "", { rows: [ICON, "Title", { label: "Text", type: "long" }] })] },
      { id: "process", name: "Process", about: "The four steps from idea to go-live.", fields: [T("custom.process.title", "Title"), T("custom.process.lead", "Line under the title"), T("custom.process.tip", "Subi's tip"),
        B("process", "Steps", "", { rows: ["Step", { label: "Text", type: "long" }] })] },
      close("custom-development")]
  },
  {
    id: "about", name: "About us", path: "/about/", seo: "/about/", what: "Story, essentials, reasons, mission and vision",
    tabs: [hero("about"),
      { id: "story", name: "Our story", about: "The story with four figures.", fields: [
        T("about.story.title", "Title"), T("about.story.lead", "First paragraph", "", { long: true }), T("about.story.text", "Second paragraph", "", { long: true }),
        T("about.story.s1", "Figure 1: label"), T("about.story.s2", "Figure 2: label"), T("about.story.s3", "Figure 3: label"), T("about.story.s4", "Figure 4: label"), T("about.story.tip", "Subi's tip")] },
      { id: "offer", name: "Essentials", about: "The tiles that each open a module page.", fields: [T("about.offer.title", "Title"), T("about.offer.tip", "Subi's tip"),
        B("about.offer", "Tiles", "", { rows: [ICON, "Title"] })] },
      { id: "why", name: "Why SublimeHR", about: "The list of reasons.", fields: [T("about.why.tag", "Small label"), T("about.why.title", "Title"), B("about.reasons", "Reasons", "One per line.", "lines")] },
      { id: "mission", name: "Mission & vision", about: "Two cards side by side.", fields: [
        T("about.mission.title", "Mission: title"), T("about.mission.text", "Mission: text", "", { long: true }),
        T("about.vision.title", "Vision: title"), T("about.vision.text", "Vision: text", "", { long: true })] },
      close("about")]
  },
  {
    id: "faq", name: "FAQ", path: "/faq/", seo: "/faq/", what: "Every question and answer, by topic",
    tabs: [
      { id: "topics", name: "Questions", about: "The questions by topic. They also feed Ask Subi on the home page and the Google FAQ data.", fields: [
        B("faqs", "Topics", "", { title: "title", add: "Add a topic", items: [{ k: "title", label: "Topic" }, { k: "icon", label: "Icon", type: "icon" },
          { k: "items", label: "Questions and answers", type: "rows", cols: [{ label: "Question", type: "long" }, { label: "Answer", type: "long" }] }] })] },
      { id: "home", name: "On the home page", about: "Which questions Ask Subi offers on the home page.", fields: [B("homeFaqIds", "Questions offered", "One per line. Each must match a question above word for word.", "lines")] }]
  },
  {
    id: "contact", name: "Contact", path: "/contact/", seo: "/contact/", what: "The banner, the form and the topics",
    tabs: [
      { id: "banner", name: "Banner", about: "The title and the three chips at the top.", fields: [T("contact.h1", "Title", "The coloured word sits in <span class=\"cfh__sq\">…</span>.", { html: true }), T("contact.lead", "Line under the title"),
        T("contact.chip1", "Chip 1"), T("contact.chip2", "Chip 2"), T("contact.chip3", "Chip 3"), T("contact.say", "What the character says")] },
      { id: "form", name: "Form", about: "The message form and its topics.", fields: [T("contact.form.title", "Form title"), T("contact.form.sub", "Line under it"), T("contact.form.send", "Send button"), agreeText,
        B("forms.contactTopics", "Topics to pick", "One per line.", "lines"), T("contact.more.ask", "Heading over the other ways")] }]
  },
  {
    id: "demo", name: "Book a demo", path: "/book-demo/", seo: "/book-demo/", what: "The banner, the form and the 30-minute plan",
    tabs: [
      { id: "banner", name: "Banner", about: "The title and the three chips at the top.", fields: [T("demo.h1", "Title", "The coloured word sits in <span class=\"cfh__sq\">…</span>.", { html: true }), T("demo.lead", "Line under the title"),
        T("demo.chip1", "Chip 1"), T("demo.chip2", "Chip 2"), T("demo.chip3", "Chip 3"), T("demo.say", "What the character says")] },
      { id: "form", name: "Form", about: "The booking form.", fields: [T("demo.form.title", "Form title"), T("demo.form.sub", "Line under it"), T("demo.form.send", "Send button"), agreeText] },
      { id: "agenda", name: "Your 30 minutes", about: "The plan of the demo, beside the form.", fields: [T("demo.agenda.title", "Title"), B("forms.demoAgenda", "Plan", "", { rows: ["Minutes", "Topic"] })] },
      { id: "incl", name: "Included", about: "The three lines under the plan.", fields: [T("demo.incl.title", "Title"), T("demo.incl.1", "Line 1"), T("demo.incl.2", "Line 2"), T("demo.incl.3", "Line 3")] }]
  },
  {
    id: "quote", name: "Get pricing", path: "/get-pricing/", seo: "/get-pricing/", what: "The banner, the quote form and what it includes",
    tabs: [
      { id: "banner", name: "Banner", about: "The title and the three chips at the top.", fields: [T("quote.h1", "Title", "The coloured word sits in <span class=\"cfh__sq\">…</span>.", { html: true }), T("quote.lead", "Line under the title"),
        T("quote.chip1", "Chip 1"), T("quote.chip2", "Chip 2"), T("quote.chip3", "Chip 3"), T("quote.say", "What the character says")] },
      { id: "form", name: "Form", about: "The quote form.", fields: [T("quote.form.title", "Form title"), T("quote.form.sub", "Line under it"), T("quote.form.send", "Send button"), agreeText] },
      { id: "side", name: "Beside the form", about: "Plans at a glance and what every quote includes. Plan prices come from the Pricing page.", fields: [
        T("quote.glance.title", "Plans: title"), T("quote.glance.compare", "Plans: link"),
        T("quote.incl.title", "Included: title"), T("quote.incl.1", "Line 1"), T("quote.incl.2", "Line 2"), T("quote.incl.3", "Line 3")] }]
  },
  {
    id: "modshared", name: "Module pages: shared text", path: "/software/payroll/", seo: null, what: "Headings used on all ten module pages",
    tabs: [
      { id: "banner", name: "Banner", about: "Shared by every module page. Each module's own title and paragraph are under Software modules.", fields: [T("module.hero.cta", "Main button"), T("module.hero.link", "Link next to it"), T("module.hero.tip", "Subi's tip")] },
      { id: "letter", name: "Offer letter demo", about: "Shown on Employee Management.", fields: [T("module.letter.title", "Title"), T("module.letter.lead", "Paragraph", "", { long: true }), T("module.letter.tip", "Subi's tip")] },
      { id: "ba", name: "Before & after", about: "The words around each module's before and after story.", fields: [
        T("module.ba.title", "Title"), T("module.ba.tabBefore", "Tab: before"), T("module.ba.tabAfter", "Tab: after"), T("module.ba.oldWay", "Label: the old way"),
        T("module.ba.wrong", "Words after the problem count"), T("module.ba.byHand", "Words after the manual jobs count"), T("module.ba.seeFix", "Button: see the fix"),
        T("module.ba.withUs", "Label: with SublimeHR"), T("module.ba.left", "Words after what is left"), T("module.ba.onRecord", "Words after the feature count"),
        T("module.ba.tryDemo", "Demo button"), T("module.ba.waiting", "Waiting line"), T("module.ba.tip", "Subi's tip")] },
      { id: "cap", name: "Capabilities", about: "{count} becomes the number of features.", fields: [T("module.cap.title", "Title"), T("module.cap.lead", "Line under it"), T("module.cap.tip", "Subi's tip")] },
      { id: "scen", name: "Where it shines", about: "{name} becomes the module name.", fields: [T("module.scen.title", "Title"), T("module.scen.lead", "Line under it"), T("module.scen.tip", "Subi's tip")] },
      { id: "mods", name: "Other modules", about: "The other modules at the bottom.", fields: [T("module.mods.title", "Title"), T("module.mods.link", "Link to all features"), T("module.mods.tip", "Subi's tip")] },
      { id: "ask", name: "Ask Subi", about: "The chat on each module page. Its questions are the module's FAQs.", fields: [
        T("module.ask.title", "Title"), T("module.ask.lead", "Paragraph"), T("module.ask.hello", "Subi's first message"), T("module.ask.popular", "Heading over the questions"),
        T("module.ask.note", "Note under the chat"), T("module.ask.placeholder", "Text inside the empty box"), T("module.ask.tip", "Subi's tip")] },
      { id: "meet", name: "Closing band", about: "The booking band at the end. {name} becomes the module name, {time} the slot picked.", fields: [
        T("module.meet.title", "Title"), T("module.meet.lead", "Paragraph"), T("module.meet.point1", "Point 1"), T("module.meet.point2", "Point 2"), T("module.meet.point3", "Point 3"),
        T("module.meet.card", "Card heading"), T("module.meet.book", "Book button"), T("module.meet.small", "Small line"), T("module.meet.say", "What the character says after booking"),
        T("module.meet.alt", "Line under the card", "", { html: true }), T("module.meet.tip", "Subi's tip")] },
      { id: "subi", name: "Subi & sound", about: "", fields: [T("module.subi.label", "Subi's button"), T("module.subi.menuTitle", "Heading of Subi's menu"), T("module.sound.nudge", "Sound nudge")] }]
  },
  { id: "privacy", name: "Privacy policy", path: "/privacy/", seo: "/privacy/", what: "The privacy policy, section by section",
    tabs: [{ id: "content", name: "Content", about: "The title and each section with its paragraphs.", fields: [B("page.privacy.content", "Privacy policy", "", legalShape)] }, { id: "cookies", name: "Cookie notice", about: "The small box that asks before Google Analytics or the Meta Pixel load. It shows only while one of them is on.", fields: cookieTexts }, { id: "contact", name: "Contact box", about: "Shared with the Terms page.", fields: legalTexts }] },
  { id: "terms", name: "Terms & conditions", path: "/terms/", seo: "/terms/", what: "The terms, section by section",
    tabs: [{ id: "content", name: "Content", about: "The title and each section with its paragraphs.", fields: [B("page.terms.content", "Terms", "", legalShape)] }, { id: "contact", name: "Contact box", about: "Shared with the Privacy page.", fields: legalTexts }] },
  { id: "404", name: "Page not found", path: "/404.html", seo: "/404.html", what: "What people see on a broken or old address",
    tabs: [{ id: "text", name: "Text", about: "The page shown for an address that does not exist.", fields: [T("404.eyebrow", "Small line on top"), T("404.title", "Title"), T("404.word", "Coloured word after the title"), T("404.lead", "Paragraph", "", { long: true }), T("404.home", "Button to the home page"), T("404.demos", "Link to the demos")] }] }
];

// one editor per software module: built from the module's address (slug)
export function modulePage(slug, name, hasStory) {
  const at = { path: [{ slug }] }, conf = { path: [slug] };
  const tabs = [
    { id: "banner", name: "Banner", about: "The title, the paragraph and the office scene at the top of the page. The name and short line also show in menus and cards.", fields: [
      B("modules", "Module", "", { fields: [
        { k: "tagline", label: "Main title", help: "The biggest line of the page (the H1)." },
        { k: "summary", label: "Paragraph under the title", type: "long" },
        { k: "name", label: "Product name", help: "In menus, cards and the window title." },
        { k: "short", label: "Short line", help: "Under the name in menus and cards." }] }, at),
      ...(hasStory ? [B("modules.conf", "Office scene", "", { fields: [scene("hero")] }, conf)] : [])] },
    { id: "problem", name: "Problem & solution", about: "The problem this module solves, the solution and the benefits.", fields: [
      B("modules", "Module", "", { fields: [{ k: "problem", label: "The problem", type: "long" }, { k: "solution", label: "The solution", type: "long" }, { k: "benefits", label: "Benefits", type: "lines", help: "One per line." }] }, at)] },
    { id: "features", name: "Features", about: "Every feature, one per line. The first four also tick in the banner window; the count shows in the titles.", fields: [
      B("modules", "Module", "", { fields: [{ k: "features", label: "Features", type: "lines" }] }, at)] }
  ];
  if (hasStory) tabs.push(
    { id: "story", name: "Before & after", about: "The story: what goes wrong before, what she asks Subi, and the record that fixes it.", fields: [
      B("modules.conf", "Story", "", { fields: [{ k: "before", label: "Story", type: "object", fields: [
        { k: "say", label: "What she says before" }, { k: "ask", label: "What she asks Subi" },
        { k: "done", label: "What she says after" }, { k: "doneG", label: "Subi's last line" },
        { k: "problems", label: "Problems flying around her", type: "lines", help: "Seven short lines." },
        { k: "rec", label: "The record that fixes it", type: "object", fields: [{ k: "av", label: "Initials" }, { k: "name", label: "Name" }, { k: "sub", label: "Line under the name" }, { k: "rows", label: "Steps", type: "lines" }] }] }] }, conf)] },
    { id: "caps", name: "Capabilities", about: "One line per feature, in the same order as the Features tab. They show one at a time.", fields: [
      B("modules.conf", "Capabilities", "", { fields: [{ k: "caps", label: "Lines", type: "lines" }] }, conf)] },
    { id: "demo", name: "Live demo", about: "The title and line over the working demo.", fields: [
      B("modules.conf", "Demo", "", { fields: [{ k: "demo", label: "Demo", type: "object", fields: [{ k: "title", label: "Title" }, { k: "lead", label: "Line", type: "long" }] }] }, conf)] });
  else tabs.push(
    { id: "caps", name: "Capability cards", about: "One card per feature: title, line, icon and the pose of the character beside it.", fields: [
      B("modules.extra", "Cards", "", { fields: [{ k: "caps", label: "Cards", type: "rows", cols: ["Title", { label: "Line", type: "long" }, ICON, { label: "Character pose", type: "select", options: ["type", "point", "hold", "reach", "think", "hips"] }] }] }, conf)] },
    { id: "flip", name: "Flip cards", about: "Questions HR asks, answered on the back.", fields: [
      B("modules.extra", "Flip cards", "", { fields: [{ k: "peeks", label: "Cards", type: "rows", cols: [{ label: "Question", type: "long" }, { label: "Answer", type: "long" }, "Badge", { label: "Colour", type: "select", options: COLOURS }] }] }, conf)] });
  tabs.push(
    { id: "uses", name: "Where it shines", about: "Three situations where teams reach for it first.", fields: [B("modules", "Module", "", { fields: [{ k: "useCases", label: "Situations", type: "lines" }] }, at)] },
    { id: "faqs", name: "FAQs", about: "The questions Subi offers on this page; also sent to Google as FAQ data.", fields: [
      B("modules", "Module", "", { fields: [{ k: "faqs", label: "Questions", type: "rows", cols: [{ label: "Question", type: "long" }, { label: "Answer", type: "long" }] }] }, at)] });
  return { id: "module-" + slug, name, path: `/software/${slug}/`, seo: `/software/${slug}/`, what: "Product page", product: slug, tabs };
}

const plain = (v) => String(v ?? "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&");
const FOOT_TABS = {
  about: { id: "about", name: "Logo & about", about: "The text under the footer logo. The logo itself, the phone number and the WhatsApp link are in Company details.", fields: [
    T("footer.about", "Text under the logo (home page)", "", { long: true }), T("footer.about2", "Text under the logo (other pages)", "", { long: true })] },
  touch: { id: "touch", name: "Get in touch", about: "The contact part of the footer. Switch each way of reaching you on or off; email and address show once they are filled in.", fields: [
    B("footer.touch", "Get in touch", "", { fields: [
      { k: "title", label: "Title over the links", help: "Leave empty for no title." },
      { k: "text", label: "Line under the title", type: "long", help: "Leave empty for no line." },
      { k: "email", label: "Email address", sw: { b: "footer.show", k: "email" } },
      { k: "address", label: "Address", type: "long", sw: { b: "footer.show", k: "address" } }] }),
    T("footer.callLabel", "Call: small word"), T("footer.waLabel", "WhatsApp: small word"), T("footer.waText", "WhatsApp: line"),
    T("footer.mailLabel", "Email: small word"), T("footer.addrLabel", "Address: small word")] },
  social: { id: "social", name: "Social links", about: "Round buttons under the contact links. A network with no address stays hidden.", fields: [
    B("footer.social", "Networks", "", { rows: ["Network", { label: "Goes to", type: "link" }], add: "Add a network" })] },
  news: { id: "news", name: "Newsletter", about: "An email sign-up box. Sign-ups arrive in Enquiries as Newsletter.", fields: [
    B("footer.news", "Sign-up", "", { fields: [
      { k: "title", label: "Title" }, { k: "text", label: "Line under it", type: "long" }, { k: "placeholder", label: "Hint inside the box" },
      { k: "button", label: "Button words" }, { k: "thanks", label: "Thank-you message" }] })] },
  last: { id: "last", name: "Last line", about: "The bottom line of every page: the copyright and the legal links.", fields: [
    B("footer.copy", "Copyright", "", { fields: [{ k: "text", label: "Copyright line", help: "{year} turns into the current year by itself." }] }),
    B("footer.legal", "Legal links", "Drag the dots to change the order.", { links: true })] }
};
export const MENUS = [
  { id: "header", name: "Header", path: "/", seo: null, what: "The menu at the top of every page",
    switches: [{ b: "nav.show", k: "button", tab: "button", label: "Show the button" }],
    tabs: [
      { id: "menu", name: "Menu links", about: "The links in the menu bar, left to right. Drag the dots to change the order. A link with sub-links opens a drop-down; Product lists your products by itself.", fields: [
        B("nav.menu", "Links", "", { menu: true }, { path: ["items"] })] },
      { id: "panels", name: "Drop-down panels", about: "The panel beside the links when a drop-down opens: a title, a line and one link.", fields: [
        B("nav.menu", "Panels", "", { panels: true }, { path: ["items"] })] },
      { id: "button", name: "Button", about: "The button on the right of the menu bar, and at the bottom of the phone menu.", fields: [
        B("nav.menu", "Button", "", { fields: [{ k: "label", label: "Words on the button" }, { k: "phone", label: "Words in the phone menu" }, { k: "href", label: "Goes to", type: "link" }] }, { path: ["button"] })] }] },
  { id: "footer", name: "Footer", path: "/", seo: null, what: "The bottom of every page",
    switches: [
      { b: "footer.show", k: "call", at: "footer.callLabel", label: "Show" },
      { b: "footer.show", k: "whatsapp", at: "footer.waLabel", label: "Show" },
      { b: "footer.show", k: "email", off: true },
      { b: "footer.show", k: "address", off: true },
      { b: "footer.show", k: "social", tab: "social", off: true, label: "Show the social links" },
      { b: "footer.show", k: "news", tab: "news", off: true, label: "Show the sign-up" },
      { b: "footer.show", k: "legal", at: "footer.legal", label: "Show" }],
    // keys are read from these tabs; the editor shows make(B): one tab per link column
    tabs: [FOOT_TABS.about, { id: "columns", name: "Link columns", fields: [B("footer.columns", "Columns", "", { links: true })] }, FOOT_TABS.touch, FOOT_TABS.social, FOOT_TABS.news, FOOT_TABS.last],
    make: (data) => [FOOT_TABS.about,
      ...(data["footer.columns"] || []).map(([t], i) => ({ id: "col-" + i, name: plain(t) || `Column ${i + 1}`, about: "One column of links. Add a column with + Column; the same links are in Menus.", fields: [B("footer.columns", "Column", "", { column: i }, { noReset: true })] })),
      FOOT_TABS.touch, FOOT_TABS.social, FOOT_TABS.news, FOOT_TABS.last] }
];

export const SETTINGS = [
  { id: "company", name: "Company details", path: "/", seo: null, what: "Name, phone, WhatsApp, logo and the form address",
    tabs: [{ id: "details", name: "Details", about: "Used across the whole website: header, footer, forms and Google data.", fields: [
      B("site", "Company", "", { fields: [
        { k: "name", label: "Company name" }, { k: "tagline", label: "Tagline" }, { k: "description", label: "Short description", type: "long", help: "Used in Google data and as the home page description." },
        { k: "url", label: "Website address" }, { k: "appUrl", label: "App address", help: "Shown in the dashboard preview." },
        { k: "phone", label: "Phone, as shown" }, { k: "phoneHref", label: "Phone link", help: "tel: followed by the number without spaces." },
        { k: "whatsapp", label: "WhatsApp link" }, { k: "formEndpoint", label: "Google Sheet form address", help: "Where every form is also sent (Apps Script)." },
        { k: "logo", label: "Logo", type: "image" }, { k: "ogImage", label: "Share picture for the whole site", type: "image", help: "1200 × 630." }] })] }] },
  { id: "forms", name: "Forms", path: "/contact/", seo: null, what: "Country codes and choices in the forms",
    tabs: [{ id: "choices", name: "Choices", about: "Lists used by the forms on Contact, Book a demo and Get pricing.", fields: [
      B("forms.countryCodes", "Phone country codes", "", { rows: ["Code", "Shown as"] }),
      B("forms.contactTopics", "Contact topics", "One per line.", "lines"),
      B("forms.demoAgenda", "Book a demo: the 30 minutes", "", { rows: ["Minutes", "Topic"] })] }] },
  { id: "apidata", name: "Lists for apps", path: "/", seo: null, what: "Lists that no page shows; apps read them from /api",
    tabs: [{ id: "lists", name: "Lists", about: "These are not shown on any page today. They are available to apps at /api/glance and /api/why.", fields: [
      B("glance", "Platform at a glance", "", { title: "title", items: [{ k: "title", label: "Title" }, { k: "sub", label: "Line" }, { k: "icon", label: "Icon", type: "icon" }, { k: "items", label: "Points", type: "lines" }] }),
      B("highlights", "Highlights", "", { rows: [ICON, "Title", { label: "Text", type: "long" }] })] }] }
];
