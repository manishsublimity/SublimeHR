// Developer tool: makes hard-coded template text editable in the admin panel without changing the output.
//   node scripts/wrap-text.mjs <spec.mjs>
// The spec exports { file, texts, blocks }:
//   texts:  [key, context]  context is a unique piece of the file with the editable part between « and ».
//           «a:...» marks an attribute value (it is HTML-escaped when an editor changes it).
//           «s:"..."» marks a JS string literal inside an expression; it becomes t(key, "...").
//   blocks: [name, key, meta]  turns `const name = [ ... ];` into `const name = c("key", [ ... ], meta);`
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const spec = (await import(pathToFileURL(resolve(process.argv[2])).href)).default;
const raw = readFileSync(spec.file, "utf8");
const crlf = raw.includes("\r\n");
let s = raw.replace(/\r\n/g, "\n");
const fail = (m) => { console.error(m); process.exit(1); };
let n = 0;

for (const [key, ctx] of spec.texts || []) {
  const m = /«(a:|s:)?([\s\S]*?)»/.exec(ctx);
  if (!m) fail("no marker: " + key);
  const plain = ctx.replace(m[0], m[2]);
  const at = s.indexOf(plain);
  if (at < 0) fail("not found: " + key + "\n  " + plain);
  if (s.indexOf(plain, at + 1) >= 0) fail("not unique: " + key + "\n  " + plain);
  if (m[2].includes("${") || m[2].includes("`")) fail("text has a template expression: " + key);
  const call = m[1] === "s:" ? `t(${JSON.stringify(key)}, ${m[2]})` : `\${${m[1] ? "ta" : "t"}(${JSON.stringify(key)}, ${JSON.stringify(m[2])})}`;
  s = s.slice(0, at) + ctx.slice(0, m.index) + call + ctx.slice(m.index + m[0].length) + s.slice(at + plain.length);
  n++;
}

for (const [name, key, meta] of spec.blocks || []) {
  const re = new RegExp(`(\\n(?:export )?const ${name} = )([\\[{])`);
  const mm = re.exec(s);
  if (!mm) fail("block not found: " + name);
  const start = mm.index + mm[1].length;
  // walk brackets to the matching close
  let depth = 0, i = start, q = null;
  for (; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === "\\") { i++; continue; } if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'" || ch === "`") { q = ch; continue; }
    if (ch === "[" || ch === "{") depth++;
    else if (ch === "]" || ch === "}") { depth--; if (depth === 0) break; }
  }
  s = s.slice(0, start) + `c(${JSON.stringify(key)}, ` + s.slice(start, i + 1) + `, ${JSON.stringify(meta || {})})` + s.slice(i + 1);
  n++;
}

if (spec.imports && !s.includes(spec.imports)) {
  const first = s.indexOf("\nimport ");
  s = s.slice(0, first + 1) + spec.imports + "\n" + s.slice(first + 1);
}
writeFileSync(spec.file, crlf ? s.replace(/\n/g, "\r\n") : s);
console.log(`${spec.file}: ${n} changes`);
