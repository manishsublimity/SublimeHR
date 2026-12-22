import { industriesModulePage, pricingModulePage, integrationsModulePage, contactModulePage, aboutModulePage, customDevModulePage, faqModulePage, demoModulePage, quoteModulePage, featuresModulePage } from "./modpage.mjs";
import { site, modules, reports, why, industries, integrations, plans, compare, customAreas, process, faqs } from "./data.mjs";
import { page, phero, sHead, cta, btn, squiggle, icon, esc, softwareLd, faqLd, crumbLd, TONES } from "./layout.mjs";
import { heroCast, crowd, baSwitch, capSpot, flipCards } from "./cast.mjs";
import { modulePage } from "./modpage.mjs";
import { c, t } from "./cms.mjs";
import { clockW, leaveW, payrollW, permW, hereW, rosterW, letterW, visitorW, storyW, chatW, homeFaqItems, vsCompare, heroArt, moduleWidget } from "./widgets.mjs";

const more8 = (base, ids) => { const out = [...base], seen = new Set(out.map(([q]) => q)); for (const id of ids) for (const qa of faqs.find((g) => g.id === id).items) { if (out.length >= 8) break; if (!seen.has(qa[0])) { seen.add(qa[0]); out.push(qa); } } return out; };
const bySlug = Object.fromEntries(modules.map((m) => [m.slug, m]));
const sticker = (cls, dotBg, ic, text, rot = "-3deg") => `<span class="sticker ${cls}" style="--rot:${rot}" aria-hidden="true"><span class="dot" style="background:${dotBg}">${icon(ic)}</span>${text}</span>`;
const ticker = (words, alt = false) => {
  const run = words.map((w) => `<span>${w}${icon("sparkles")}</span>`).join("");
  return `<div class="ticker${alt ? " alt" : ""}"><div class="ticker__track">${run}${run}</div></div>`;
};
const modCard = (m, i) => `<a class="mod tint-${i % 5} rv" style="--d:${(i % 5) * 50}ms" href="/software/${m.slug}/">
  <span class="ico">${icon(m.icon)}</span><h3>${m.name}</h3><p>${m.tagline}</p>
  <span class="go">Try the demo ${icon("arrow")}</span>
  <span class="more" aria-hidden="true"><strong>${m.name}</strong><ul>${m.features.slice(0, 4).map((f) => `<li>${f}</li>`).join("")}</ul><span class="go">Open live demo ${icon("arrow")}</span></span>
</a>`;

