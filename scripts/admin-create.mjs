// Create (or reset the password of) an admin panel user.
//   npm run admin:create -- <username> <password> [admin|editor]
import { connect, col, close } from "../server/db.mjs";
import { hashPassword, passwordProblem } from "../server/auth.mjs";

const [username = "", password = "", role = "admin"] = process.argv.slice(2);
if (!/^[a-z0-9._-]{3,30}$/i.test(username) || passwordProblem(password)) {
  console.log("Usage: npm run admin:create -- <username> <password with 10+ characters> [admin|editor]");
  process.exit(1);
}
await connect();
const u = username.toLowerCase();
await col("users").updateOne({ username: u }, { $set: { role: role === "editor" ? "editor" : "admin", ...hashPassword(password) }, $setOnInsert: { name: u, createdAt: new Date() }, $inc: { tokenVersion: 1 } }, { upsert: true });
console.log(`User "${u}" is ready (${role === "editor" ? "editor" : "admin"}).`);
await close();
