#!/usr/bin/env node
// One-step Herdr Power Tools install for Windows.
//
//   node windows/install.mjs [--deps] [--statusline] [--update] [--no-switch] [--home <dir>]
//
//   --deps        install missing Git for Windows, ripgrep and GitHub CLI with winget
//   --statusline  point Claude Code's statusLine at windows/herdr-statusline.mjs
//                 (replaces any existing statusLine; settings.json is backed up)
//   --update      replace mods and the layout installed earlier (old copies are backed up)
//   --no-switch   don't switch Herdr to the herdr-powertools layout
//   --home <dir>  the Herdr app home (default: HERDR_APP_HOME, else ~/.config/herdr-app)
//
// What it does: checks the tools the mods run, adds Git's sh.exe to the user PATH,
// copies every package's mods (packages without a RECIPE.md are skipped), installs
// the layout without blocks whose mod isn't installed, merges windows/keys.json into
// keys.json without replacing keys already in use, runs `herdr-app check` on every
// mod and switches to the layout.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const home = path.resolve(opt("--home") ?? process.env.HERDR_APP_HOME ?? path.join(os.homedir(), ".config", "herdr-app"));
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backup = path.join(home, `powertools-backup-${stamp}`);
const notes = [];
const warn = (m) => { console.log(`  ! ${m}`); notes.push(m); };
const step = (m) => console.log(`\n== ${m}`);

if (process.platform !== "win32") { console.error("This installer is for Windows. Use the herdr-pkg install in the README elsewhere."); process.exit(1); }
if (+process.versions.node.split(".")[0] < 18) { console.error(`Node 18+ is needed (this is ${process.version}).`); process.exit(1); }
if (!fs.existsSync(home)) { console.error(`No Herdr app home at ${home}. Start Herdr once first.`); process.exit(1); }

const run = (cmd, argv, o = {}) => spawnSync(cmd, argv, { encoding: "utf8", windowsHide: true, ...o });
const ps = (script) => run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script]);
// Look tools up in the PATH saved in the registry too, not only this shell's (it may predate an install).
const freshPath = () => (ps('[Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [Environment]::GetEnvironmentVariable("Path","User")').stdout ?? "").trim();
const where = (cmd) => {
  const r = run("where.exe", [cmd], { env: { ...process.env, PATH: `${freshPath()};${process.env.PATH}` } });
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
};
// herdr-app commands go to the home being installed into.
const herdr = (argv) => run(where("herdr-app") ?? "herdr-app", argv, { env: { ...process.env, HERDR_APP_HOME: home } });
const userPath = () => (ps('[Environment]::GetEnvironmentVariable("Path","User")').stdout ?? "").trim();
const readJson = (p, fallback) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return fallback; } };
const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2) + "\n");
const keep = (p) => { const to = path.join(backup, path.relative(home, p)); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(p, to); };

// 1. Tools ----------------------------------------------------------------------------
step("Tools");
const winget = (id) => {
  if (!where("winget")) { warn(`winget not found: install ${id} by hand`); return; }
  console.log(`  installing ${id} with winget...`);
  run("winget", ["install", "--id", id, "-e", "--accept-source-agreements", "--accept-package-agreements", "--disable-interactivity"], { stdio: "inherit" });
};
const gitRoot = () => {
  for (const c of [process.env.ProgramFiles && path.join(process.env.ProgramFiles, "Git"), path.join(os.homedir(), "AppData", "Local", "Programs", "Git")])
    if (c && fs.existsSync(path.join(c, "bin", "sh.exe"))) return c;
  const git = where("git");
  if (git) { const r = path.resolve(path.dirname(git), ".."); if (fs.existsSync(path.join(r, "bin", "sh.exe"))) return r; }
  return null;
};
let git = gitRoot();
if (!git && flag("--deps")) { winget("Git.Git"); git = gitRoot(); }
if (!git) { console.error("  Git for Windows (its bin\\sh.exe) is needed: winget install Git.Git, or rerun with --deps."); process.exit(1); }
console.log(`  Git for Windows: ${git}`);