/* Curved, non-crossing wave ribbon */
/* ---------------- Home playground ---------------- */
const PG0 = [
  ["attendance-management", "clock", "Attendance", () => clockW({ slider: true }), "Slide your arrival time, then punch in. Grace periods, late flags and GPS checks happen on their own."],
  ["leave-management", "calendar", "Leave", leaveW, "Pick two dates. Weekends and holidays are skipped, your balance updates, and the approval routes itself."],
  ["payroll", "wallet", "Payroll", payrollW, "Move the sliders and watch attendance, overtime and penalties flow straight into the payslip."],
  ["security-access", "shield", "Permissions", permW, "Switch roles and toggle access. The preview shows exactly what that person can see and do."],
  ["shift-scheduling", "repeat", "Roster", rosterW, "Click shifts to rotate them. Coverage is checked live so no day is ever understaffed."],
  ["reports-analytics", "chart", "Who's in", hereW, "Scrub through the morning and watch your live attendance board fill up."]
];
function playground() {
  const PG = PG0.filter(([s]) => bySlug[s]); // a product taken offline drops out of the playground
  return `<div data-w="tabs">
  <div class="pg-tabs rv" role="tablist" aria-label="Product demos">
    ${PG.map(([slug, ic, n], i) => `<button class="pg-tab" role="tab" id="pt-${slug}" aria-controls="pp-${slug}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><span class="ico ${TONES[i % 5]}">${icon(ic)}</span>${n}</button>`).join("")}
  </div>
  ${PG.map(([slug, , n, w, blurb], i) => {
    const m = bySlug[slug];
    return `<div class="pg-panel${i === 0 ? " is-on" : ""}" role="tabpanel" id="pp-${slug}" aria-labelledby="pt-${slug}"${i === 0 ? "" : " hidden"}>
      <div><p class="eyebrow ${["", "mint", "butter", "peach"][i % 4]}"><i></i>${n}</p><h3>${m.tagline}.</h3><p class="lead">${blurb}</p><ul class="checks mt2">${m.benefits.slice(0, 3).map((b) => `<li>${b}</li>`).join("")}</ul><div class="hero__cta">${btn(`Explore ${m.name}`, `/software/${slug}/`, { alt: true, sm: true })}</div></div>
      <div>${w()}</div>
    </div>`;
  }).join("")}
</div>`;
}

function indBody(ind) {
  return `<div><span class="eyebrow"><i></i>${ind.name}</span><h3>HR software for ${ind.name.toLowerCase()}</h3><p class="lead">${ind.blurb}</p><ul class="checks mt2">${ind.how.map((h) => `<li>${h}</li>`).join("")}</ul>
      <div class="hero__cta">${btn(`Get a ${ind.name} demo`, `/book-demo/?industry=${encodeURIComponent(ind.name)}`, { sm: true })}</div></div>
    <div class="scene">
      <span class="hero-ico" aria-hidden="true">${icon(ind.icon)}</span>
      <p class="h6">Recommended modules</p>
      ${ind.modules.filter((s) => bySlug[s]).map((s) => `<a class="mod-link" href="/software/${s}/"><span class="ico sm">${icon(bySlug[s].icon)}</span><span><strong>${bySlug[s].name}</strong><small>${bySlug[s].short}</small></span>${icon("arrow")}</a>`).join("")}
    </div>`;
}
/* Home: auto-playing carousel (swipe, arrows, pills, progress) */
function industryPicker() {
  return `<div class="icar rv" data-w="icar">
  <div class="icar__nav">
    <button class="icar__arrow prev" type="button" data-prev aria-label="Previous industry">${icon("arrow")}</button>
    <div class="icar__pills" role="tablist" aria-label="Industries">
      ${industries.map((ind, i) => `<button class="ind-pill" role="tab" id="it-${ind.id}" aria-controls="ic-${ind.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-i="${i}"><span class="ico ${TONES[i % 5]}">${icon(ind.icon)}</span>${ind.name}</button>`).join("")}
    </div>
    <button class="icar__arrow next" type="button" data-next aria-label="Next industry">${icon("arrow")}</button>
  </div>
  <div class="icar__stage" aria-live="polite">
    ${industries.map((ind, i) => `<section class="ind-card${i === 0 ? " is-on" : ""}" role="tabpanel" id="ic-${ind.id}" aria-labelledby="it-${ind.id}"${i === 0 ? "" : ' aria-hidden="true"'}>${indBody(ind)}</section>`).join("")}
  </div>
  <div class="icar__bar" aria-hidden="true"><span></span></div>
</div>`;
}
/* Industries page: cards stack as you scroll */
/* =====================================================================
   HOME
   ===================================================================== */
export function home() {
  const hf = homeFaqItems();
  const body = `
<section class="hero">
  <div class="container hero__grid">
    <div>
      <p class="eyebrow butter rv"><i></i>HR for people, not paperwork</p>
      <h1 class="hero-title rv" style="--d:60ms">Powering your ${squiggle("worklife")}.</h1>
      <p class="lead rv" style="--d:120ms">A complete HR platform for workforce management, from hire to retire, attendance to payroll, and admin to employee self-service.</p>
      <div class="hero__cta rv" style="--d:180ms">${btn("Book a free demo", "/book-demo/")}${btn("Play with it live", "#playground", { alt: true, ic: "play" })}</div>
      <div class="proof rv" style="--d:240ms">
        <span class="avs" aria-hidden="true"><span style="background:#2EA79D">AK</span><span style="background:#E9805F">PR</span><span style="background:#4A86C8">OM</span><span style="background:#7A6FD0">JL</span></span>
        <p><b>70+ feature areas · 13 reports</b><br>Admin &amp; employee panels · English &amp; العربية</p>
      </div>
    </div>
    <div class="hero__visual rv pop" style="--d:160ms">
      ${clockW()}
      ${sticker("s1", "var(--teal)", "check", "Leave approved", "-4deg")}
      ${sticker("s2", "var(--blue)", "wallet", "Payroll ready · 412", "3deg")}
      ${sticker("s3", "var(--coral)", "alert", "Late? Auto-flagged", "-2deg")}
    </div>
  </div>
</section>
<div class="tickers" aria-hidden="true">
  ${ticker(modules.map((m) => m.name))}
  ${ticker(["Hire to retire", "Attendance to payroll", "Admin to self-service", "English & Arabic", "Mobile ready", "Role-based security", "13 reports"], true)}
</div>

<section class="section" id="movie">
  <div class="container">
    ${storyW({ intro: sHead({ eyebrow: "20-second tour", tone: "peach", title: `A day at work, <span class="mark">minus the admin</span>.`, lead: "Sign in, clock in, apply leave and grab a payslip — all from the employee app.", left: true }) })}
  </div>
</section>

<section class="section cream" id="playground">
  <div class="container">
    ${sHead({ eyebrow: "Live playground", tone: "mint", title: `Don't take our word for it — <span class="mark mint">play with it.</span>`, lead: "These are working mini versions of SublimeHR. Click, drag and toggle away." })}
    ${playground()}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="stats">
      <div class="stat-card rv">${icon("layers")}<strong data-count="70" data-suffix="+">70+</strong><span>Feature areas</span><small>From hire to retire</small></div>
      <div class="stat-card rv" style="--d:60ms">${icon("chart")}<strong data-count="13">13</strong><span>Built-in reports</span><small>Audit-ready, exportable</small></div>
      <div class="stat-card rv" style="--d:120ms">${icon("users")}<strong data-count="2">2</strong><span>User panels</span><small>Admin / HR &amp; Employee</small></div>
      <div class="stat-card rv" style="--d:180ms">${icon("globe")}<strong>EN·AR</strong><span>Two languages</span><small>Full LTR &amp; RTL</small></div>
    </div>
  </div>
</section>

<section class="section flush">
  <div class="container">
    <div class="head-row">${sHead({ eyebrow: "10 modules", title: `One employee record. <span class="mark sky">Ten superpowers.</span>`, left: true })}${btn("See all features", "/features/", { alt: true })}</div>
    <div class="mods">${modules.map(modCard).join("")}</div>
  </div>
</section>

<section class="section cream">
  <div class="container">
    ${sHead({ eyebrow: "Why teams switch", tone: "butter", title: "Little things that make HR feel effortless." })}
    <div class="grid g3">${why.map(([ic, t, d], i) => `<div class="card hov rv" style="--d:${(i % 3) * 60}ms"><span class="ico ${TONES[i % 5]}">${icon(ic)}</span><h3 class="h4">${t}</h3><p>${d}</p></div>`).join("")}</div>
  </div>
</section>

<section class="section">
  <div class="container">
    ${sHead({ eyebrow: "Industries", title: "Shaped around how your industry works.", lead: "Pick your industry — see the modules and workflows that fit it." })}
    ${industryPicker()}
  </div>
</section>

<section class="section cream">
  <div class="container">
    ${sHead({ eyebrow: "Questions", tone: "peach", title: `Got questions? <span class="mark">Ask away.</span>`, lead: "Our assistant answers instantly — a real human replies within one business day." })}
    ${chatW(hf, { suggest: 8 })}
  </div>
</section>

${cta()}
`;
  return page({
    title: "SublimeHR — Cloud HR, Attendance, Leave & Payroll Software",
    description: "SublimeHR powers your worklife: employee management, attendance, leave, shift scheduling, payroll, reports and self-service in one HR platform. 70+ features, 13 reports, English & Arabic. Try it live.",
    path: "/", active: "home", ld: [softwareLd, faqLd(hf)], body
  });
}

/* =====================================================================
   FEATURES
   ===================================================================== */
export function features() {
  const trail0 = [["Home", "/"], ["Features", "/features/"]];
  return featuresModulePage(`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [crumbLd(trail0), { "@type": "ItemList", name: "SublimeHR modules", itemListElement: modules.map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m.name, url: `${site.url}/software/${m.slug}/` })) }] })}</script>`);
}
/* =====================================================================
   MODULE DETAIL
   ===================================================================== */
const FAQ_MAP = { "employee-management": ["getting-started", "security"], "attendance-management": ["attendance"], "leave-management": ["leave"], payroll: ["payroll"], "reports-analytics": ["reports"], "employee-self-service": ["mobile-integrations", "getting-started"], "mobile-workforce": ["mobile-integrations"], "security-access": ["security"], "shift-scheduling": ["attendance", "implementation"], "visitor-management": ["security", "implementation"] };
export function moduleFaqs(m) {
  const out = [...m.faqs], seen = new Set(out.map(([q]) => q));
  for (const id of [...(FAQ_MAP[m.slug] || []), "getting-started", "implementation", "security"]) for (const qa of faqs.find((g) => g.id === id).items) { if (out.length >= 8) break; if (!seen.has(qa[0])) { seen.add(qa[0]); out.push(qa); } }
  return out;
}
export function moduleDetail(m) {
  const path = `/software/${m.slug}/`;
  const trail = [["Home", "/"], ["Features", "/features/"], [m.name, path]];
  const faqItems = moduleFaqs(m);
  const graph = [crumbLd(trail), faqLd(faqItems), { "@type": "Service", name: `${m.name} Software`, serviceType: m.name, provider: { "@id": site.url + "/#organization" }, description: m.summary, url: site.url + path }];
  const ld = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>`;
  return modulePage(m, faqItems, ld);
}

