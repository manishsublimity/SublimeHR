// Editable text of the home page (src/home2.mjs). Applied once with scripts/wrap-text.mjs.
export default {
  file: "src/home2.mjs",
  imports: 'import { c, t, ta, seo, headExtra } from "./cms.mjs";',
  blocks: [
    ["industries", "home.industries", { label: "Industry stories (hero office)", group: "Home page", title: "name", help: "Each industry changes the hero office: lead line, job titles, headaches, the live feed and the six needs around the character. Keep 7 roles, props and hats per industry." }],
    ["peeks", "home.peeks", { label: "Flip cards: things you didn't know", group: "Home page", cols: ["Question", "Answer", "Badge", "Colour (sun, lilac, mint, coral, ink, white)"] }],
    ["stopsDefault", "home.dayStops", { label: "One day timeline stops", group: "Home page", cols: ["Position %", "Time", "Title", "Text"] }],
    ["steps", "home.appSteps", { label: "Phone walkthrough steps", group: "Home page", cols: ["Icon", "Title", "Text"] }],
    ["roles", "home.roles", { label: "Role tabs", group: "Home page", cols: ["Role", "Character (0 to 6)", "Text"] }],
    ["ticks2", "home.ticker", { label: "Ticker words (second row)", group: "Home page", help: "The first row shows the module names." }],
    ["showBtns", "home.subiMenu", { label: "Subi helper menu", group: "Home page", cols: ["Action (do not change)", "Icon", "Label"] }]
  ],
  texts: [
    // movie
    ["home.movie.tip", 'data-movie data-tip="«a:That is the employee app, playing by itself. Tap a step to jump in.»"'],
    ["home.movie.title", '<h2 id="h-movie">«Twenty seconds on a phone.»</h2>'],
    ["home.movie.lead", "<p>«Sign in, clock in, ask for leave, check shifts and open a payslip. This is the employee app, playing by itself. Tap any step to jump in.»</p>"],
    ["home.movie.say", 'data-say-movie aria-live="polite">«Watch me do the whole day.»</div>'],
    // day
    ["home.day.tip", 'data-day data-tip="«a:Watch Aisha walk through a working day.»"'],
    // footer
    ["footer.about", "<p>«Powering your worklife, attendance, leave, payroll and self-service in one friendly platform.»</p>\n        <div class=\"footer__contact\">"],
    ["footer.callLabel", '<i>${icon("call", "ic")}</i><span><small>«Call us»</small><b>${site.phone}</b>'],
    ["footer.waLabel", '<i>${icon("message", "ic")}</i><span><small>«WhatsApp»</small><b>Chat with us</b></span></a></div>\n      </div>\n      ${col("Product"'],
    ["footer.waText", '<b>«Chat with us»</b></span></a></div>\n      </div>\n      ${col("Product"'],
    ["footer.rights", "${new Date().getFullYear()} SublimeHR. «All rights reserved.»</span>"],
    // head
    ["home.head.title", "<title>«SublimeHR: HR that is alive»</title>"],
    // hero
    ["home.hero.tip", 'data-hero data-tip="«a:Pick an industry below. I\'ll change the whole office.»"'],
    ["home.hero.h1", '<h1 id="h1">«Attendance, leave and payroll in one HR system.»</h1>'],
    ["home.hero.fact", '<p class="hero__fact">«70+ features, 13 built-in reports, English and Arabic.»</p>'],
    ["home.hero.cta", '<div class="hero__cta"><a class="btn btn--on btn--lg" href="/book-demo/">«Book a free demo»</a><a class="link" href="#lab">'],
    ["home.hero.link", '<a class="link" href="#lab">«Play with it live»</a>'],
    ["home.hero.pick", '<p class="dock__lbl" id="pick-lbl">«Pick your industry»<small>'],
    ["home.hero.pickSmall", "<small>«and watch the office change»</small></p>"],
    // product dashboard
    ["home.prod.tip", 'data-prod data-tip="«a:This dashboard fills as the characters work. Click the left icons to switch views.»"'],
    ["home.prod.title", '<h2 id="h-prod">«Behind every character, one dashboard.»</h2>'],
    ["home.prod.lead", "<p>«Everything the characters just did shows up here, live. HR sees who is in, who is away and what payroll will cost, without chasing anyone.»</p>"],
    ["home.prod.point1", '<span>«Attendance, leave and overtime in one view»</span>'],
    ["home.prod.point2", '<span>«Alerts for late arrivals, clashes and expiring documents»</span>'],
    ["home.prod.point3", '<span>«13 built-in reports, ready for the audit»</span>'],
    ["home.prod.cta", '<a class="btn" href="/software/reports-analytics/">«See reports and analytics»</a>'],
    // rhythm
    ["home.rhythm.tip", 'data-rhythm data-tip="«a:Touch a need around the character. It explains itself.»"'],
    ["home.rhythm.title", '<h2 id="h-rhythm">«Every industry has its own rhythm.»</h2>'],
    ["home.rhythm.sub1", '<p class="rhythm__sub">«The usual headaches»</p>'],
    ["home.rhythm.sub2", '<p class="rhythm__sub">«Modules that fit»</p>'],
    ["home.rhythm.hint", '<p class="rhythm__hint">«Touch a need around the character and listen to what it says.»</p>'],
    ["home.rhythm.say", 'data-say-core aria-live="polite">«Hover a need around me.»</div>'],
    // lab
    ["home.lab.tip", 'data-lab data-tip="«a:Want a tour of these? Click me and pick something to see.»"'],
    ["home.lab.title", '<h2 id="h-lab">«Try SublimeHR before you book.»</h2>'],
    ["home.lab.lead", "<p>«Six working mini versions of SublimeHR. Punch a clock, pick leave dates, move payroll sliders, rotate a roster. The numbers are real arithmetic. Not sure where to start? Click Subi, the robot, and it will show you.»</p>"],
    ["home.lab.clockTitle", "<h3>«Clock in»</h3><p>Fingerprint, selfie"],
    ["home.lab.clockText", "<p>«Fingerprint, selfie or GPS. Grace and late rules run themselves.»</p>"],
    ["home.lab.leaveTitle", "<h3>«Request leave»</h3>"],
    ["home.lab.leaveText", "<p>«Pick two dates. Weekends are skipped.»</p>"],
    ["home.lab.payTitle", "<h3>«Payroll»</h3><p>Overtime and unpaid"],
    ["home.lab.payText", "<p>«Overtime and unpaid leave flow into the payslip.»</p>"],
    ["home.lab.permTitle", "<h3>«Permissions»</h3><p>Switch roles"],
    ["home.lab.permText", "<p>«Switch roles, flip access, see what they see.»</p>"],
    ["home.lab.hereTitle", "<h3>«Who's in»</h3><p>Scrub"],
    ["home.lab.hereText", "<p>«Scrub through the morning and watch the board fill.»</p>"],
    ["home.lab.rosterTitle", "<h3>«Shift roster»</h3><p>Click a shift"],
    ["home.lab.rosterText", "<p>«Click a shift to rotate it. Coverage is checked live, so no day goes understaffed.»</p>"],
    // peek
    ["home.peek.tip", 'class="peek" aria-labelledby="h-peek" data-tip="«a:Flip a card. The curious ones learn the most.»"'],
    ["home.peek.title", '<h2 id="h-peek">«Things you didn\'t know HR could do.»</h2>'],
    ["home.peek.lead", "<p>«Each of these is a question your team asks every month. Turn a card over for the answer.»</p>"],
    // roles
    ["home.roles.tip", 'data-roles data-tip="«a:Same data, four screens. Pick a role to see what they see.»"'],
    ["home.roles.title", '<h2 id="h-roles">«Everyone sees a different company.»</h2>'],
    ["home.roles.lead", "<p>«One set of records, four different screens. Pick a role and use its screen: clock in as an employee, approve as a manager, search as HR, close payroll as finance.»</p>"],
    // modules
    ["home.mods.tip", 'class="mods" aria-labelledby="h-mods" data-tip="«a:Ten modules, one employee record.»"'],
    ["home.mods.title", '<h2 id="h-mods">«Everything behind the people.»</h2>'],
    ["home.mods.link", '<a class="link link--ink" href="/features/">«See all features»</a>'],
    ["home.mods.more", '<em class="md__go">«Read more»</em>'],
    // why
    ["home.why.title", '<h2 id="h-why">«Little things that save HR time.»</h2>'],
    // score
    ["home.score.n1", '<b data-count="70" data-suf="+">70+</b><span>«Feature areas»</span><small>From hire'],
    ["home.score.s1", "<small>«From hire to retire, in one employee record»</small>"],
    ["home.score.n2", '<b data-count="13">13</b><span>«Built-in reports»</span>'],
    ["home.score.s2", "<small>«Audit-ready and exportable in a click»</small>"],
    ["home.score.n3", '<b data-count="2">2</b><span>«Panels»</span>'],
    ["home.score.s3", "<small>«One for admin and HR, one for employees»</small>"],
    ["home.score.n4", '<b data-lang>EN</b><span>«Languages»</span>'],
    ["home.score.s4", "<small>«Left to right and right to left, switch in a tap»</small>"],
    // ask
    ["home.ask.tip", 'data-ask data-tip="«a:Ask me anything about SublimeHR.»"'],
    ["home.ask.title", '<h2 id="h-ask">«Ask Subi anything.»</h2>'],
    ["home.ask.lead", "<p>«Pick a question or type your own. Subi answers instantly.»</p>"],
    ["home.ask.hello", '<div class="msg bot">«Hi, I\'m Subi. Pick a question on the left or type your own.»</div>'],
    ["home.ask.popular", "<div class=\"chat__hint\"><b>«Popular right now»</b>"],
    ["home.ask.note", "<p>«Or ask in your own words below. A real person replies within one business day.»</p>"],
    ["home.ask.placeholder", 'placeholder="«a:For example: Do you support biometric devices?»"'],
    // meet
    ["home.meet.tip", 'class="meet" aria-labelledby="h-meet" data-tip="«a:Ready? Book a walkthrough.»"'],
    ["home.meet.title", '<h2 id="h-meet">«Meet your workforce.»</h2>'],
    ["home.meet.lead", "<p>«A 30-minute walkthrough, built around how your industry really works.»</p>"],
    ["home.meet.point1", "${icon(\"check\", \"ic\")}«Free, no commitment»</li>"],
    ["home.meet.point2", "${icon(\"check\", \"ic\")}«Built around your industry»</li>"],
    ["home.meet.point3", "${icon(\"check\", \"ic\")}«Live in days»</li>"],
    ["home.meet.cta", '<a class="btn btn--on btn--lg" href="/book-demo/">«Book a free demo»</a><a class="link" href="/pricing/">'],
    ["home.meet.link", '<a class="link" href="/pricing/">«See pricing»</a>'],
    ["home.meet.alt", '<p class="meet__alt">«Different industry? <a class="link" href="/contact/">Tell us how your team works</a>.»</p>'],
    ["home.meet.pop1", '<span class="pop pop1">${icon("check", "ic")}«Leave approved»</span>'],
    ["home.meet.pop2", '<span class="pop pop2">${icon("wallet", "ic")}«412 payslips sent»</span>'],
    ["home.meet.pop3", '<span class="pop pop3">${icon("clock", "ic")}«98% on time»</span>'],
    // subi
    ["home.subi.menuTitle", "<b>«What should I show you?»</b>"],
    ["home.subi.label", '<span class="subi__lbl">«Ask Subi»</span>'],
    ["home.sound.nudge", 'data-nudge hidden>«Turn the sound on for the full demo.»</div>']
  ]
};
