#!/usr/bin/env node
// Installs WSL Claude auto-resume on a Herdr machine (default: `wsl`) from Windows.
//
//   node windows/wsl-resume/install.mjs [--machine wsl] [--uninstall]
//
// Through `hc`, it copies herdr-agent-record, herdr-resume-agents and herdr-resume-here to
// ~/.local/bin, adds SessionStart and SessionEnd hooks to ~/.claude/settings.json (backed up
// first; other hooks stay), and enables the systemd user unit herdr-resume-agents.service.
// It never touches other files. Rerunning it is safe.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const machine = opt("--machine") ?? "wsl";
const uninstall = args.includes("--uninstall");
const here = path.dirname(fileURLToPath(import.meta.url));
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const SCRIPTS = ["herdr-agent-record", "herdr-resume-agents", "herdr-resume-here"];
const UNIT = "herdr-resume-agents.service";

const hc = (argv, input) => {
  const r = spawnSync("hc", argv, { encoding: "utf8", input, windowsHide: true });
  if (r.error) throw new Error(`hc not found: install herdr-core (${r.error.message})`);
  return r;
};
const sh = (script) => {
  const r = hc(["exec", "--on", machine, "--", "sh", "-c", script]);
  if (r.status !== 0) throw new Error(`on ${machine}: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout;
};
const write = (file, text) => {
  const r = hc(["file", "write", "--on", machine, file], text);
  if (r.status !== 0) throw new Error(`could not write ${file}: ${(r.stderr || r.stdout).trim()}`);
};

const home = sh('printf %s "$HOME"').trim();
if (!home.startsWith("/")) throw new Error(`unexpected home on ${machine}: ${home}`);
const bin = `${home}/.local/bin`, record = `${bin}/herdr-agent-record`;
const settingsPath = `${home}/.claude/settings.json`;
console.log(`${machine}: home ${home}`);

// Claude Code settings: add or remove our two hooks, leave the rest as it is.
const raw = sh(`cat '${settingsPath}' 2>/dev/null || true`);
let settings = {};
if (raw.trim()) { try { settings = JSON.parse(raw); } catch { throw new Error(`${settingsPath} is not valid JSON; fix it first`); } }
const ours = (entry) => JSON.stringify(entry).includes(record);
let changed = false;
settings.hooks ??= {};
for (const ev of ["SessionStart", "SessionEnd"]) {
  const list = settings.hooks[ev] ?? [];
  if (uninstall) {
    const kept = list.filter((e) => !ours(e));
    if (kept.length !== list.length) { changed = true; if (kept.length) settings.hooks[ev] = kept; else delete settings.hooks[ev]; }
  } else if (!list.some(ours)) {
    settings.hooks[ev] = [...list, { hooks: [{ type: "command", command: record, timeout: 5 }] }];
    changed = true;
  }
}
if (changed) {
  if (raw.trim()) sh(`cp '${settingsPath}' '${settingsPath}.bak-herdr-resume-${stamp}'`);
  sh(`mkdir -p '${home}/.claude'`);
  write(settingsPath, JSON.stringify(settings, null, 2) + "\n");
  console.log(`${uninstall ? "removed" : "added"} SessionStart/SessionEnd hooks in ${settingsPath}`);
} else console.log(`hooks already ${uninstall ? "absent" : "present"} in ${settingsPath}`);

if (uninstall) {
  sh(`systemctl --user disable --now ${UNIT} 2>/dev/null; rm -f '${home}/.config/systemd/user/${UNIT}' ${SCRIPTS.map((s) => `'${bin}/${s}'`).join(" ")}; systemctl --user daemon-reload 2>/dev/null; true`);
  console.log("removed the scripts and the unit (records in ~/.local/state/herdr-agents are kept)");
  process.exit(0);
}

// Scripts and the boot unit.
sh(`mkdir -p '${bin}' '${home}/.config/systemd/user'`);
for (const s of SCRIPTS) write(`${bin}/${s}`, fs.readFileSync(path.join(here, s), "utf8").replace(/\r\n/g, "\n"));
write(`${home}/.config/systemd/user/${UNIT}`, fs.readFileSync(path.join(here, UNIT), "utf8").replace(/\r\n/g, "\n"));
sh(`chmod +x ${SCRIPTS.map((s) => `'${bin}/${s}'`).join(" ")} && for s in ${SCRIPTS.join(" ")}; do sh -n '${bin}'/$s; done`);
console.log(`installed ${SCRIPTS.join(", ")} in ${bin}`);
const unit = sh(`systemctl --user daemon-reload && systemctl --user enable ${UNIT} >/dev/null 2>&1; systemctl --user is-enabled ${UNIT} 2>&1 || true`).trim();
console.log(`${UNIT}: ${unit}`);
if (unit !== "enabled") console.log("  ! needs systemd in WSL (see docs/windows-wsl-ssh.md); without it, run herdr-resume-agents by hand after WSL starts");
const linger = sh(`loginctl show-user "$(id -un)" -p Linger 2>/dev/null || true`).trim();
if (linger !== "Linger=yes") console.log(`  ! user lingering is off (${linger || "unknown"}): the unit runs only once you log in. Enable it with: sudo loginctl enable-linger $USER`);
if (!sh("command -v claude || true").trim()) console.log(`  ! claude is not on ${machine}'s PATH`);
console.log("\nDone. Claude Code sessions started from now on in Herdr terminals are resumed after WSL restarts.");
console.log(`Check what would happen: hc exec --on ${machine} -- ${bin}/herdr-resume-agents --dry-run`);