/* =====================================================================
   INDUSTRIES
   ===================================================================== */
export function industriesPage() {
  const trail = [["Home", "/"], ["Industries", "/industries/"]];
  const ld = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [crumbLd(trail)] })}</script>`;
  return industriesModulePage([], ld);
}
/* =====================================================================
   PRICING
   ===================================================================== */
export function pricing() {
  const trail = [["Home", "/"], ["Pricing", "/pricing/"]];
  const items = more8(faqs.find((g) => g.id === "pricing").items, ["implementation", "getting-started"]);
  const ld = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [crumbLd(trail), faqLd(items)] })}</script>`;
  return pricingModulePage(items, ld);
}
/* =====================================================================
   INTEGRATIONS
   ===================================================================== */
export function integrationsPage() {
  const trail = [["Home", "/"], ["Integrations", "/integrations/"]];
  return integrationsModulePage(`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [crumbLd(trail)] })}</script>`);
}
/* =====================================================================
   CUSTOM DEVELOPMENT
   ===================================================================== */
export function customDev() {
  const trail = [["Home", "/"], ["Custom Development", "/custom-development/"]];
  const items = more8(faqs.find((g) => g.id === "custom-development").items, ["implementation", "mobile-integrations"]);
  return customDevModulePage(items, `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [crumbLd(trail), faqLd(items)] })}</script>`);
}
/* =====================================================================
   ABOUT
   ===================================================================== */
