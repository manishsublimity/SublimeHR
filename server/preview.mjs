// Renders one page with unsaved edits laid over what is saved, for the live picture in the header and footer
// builders. Runs in its own process (the templates read the CMS once, while they load).
// stdin: { path: "/" | "/about/", texts: {key: value}, blocks: {key: value} }  →  stdout: the page HTML
import { connect, loadSnapshot } from "./db.mjs";
import { setCms } from "../src/cms.mjs";

let raw = "";
for await (const ch of process.stdin) raw += ch;
const input = JSON.parse(raw || "{}");
let snap = { collections: {}, texts: {}, seo: {}, settings: {} };
try { await connect({ timeout: 2500 }); snap = await loadSnapshot(); } catch { /* code defaults */ }
Object.assign(snap.texts, input.texts || {});
Object.assign(snap.collections, input.blocks || {});
setCms(snap);
const P = await import("../src/pages.mjs");
const { home2 } = await import("../src/home2.mjs");
process.stdout.write(input.path === "/" ? home2("/") : P.about(), () => process.exit(0));
