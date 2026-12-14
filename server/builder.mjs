// Rebuilds dist/ after a save. Builds run one at a time in a child process (fresh templates every time);
// saves that arrive during a build are folded into one more build right after it.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const state = { running: false, queued: false, last: null, version: 0, waiters: [] };

function run() {
  state.running = true; state.queued = false;
  const started = Date.now();
  let out = "";
  const p = spawn(process.execPath, ["build.mjs"], { cwd: root, env: process.env });
  p.stdout.on("data", (d) => (out += d));
  p.stderr.on("data", (d) => (out += d));
  p.on("close", (code) => {
    state.last = { ok: code === 0, at: new Date(), ms: Date.now() - started, log: out.trim().slice(-4000) };
    if (code === 0) state.version++;
    state.running = false;
    if (code !== 0) console.error("Build failed:\n" + out);
    if (state.queued) return run();
    const w = state.waiters.splice(0);
    w.forEach((fn) => fn(state.last));
  });
}

// returns a promise that resolves when a build that includes the latest save has finished
export function rebuild() {
  return new Promise((resolve) => {
    state.waiters.push(resolve);
    if (state.running) state.queued = true;
    else run();
  });
}
export const buildStatus = () => ({ running: state.running, queued: state.queued, version: state.version, last: state.last });