export function about() {
  const trail = [["Home", "/"], ["About", "/about/"]];
  return aboutModulePage(`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [crumbLd(trail), { "@type": "AboutPage", name: "About SublimeHR", url: site.url + "/about/", about: { "@id": site.url + "/#organization" } }] })}</script>`);
}
/* =====================================================================
   FAQ (topic rail + assistant)
   ===================================================================== */
export function faqPage() {
  const trail = [["Home", "/"], ["FAQ", "/faq/"]];
  const all = faqs.flatMap((g) => g.items.map(([q, a]) => [q, a, g.id]));
  const body = `
${phero({ eyebrow: "FAQ", tone: "peach", title: `Ask us ${squiggle("anything.")}`, lead: `${all.length} answers on features, security, pricing and more — pick a topic, then ask our HR assistant.`, trail })}
<section class="section">
  <div class="container faq-wrap" data-w="faqcats">
    <nav class="topics rv" aria-label="FAQ topics">
      ${faqs.map((g, i) => `<button type="button" class="topic" data-c="${g.id}" aria-pressed="${i === 0}"><span class="ico ${TONES[(i + 1) % 5]}">${icon(g.icon)}</span><b>${g.title}</b><em>${g.items.length}</em></button>`).join("")}
    </nav>
    <div class="rv" style="--d:80ms">${chatW(all, { suggest: 12, inline: true })}</div>
  </div>
</section>
${cta({ title: "Still have questions?", lead: "Talk to a real HR expert — we usually reply within one business day, or instantly on WhatsApp.", primary: ["Contact us", "/contact/"], secondary: ["Chat on WhatsApp", site.whatsapp] })}
`;
  return page({ title: "FAQ — SublimeHR Questions & Answers", description: "Answers to 50 questions about SublimeHR: attendance, leave, payroll, reports, security, pricing, implementation, mobile and integrations.", path: "/faq/", active: "company", ld: [crumbLd(trail), faqLd(all.map(([q, a]) => [q, a]))], body });
}

/* =====================================================================
   FORM PAGES: Book a demo · Get pricing · Contact
   ===================================================================== */