// Herdr's mods run `sh -c`; Herdr started from Windows only has Git\cmd on PATH, so
// `herdr.exec: cannot run sh: program not found`. Git\bin\sh.exe finds its own
// coreutils and doesn't shadow Windows' find/sort the way Git\usr\bin would.
const gitBin = path.join(git, "bin");
let pathChanged = false;
const up = userPath();
if (!up.split(";").some((p) => p.replace(/\\+$/, "").toLowerCase() === gitBin.toLowerCase())) {
  const next = up ? `${up.replace(/;+$/, "")};${gitBin}` : gitBin;
  const r = ps(`[Environment]::SetEnvironmentVariable("Path", '${next.replace(/'/g, "''")}', "User")`);
  if (r.status !== 0) { console.error(`  could not add ${gitBin} to the user PATH: ${r.stderr}`); process.exit(1); }
  pathChanged = true;
  console.log(`  added ${gitBin} to the user PATH`);
} else console.log(`  ${gitBin} already on the user PATH`);

const tool = (cmd, id, why) => {
  if (where(cmd)) return console.log(`  ${cmd}: ok`);
  if (flag("--deps")) { winget(id); pathChanged = true; return; } // a new install is on PATH after a restart
  warn(`${cmd} not found (${why}): winget install ${id}, or rerun with --deps`);
};
tool("rg", "BurntSushi.ripgrep.MSVC", "Project Search and Go to File need it");
tool("gh", "GitHub.cli", "optional: the Git panel's pull requests and checks");
if (!where("herdr-app")) warn("herdr-app not on PATH: mods can't be checked and the layout can't be switched from here");

