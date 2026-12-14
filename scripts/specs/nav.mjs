// Editable text of the header menu (src/navparts.mjs).
export default {
  file: "src/navparts.mjs",
  imports: 'import { t } from "./cms.mjs";',
  texts: [
    ["nav.product", '${cur("features")}>«Product» ${icon("chevron", "chev")}'],
    ["nav.productTitle", '${feat("Product", «s:"Everything behind the people."»'],
    ["nav.productText", '«s:"Ten modules that share one employee record, so nothing is typed twice."»'],
    ["nav.productCta", '«s:"See all features"», "/features/"'],
    ["nav.industries", '<a href="/industries/"${cur("industries")}>«Industries»</a>'],
    ["nav.pricing", '<a href="/pricing/"${cur("pricing")}>«Pricing»</a>'],
    ["nav.integrations", '<a href="/integrations/"${cur("integrations")}>«Integrations»</a>'],
    ["nav.company", '${cur("company")}>«Company» ${icon("chevron", "chev")}'],
    ["nav.companyTitle", '${feat("Company", «s:"Say hello."»'],
    ["nav.companyText", '«s:"Ask about demos, support or partnerships."»'],
    ["nav.companyCta", '«s:"Contact us"», "/contact/", who(omar, 1)'],
    ["nav.about", '"building", «s:"About us"», "Mission &amp; vision"'],
    ["nav.aboutSmall", ', «s:"Mission &amp; vision"»)'],
    ["nav.custom", '"code", «s:"Custom development"», "Built around your workflow"'],
    ["nav.customSmall", ', «s:"Built around your workflow"»)'],
    ["nav.faq", '"message", «s:"FAQ"», "Ask our HR assistant"'],
    ["nav.faqSmall", ', «s:"Ask our HR assistant"»)'],
    ["nav.contact", '"call", «s:"Contact"», "We reply within 1 business day"'],
    ["nav.contactSmall", ', «s:"We reply within 1 business day"»)'],
    ["nav.cta", '<a class="btn btn--on nav__cta-m" href="/book-demo/">«Book a demo»</a>'],
    ["nav.cta2", '<a class="btn btn--on nav__cta" href="/book-demo/">«Book a demo»</a>']
  ]
};
