// One-off: put the Meta Pixel ID into the CMS site settings (same place the admin panel saves it).
// Usage: node scripts/set-meta-pixel.mjs 1874202130376419   (empty argument removes it)
import { connect, col, close } from "../server/db.mjs";

const id = String(process.argv[2] || "").replace(/\s/g, "");
if (id && !/^\d{10,20}$/.test(id)) { console.error("The Meta Pixel ID is only digits."); process.exit(1); }
await connect();
await col("settings").updateOne({ _id: "google" }, { $set: { metaPixel: id } }, { upsert: true });
await col("activity").insertOne({ at: new Date(), by: "script", action: "changed site settings", target: "Meta Pixel", detail: id || "removed" });
const g = await col("settings").findOne({ _id: "google" });
console.log("metaPixel is now:", JSON.stringify(g.metaPixel));
await close();
