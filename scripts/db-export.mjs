// Save the panel's content to database/sublimehr-content.json, to move it to another server through git.
// Holds: every block and text, Google settings per page, site settings (not the session secret) and uploaded photos.
// Not included on purpose: enquiries (personal data), users (passwords) and the activity log.
//   npm run db:export
import { writeFileSync, mkdirSync } from "node:fs";
import { connect, col, media, close } from "../server/db.mjs";

await connect();
const content = (await col("content").find({ edited: true }).toArray()).map(({ _id, type, key, value, updatedAt, updatedBy }) => ({ _id, type, key, value, updatedAt, updatedBy }));
const seo = await col("seo").find().toArray();
const settings = await col("settings").find({ _id: { $ne: "secret" } }).toArray();
const files = [];
for (const f of await col("media.files").find().toArray()) {
  const chunks = [];
  for await (const c of media().openDownloadStream(f._id)) chunks.push(c);
  files.push({ filename: f.filename, metadata: f.metadata, data: Buffer.concat(chunks).toString("base64") });
}
mkdirSync("database", { recursive: true });
writeFileSync("database/sublimehr-content.json", JSON.stringify({ exportedAt: new Date(), content, seo, settings, media: files }, null, 1));
console.log(`Exported ${content.length} edited blocks/texts, ${seo.length} page settings, ${files.length} photos → database/sublimehr-content.json`);
await close();
