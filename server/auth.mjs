// Admin login: scrypt password hashes in MongoDB, a signed HttpOnly session cookie, and a lock after
// 5 wrong passwords from one address for 15 minutes.
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from "node:crypto";
import { col } from "./db.mjs";

const COOKIE = "shr_admin";
const DAY = 24 * 60 * 60 * 1000;
let secret = process.env.SESSION_SECRET || "";

export async function initSecret() {
  if (secret) return;
  const s = await col("settings").findOne({ _id: "secret" });
  if (s?.value) { secret = s.value; return; }
  secret = randomBytes(32).toString("hex");
  await col("settings").updateOne({ _id: "secret" }, { $setOnInsert: { value: secret } }, { upsert: true });
  secret = (await col("settings").findOne({ _id: "secret" })).value;
}

export function hashPassword(pw) {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: scryptSync(pw, salt, 64).toString("hex") };
}
const NOBODY = hashPassword(randomBytes(16).toString("hex"));
export function checkPassword(pw, user) {
  // an unknown name takes as long as a wrong password, so the time does not tell which names exist
  if (!user?.hash) { scryptSync(String(pw), NOBODY.salt, 64); return false; }
  const a = Buffer.from(user.hash, "hex"), b = scryptSync(String(pw), user.salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const passwordProblem = (pw) => (!pw || String(pw).length < 10 ? "Use at least 10 characters." : null);

const sign = (data) => createHmac("sha256", secret).update(data).digest("base64url");
function makeToken(user, days = 7) {
  const body = Buffer.from(JSON.stringify({ u: user.username, v: user.tokenVersion || 0, exp: Date.now() + days * DAY })).toString("base64url");
  return body + "." + sign(body);
}
function readToken(tok) {
  if (!tok || !tok.includes(".")) return null;
  const [body, sig] = tok.split(".");
  const good = sign(body);
  if (sig.length !== good.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try { const d = JSON.parse(Buffer.from(body, "base64url").toString()); return d.exp > Date.now() ? d : null; } catch { return null; }
}
const cookies = (req) => Object.fromEntries((req.headers.cookie || "").split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf("="); let v = c.slice(i + 1); try { v = decodeURIComponent(v); } catch { /* not ours */ } return [c.slice(0, i), v]; }));

export function setSession(req, res, user) {
  const secure = req.secure || req.headers["x-forwarded-proto"] === "https";
  res.setHeader("Set-Cookie", `${COOKIE}=${makeToken(user)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${7 * 86400}${secure ? "; Secure" : ""}`);
}
export function clearSession(res) { res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`); }

// failed logins per address
const fails = new Map();
export function lockedFor(ip) {
  const f = fails.get(ip);
  if (!f || f.n < 5) return 0;
  const left = f.at + 15 * 60 * 1000 - Date.now();
  if (left <= 0) { fails.delete(ip); return 0; }
  return left;
}
export const noteFail = (ip) => { const f = fails.get(ip) || { n: 0, at: 0 }; f.n++; f.at = Date.now(); fails.set(ip, f); };
export const noteOk = (ip) => fails.delete(ip);

// middleware: req.user for a valid session, else 401
export async function requireUser(req, res, next) {
  const d = readToken(cookies(req)[COOKIE]);
  if (d) {
    const user = await col("users").findOne({ username: d.u, disabled: { $ne: true } });
    if (user && (user.tokenVersion || 0) === d.v) {
      req.user = user;
      if (!user.lastSeen || Date.now() - user.lastSeen > 60000) col("users").updateOne({ _id: user._id }, { $set: { lastSeen: new Date() } }).catch(() => {});
      return next();
    }
  }
  res.status(401).json({ ok: false, error: "Please sign in." });
}
export const requireAdmin = (req, res, next) => (req.user?.role === "admin" ? next() : res.status(403).json({ ok: false, error: "Only an admin can do this." }));
export const publicUser = (u) => ({ username: u.username, name: u.name || u.username, email: u.email || "", role: u.role, lastLogin: u.lastLogin, lastSeen: u.lastSeen, createdAt: u.createdAt, disabled: !!u.disabled });

// first start: the owner account from .env (ADMIN_USER / ADMIN_PASSWORD) when there is no user yet
export async function bootstrapOwner() {
  if (await col("users").countDocuments()) return null;
  const username = (process.env.ADMIN_USER || "").trim().toLowerCase(), pw = process.env.ADMIN_PASSWORD || "";
  if (!username || passwordProblem(pw)) return "No admin user yet. Set ADMIN_USER and ADMIN_PASSWORD (10+ characters) in .env, or run: npm run admin:create";
  await col("users").insertOne({ username, name: process.env.ADMIN_NAME || "Owner", role: "admin", ...hashPassword(pw), createdAt: new Date() });
  return `Admin user "${username}" created from .env.`;
}