const CODES = [["+91", "🇮🇳 +91"], ["+971", "🇦🇪 +971"], ["+966", "🇸🇦 +966"], ["+974", "🇶🇦 +974"], ["+965", "🇰🇼 +965"], ["+968", "🇴🇲 +968"], ["+973", "🇧🇭 +973"], ["+44", "🇬🇧 +44"], ["+1", "🇺🇸 +1"]];
const opt = (arr) => arr.map((v) => `<option>${v}</option>`).join("");
const fld = {
  name: `<div class="field" data-validate><label for="f-name">Your name <span class="req">*</span></label><input class="input" id="f-name" name="name" required autocomplete="name" placeholder="Full name"><span class="err">Please enter your name.</span></div>`,
  company: (req = true) => `<div class="field"${req ? " data-validate" : ""}><label for="f-company">Company${req ? ' <span class="req">*</span>' : ""}</label><input class="input" id="f-company" name="company"${req ? " required" : ""} autocomplete="organization" placeholder="Company name"><span class="err">Please enter your company.</span></div>`,
  email: `<div class="field" data-validate><label for="f-email">Work email <span class="req">*</span></label><input class="input" id="f-email" name="email" type="email" required autocomplete="email" placeholder="you@company.com"><span class="err">Please enter a valid email.</span></div>`,
  phone: `<div class="field" data-validate><label for="f-phone">Phone <span class="req">*</span></label><div class="tel"><select class="select" name="cc" aria-label="Country code">${CODES.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select><input class="input" id="f-phone" name="phone" type="tel" required autocomplete="tel-national" inputmode="tel" placeholder="98765 43210"></div><span class="err">Please enter a valid phone number.</span></div>`,
  size: (req = false) => `<div class="field"${req ? " data-validate" : ""}><label for="f-size">Employees${req ? ' <span class="req">*</span>' : ""}</label><select class="select" id="f-size" name="size"${req ? " required" : ""}><option value="">Select size</option>${opt(["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"])}</select><span class="err">Please choose your team size.</span></div>`,
  industry: `<div class="field"><label for="f-industry">Industry</label><select class="select" id="f-industry" name="industry"><option value="">Select industry</option>${opt(industries.map((i) => i.name))}<option>Other</option></select></div>`,
  modules: (label) => `<div class="field full"><span class="label">${label}</span><div class="tchips">${modules.map((m) => `<label><input type="checkbox" name="modules" value="${m.slug}"><span>${m.name}</span></label>`).join("")}</div></div>`,
  msg: (label, req = false, ph = "") => `<div class="field full"${req ? " data-validate" : ""}><label for="f-msg">${label}${req ? ' <span class="req">*</span>' : ""}</label><textarea class="textarea" id="f-msg" name="message"${req ? " required" : ""} placeholder="${ph}"></textarea><span class="err">Please write a short message.</span></div>`
};
const success = `<div class="form-success" id="form-success" role="status" aria-live="polite">
  <span class="ok">${icon("check")}</span>
  <h2 class="h3">You're all set! 🎉</h2>
  <p class="muted" id="success-msg">An HR specialist will reach out within 1 business day. We've also sent a confirmation to your email.</p>
  <div class="hero__cta">${btn("Message us on WhatsApp", site.whatsapp, { ic: "message", blank: true }).replace('<a class="btn"', '<a class="btn" id="wa-followup"')}${btn("Back to home", "/", { alt: true })}</div>
</div>`;
export function bookDemo() {
  const trail = [["Home", "/"], ["Book a demo", "/book-demo/"]];
  return demoModulePage(`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [crumbLd(trail), { "@type": "ContactPage", name: "Book a Demo — See SublimeHR Live", url: site.url + "/book-demo/" }] })}</script>`);
}
export function getPricing() {
  const trail = [["Home", "/"], ["Get pricing", "/get-pricing/"]];
  return quoteModulePage(`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [crumbLd(trail), { "@type": "ContactPage", name: "Get Pricing — Request a SublimeHR Quote", url: site.url + "/get-pricing/" }] })}</script>`);
}
export function contact() {
  const trail = [["Home", "/"], ["Contact", "/contact/"]];
  return contactModulePage(`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [crumbLd(trail), { "@type": "ContactPage", name: "Contact SublimeHR", url: site.url + "/contact/" }] })}</script>`);
}
/* =====================================================================
   LEGAL & 404
   ===================================================================== */
