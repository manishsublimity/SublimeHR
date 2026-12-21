// Load database/sublimehr-content.json (made by npm run db:export) into this server's MongoDB, then rebuild.
//   npm run db:import -- --yes      replaces edited content, Google settings and photos; users and enquiries stay
import { readFileSync, existsSync } from "node:fs";
import { Readable } from "node:stream";
import { execFileSync } from "node:child_process";
import { connect, col, media, close } from "../server/db.mjs";

const file = "database/sublimehr-content.json";
if (!existsSync(file)) { console.log(`No ${file}. Run npm run db:export on the computer that has the content.`); process.exit(1); }
if (!process.argv.includes("--yes")) { console.log("This replaces the edited content of this database. Run again with --yes to go ahead."); process.exit(1); }
const data = JSON.parse(readFileSync(file, "utf8"));
await connect();
await col("content").updateMany({}, { $set: { edited: false } });
for (const d of data.content) await col("content").updateOne({ _id: d._id }, { $set: { type: d.type, key: d.key, value: d.value, edited: true, updatedAt: new Date(d.updatedAt || Date.now()), updatedBy: d.updatedBy || "import" } }, { upsert: true });
await col("seo").deleteMany({});
if (data.seo.length) await col("seo").insertMany(data.seo);
for (const s of data.settings) await col("settings").replaceOne({ _id: s._id }, s, { upsert: true });
for (const f of data.media || []) {
  const old = await col("media.files").findOne({ filename: f.filename });
  if (old) await media().delete(old._id);
  await new Promise((ok, bad) => Readable.from(Buffer.from(f.data, "base64")).pipe(media().openUploadStream(f.filename, { metadata: f.metadata })).on("finish", ok).on("error", bad));
}
await close();
console.log(`Imported ${data.content.length} edited blocks/texts, ${data.seo.length} page settings, ${(data.media || []).length} photos. Rebuilding…`);
execFileSync(process.execPath, ["build.mjs"], { stdio: "inherit" });