// 2. Mods ----------------------------------------------------------------------------
step("Mods");
const installed = [], skipped = [];
const packages = fs.readdirSync(path.join(repo, "packages"), { withFileTypes: true }).filter((d) => d.isDirectory());
for (const p of packages) {
  const pkg = path.join(repo, "packages", p.name);
  if (!fs.existsSync(path.join(pkg, "RECIPE.md"))) {
    console.log(`  skipped ${p.name} (no RECIPE.md: the owner's own)`);
    if (fs.existsSync(path.join(pkg, "mods"))) skipped.push(...fs.readdirSync(path.join(pkg, "mods")));
    continue;
  }
  const mods = path.join(pkg, "mods");
  if (!fs.existsSync(mods)) continue;
  for (const m of fs.readdirSync(mods, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const to = path.join(home, "mods", m.name);
    if (fs.existsSync(to)) {
      if (!flag("--update")) { warn(`mods/${m.name} exists: kept it (rerun with --update to replace it)`); installed.push(m.name); continue; }
      keep(to);
    }
    fs.cpSync(path.join(mods, m.name), to, { recursive: true });
    installed.push(m.name);
    console.log(`  installed ${m.name}`);
  }
}

// 3. Layout --------------------------------------------------------------------------
step("Layout");
const layoutTo = path.join(home, "layouts", "herdr-powertools.json");
// Leave out only skipped packages' mods; Herdr's own (workspace-chrome) ship with the app.
const have = (mod) => !skipped.includes(mod) || fs.existsSync(path.join(home, "mods", mod));
if (fs.existsSync(layoutTo) && !flag("--update")) warn("layouts/herdr-powertools.json exists: kept it (rerun with --update to replace it)");
else {
  const layout = readJson(path.join(repo, "layouts", "herdr-powertools.json"));
  const prune = (n) => {
    if (!Array.isArray(n.children)) return;
    n.children = n.children.filter((c) => {
      const mod = c.content?.mod;
      if (mod && !have(mod)) { console.log(`  left out block ${c.id} (mod ${mod} not installed)`); return false; }
      return true;
    });
    n.children.forEach(prune);
  };
  prune(layout);
  if (fs.existsSync(layoutTo)) keep(layoutTo);
  fs.mkdirSync(path.dirname(layoutTo), { recursive: true });
  writeJson(layoutTo, layout);
  console.log("  installed layouts/herdr-powertools.json");
}

// 4. Keys ----------------------------------------------------------------------------
// The repo's keys.json is macOS (cmd = the Windows key here, mostly taken by Windows).
step("Keys");
const keysPath = path.join(home, "keys.json");
const keys = readJson(keysPath, {});
const winKeys = readJson(path.join(repo, "windows", "keys.json"));
let added = 0;
for (const [section, map] of Object.entries(winKeys)) {
  keys[section] ??= {};
  for (const [key, action] of Object.entries(map)) {
    const now = keys[section][key];
    if (now === undefined) { keys[section][key] = action; added++; }
    else if (JSON.stringify(now) !== JSON.stringify(action)) warn(`kept your ${section} ${key} = ${JSON.stringify(now)} (Power Tools wanted ${action})`);
  }
}
if (added) {
  if (fs.existsSync(keysPath)) fs.copyFileSync(keysPath, `${keysPath}.bak-powertools-${stamp}`);
  writeJson(keysPath, keys);
}
console.log(`  added ${added} key(s)`);

// 5. Claude statusline (optional) ----------------------------------------------------
if (flag("--statusline")) {
  step("Claude Code statusline");
  const dir = path.join(os.homedir(), ".claude", "statusline");
  fs.mkdirSync(dir, { recursive: true });
  const script = path.join(dir, "herdr-statusline.mjs");
  fs.copyFileSync(path.join(repo, "windows", "herdr-statusline.mjs"), script);
  const settingsPath = path.join(os.homedir(), ".claude", "settings.json");
  const settings = readJson(settingsPath, {});
  if (fs.existsSync(settingsPath)) fs.copyFileSync(settingsPath, `${settingsPath}.bak-statusline-${stamp}`);
  if (settings.statusLine) console.log(`  replacing statusLine: ${JSON.stringify(settings.statusLine.command ?? settings.statusLine)}`);
  settings.statusLine = { type: "command", command: `node "${script.replace(/\\/g, "/")}"` };
  writeJson(settingsPath, settings);
  console.log("  Claude's limits appear after a Claude Code session's next reply");
}

// 6. Check and switch ----------------------------------------------------------------
if (where("herdr-app")) {
  step("herdr-app check");
  let failed = 0;
  for (const m of installed) {
    const r = herdr(["check", path.join(home, "mods", m)]);
    if (r.status === 0) console.log(`  ok ${m}`);
    else { failed++; warn(`check failed for ${m}: ${(r.stderr || r.stdout).trim().split("\n")[0]}`); }
  }
  if (!flag("--no-switch") && !failed) {
    const r = herdr(["do", "layout.switch", JSON.stringify({ name: "herdr-powertools" })]);
    console.log(r.status === 0 ? "\n  switched to herdr-powertools (ctrl-shift-l switches back)" : `\n  ! could not switch: ${(r.stdout + r.stderr).trim()}`);
  }
  // The tab bar's Files and Git buttons follow the welcome screen's panel choice.
  const panels = readJson(path.join(home, "shared.json"), {})["workspace.panels"];
  if (Array.isArray(panels) && !(panels.includes("files") && panels.includes("changes"))) {
    warn(`the welcome screen's panels are ${JSON.stringify(panels)}: turn on Files and Changes there (opening it now) to get the Files and Git buttons`);
    herdr(["do", "app.welcome"]);
  }
}

// Done -------------------------------------------------------------------------------
step("Done");
if (pathChanged) console.log("  Quit Herdr completely and start it again so it sees the new PATH (terminals and agents keep running).");
if (fs.existsSync(backup)) console.log(`  Replaced files were moved to ${backup}`);
if (notes.length) { console.log("  Notes:"); for (const n of notes) console.log(`   - ${n}`); }