function legal({ title, path, intro, sections, description }) {
  const trail = [["Home", "/"], [title, path]];
  const body = `
${phero({ title, lead: intro, trail })}
<section class="section"><div class="container"><article class="prose">
<p class="sm muted">${t("legal.updated", "Last updated: December 2026")}</p>
${sections.map(([h, ps]) => `<h2>${h}</h2>${ps.map((p) => (Array.isArray(p) ? `<ul>${p.map((x) => `<li>${x}</li>`).join("")}</ul>` : `<p>${p}</p>`)).join("")}`).join("")}
<h2>${t("legal.contactTitle", "Contact")}</h2><p>${t("legal.contactText", "Questions about this page? Call")} <a href="${site.phoneHref}">${site.phone}</a> ${t("legal.contactOr", "or <a href=\"/contact/\">contact us</a>.")}</p>
</article></div></section>`;
  return page({ title, description, path, active: "", ld: [crumbLd(trail)], body });
}
export function privacy() {
  return legal(c("page.privacy.content", { title: "Privacy Policy", path: "/privacy/", description: "How SublimeHR collects, uses and protects personal information on our website and platform.", intro: "How we collect, use and protect your information.", sections: [
    ["Information we collect", ["When you fill in a form on our website we collect the details you provide, such as your name, company, work email, phone number and message.", "With each form we also store the page it was sent from, the date, the IP address and the browser type, to answer you and to stop spam.", "Our customers' HR data processed in the SublimeHR platform is handled under the agreement with each customer."]],
    ["How we use information", [["To respond to demo, quote and sales requests", "To provide, support and improve our services", "To send service-related communication you have asked for"]]],
    ["Cookies and tracking", ["The website remembers your colour theme and your cookie choice in your own browser. This needs no consent and is not shared.", "Only if you press Accept in the cookie notice, we load:", ["Meta Pixel (Facebook and Instagram), to see which ads lead to enquiries. If you send a form, Meta also receives your email, phone number and name in hashed form, with your IP address and browser type", "Google Analytics, when it is switched on, to count visits and see which pages are read"], "If you press Reject, none of these load. You can change your answer at any time with Cookie settings at the bottom of every page.", "Fonts are loaded from Google Fonts, so Google receives your IP address when a page opens."]],
    ["Data security", ["We use secure cloud infrastructure, encrypted connections, role-based access control, multi-factor authentication and tenant isolation to protect data."]],
    ["Sharing", ["We do not sell personal information. We share it only with service providers who help us operate our services, or where required by law."]],
    ["Your rights", ["You may request access to, correction of, or deletion of your personal information by contacting us."]]] }, { label: "Privacy policy", group: "Privacy & terms", help: "sections: [heading, paragraphs]. A paragraph that is a list becomes bullet points." }));
}
export function terms() {
  return legal(c("page.terms.content", { title: "Terms & Conditions", path: "/terms/", description: "The terms for using the SublimeHR website and services: use of the site, subscriptions, intellectual property, liability and changes.", intro: "The terms that apply when you use our website and services.", sections: [
    ["Use of the website", ["By using this website you agree to these terms. Content is provided for general information about SublimeHR products and services."]],
    ["Subscriptions", ["Use of the SublimeHR platform is governed by the subscription agreement or order form agreed with each customer. Monthly plans are month-to-month; annual plans run for 12 months with auto-renewal."]],
    ["Intellectual property", ["The SublimeHR name, logo, software and website content are the property of SublimeHR and may not be used without permission."]],
    ["Limitation of liability", ["To the extent permitted by law, SublimeHR is not liable for indirect or consequential losses arising from use of this website."]],
    ["Changes", ["We may update these terms from time to time. The latest version will always be available on this page."]]] }, { label: "Terms of use", group: "Privacy & terms", help: "sections: [heading, paragraphs]. A paragraph that is a list becomes bullet points." }));
}
export function notFound() {
  const body = `${phero({ eyebrow: t("404.eyebrow", "Error 404"), tone: "peach", title: `${t("404.title", "This page is")} ${squiggle(t("404.word", "on leave."))}`, lead: t("404.lead", "Its balance says 0 days, but it left anyway. Let's get you somewhere useful."), actions: btn(t("404.home", "Back to home"), "/") + btn(t("404.demos", "Try the live demos"), "/#playground", { alt: true, ic: "play" }) })}`;
  return page({ title: "Page not found", description: "The page you are looking for could not be found.", path: "/404.html", active: "", noindex: true, body });
}
