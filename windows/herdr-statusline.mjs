// Claude Code statusline for Agent Usage (works on Windows, macOS and Linux).
// Claude Code passes its statusline JSON on stdin; this writes its rate limits to
// ~/.claude/statusline/.usage-cache.json, which agent-usage reads for Claude's
// weekly and 5-hour limits, and prints a one-line status.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = path.join(os.homedir(), ".claude", "statusline");
const cache = path.join(dir, ".usage-cache.json");

const readStdin = () => new Promise((resolve) => {
  let raw = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (d) => (raw += d));
  process.stdin.on("end", () => resolve(raw));
  process.stdin.on("error", () => resolve(raw));
});

const raw = await readStdin();
let input = {};
try { input = JSON.parse(raw); } catch {}

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v
  : typeof v === "string" && v.trim() !== "" && Number.isFinite(+v) ? +v : null);
const pct = (w) => (w ? num(w.used_percentage ?? w.utilization) : null);
const when = (w) => {
  const v = w?.resets_at;
  if (v == null) return null;
  const n = num(v);
  if (n != null) return new Date(n < 1e12 ? n * 1000 : n).toISOString(); // seconds or ms
  const t = Date.parse(v);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
};

const rl = input.rate_limits ?? {};
const out = {};
if (pct(rl.five_hour) != null) { out.fiveHour = pct(rl.five_hour); out.fiveHourResets = when(rl.five_hour); }
if (pct(rl.seven_day) != null) { out.sevenDay = pct(rl.seven_day); out.sevenDayResets = when(rl.seven_day); }

if (Object.keys(out).length) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${cache}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(out));
    fs.renameSync(tmp, cache);
  } catch {}
}

const parts = [input.model?.display_name ?? "Claude"];
const cwd = input.workspace?.current_dir ?? input.cwd;
if (cwd) parts.push(path.basename(cwd));
if (out.fiveHour != null) parts.push(`5h ${Math.round(out.fiveHour)}%`);
if (out.sevenDay != null) parts.push(`7d ${Math.round(out.sevenDay)}%`);
process.stdout.write(parts.join(" · "));
