// Fill a new MongoDB with the site's content: every block, text and page from the code (a build does that),
// then the saved panel content from database/sublimehr-content.json when that file exists.
//   npm run db:seed
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync(process.execPath, ["build.mjs"], { stdio: "inherit" });
if (existsSync("database/sublimehr-content.json")) execFileSync(process.execPath, ["scripts/db-import.mjs", "--yes"], { stdio: "inherit" });
console.log("Database ready.");
