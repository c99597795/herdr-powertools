# Herdr Power Tools

Keep an agent's terminal, the file it is changing, and the Git diff side by side in [Herdr](https://herdr.dev). Install the whole workspace or pick the tools you need.

![Herdr Power Tools showing a weekly usage forecast, project folders and a Git graph](docs/images/power-tools.webp)

**Agent support.** Agent Usage reads Claude Code and Codex, and the optional Git commit-message writer can use either one. The file editor, search, Git tools and the Spaces sidebar work with ordinary terminals. You can mark agents unread when Herdr recognizes their status.

[See the whole window](docs/images/overview.webp) · [Install and update](#install) · [Install on Windows](#install-on-windows) · [Upgrading an earlier install](#upgrading-an-earlier-install)

*Every picture is the real app in a demo workspace with fictional projects, sessions and figures.*

## What's here

Each feature has a page with everything it does: every key, limit and edge case.

| Feature | In short | Mod IDs |
|---|---|---|
| [Agent Usage](docs/usage.md) | Whether the agents' limits last the week, and where the usage went | `agent-usage` |
| [Spaces Sidebar](docs/spaces-sidebar.md) | Group spaces, see agent activity and open local DDEV services | `spaces-sidebar` |
| [Mark Agents Unread](docs/unread-agents.md) | Flag idle agents to come back to later | `mark-agents-unread` |
| [Git Panel](docs/git-panel.md) | Commit history, refs, branch review and everyday Git actions | `git-panel` |
| [Git Diff](docs/git-diff.md) | A diff pane, side by side, with the changed words marked | `git-diff` |
| [File Editor](docs/file-editor.md) | Edit and preview files in a pane, also from a path Cmd-clicked in a terminal | `file-editor`, `editor-links` |
| [Project Search](docs/project-search.md) | Search and replace in every file of the project | `project-search` |
| [Back and Forward](docs/back-forward.md) | Return to the tab and pane you left | `back-and-forward` |
| [Power Tools Settings](docs/powertools-settings.md) | Configure external apps and Quick Actions from the command palette | `powertools-settings` |
| [Quick Actions](docs/quick-actions.md) | Run saved commands for the current project | `quick-actions` |
| [Spotify Mini](docs/spotify-mini.md) | Control the Mac's Spotify player, open a song to save it and open pinned playlists | `spotify-mini` |
| [Go to File](docs/go-to-file.md) | Any file of the project, by some of its name | `go-to-file` |
| [File Explorer](docs/file-actions.md) | The Files panel with icons, change marks, drag and drop and search shortcuts | `file-explorer` |
| [Hide Names](docs/hide-names.md) | Made-up names around the content, for a screenshot or a screen share | `hide-names`, `tabs-names`, `pane-names`, `toast-names` |

The `herdr-powertools` layout puts Editor, Files, Search and Git together on the tab bar and shows all of the above, with the panes you're not in faded and the dividers lit on hover. The repository also includes my key bindings and settings, notes for coding agents, and the [scripts that take these pictures](docs/screenshots/README.md).

## The tour

### Agent Usage

**Will the weekly limit last?** Claude and Codex each get a forecast. Their rulers show which projects are spending each limit.

![The Usage dialog: a forecast and ruler for each agent split by project, and the two weekly charts, with the sidebar widget over it](docs/images/usage.webp)

- **The week as a chart:** what was used against an even pace, and where this pace ends.
- **Burning now:** the projects that used an agent in the last hour, and how fast.
- **Where it went:** tokens and cost by project, model, session and machine, and the year as a calendar.

<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>U</kbd> opens it, and a widget above Spaces keeps the limits in view. [Everything about usage](docs/usage.md)

### Spaces Sidebar

See each space’s branch, agents and containers. Drag a space into a folder and the next space opened on that project joins it.

![The Spaces sidebar with its folders open, and the same folders folded to their counts](docs/images/spaces-sidebar.webp)

- **Agents on the avatar:** a number counts a space's agents, in the color of the most urgent one.
- **Containers on the row:** a button starts and stops the project's DDEV or Docker Compose containers. Right-click a running local DDEV project to open its site, Mailpit or Adminer when available.
- **The order is real:** `space.next` and `space.prev` follow what is drawn.

[Everything about the Spaces sidebar](docs/spaces-sidebar.md)

### Mark Agents Unread

**Mark an agent as unread.** Click the ring on an idle agent's row and it goes back under Done, until you come back to it or it starts working again.

![The Agents list before and after an idle agent is marked unread: it moves from Idle to Done](docs/images/unread-agents.webp)

<kbd>Cmd</kbd>+<kbd>Alt</kbd>+<kbd>1</kbd> to <kbd>9</kbd> jump to the first nine agents, in the order drawn. [Everything about unread agents](docs/unread-agents.md)

### Git Panel

**The repository you are in, as a graph.** Every branch as lines of commits with what is not committed on top, and a second view of branches, remotes, tags and stashes.

![The Git panel: the graph of commits and branches, and the Refs view](docs/images/git-panel.webp)

- **Everyday git, by click:** stage, commit, fetch, pull, push, switch, branch, tag and stash.
- **A message written for you:** ask Claude or Codex for the commit message, then edit it.
- **GitHub at a glance:** with [`gh`](https://cli.github.com), a branch shows its pull request and a commit its checks. Open a failed check to read and copy the job log.
- **Go to Open Checkout** takes you from a checked-out branch to its open space.
- **Nothing drastic:** it never rebases, merges, resets or forces. Those stay in a terminal.

[Everything about the Git panel](docs/git-panel.md)

### Git Diff

**Read a change, file by file.** Click a file in the Git panel and its diff opens in a pane: side by side when it fits, with the changed words marked and the unchanged lines folded away.

![The diff pane: a change side by side, with the changed words marked and one file ticked as viewed](docs/images/git-diff.webp)

<kbd>J</kbd> and <kbd>K</kbd> walk the files, <kbd>V</kbd> marks one as viewed and moves on, and <kbd>S</kbd> switches between Split and Unified. Expand a gap for more context or stage an individual hunk. Choose **Review branch…** to compare against a base, save feedback on changed lines and return to the changes since your last review. [Everything about the diff pane](docs/git-diff.md)

### File Editor

**An editor beside the terminals.** Single-click files in the Files panel to browse them in one italicized tab. Double-click a file or start editing it to keep its tab open. <kbd>Cmd</kbd>+<kbd>S</kbd> saves, nothing is saved by itself, and unsaved text survives a restart.

![A Markdown file in the editor, and its rendered preview](docs/images/file-editor.webp)

- **From a terminal:** Cmd-click `src/app.ts:42:7` and it opens at that line and column.
- **Previews:** Markdown, images, PDF, CSV, SVG and HTML, with file details in the footer.
- **Since the last commit:** a strip beside the text marks the lines added, changed and deleted.
- **The usual tools:** find and replace, several cursors, line and comment commands.

[Everything about the file editor](docs/file-editor.md)

### Project Search

**Search and replace across the project.** <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd> switches between Search and Files. Search runs as you type in a repository. Open the replace row and every match shows what it becomes. [Powered by ripgrep](https://github.com/BurntSushi/ripgrep)

![The search panel beside the editor: matches grouped by file, each showing its replacement](docs/images/project-search.webp)

- **Narrow it:** match case, whole words, regular expressions, files to include and exclude.
- **Replace** one match, a file or all of them, and undo the last replace.
- **Walk the results** from anywhere with <kbd>F4</kbd> and <kbd>Shift</kbd>+<kbd>F4</kbd>.

[Everything about project search](docs/project-search.md)

### Go to File

**Any file, a few letters away.** <kbd>Cmd</kbd>+<kbd>O</kbd>, then some of the name: words in any order, `gp main` finds `git-panel/main.js`, and `:12` goes to a line. With nothing typed, the files opened lately come first.

![The Go to File popup with two words typed and the files that match](docs/images/go-to-file.webp)

[Everything about go to file](docs/go-to-file.md)

### File Explorer

**The Files panel, as a file manager.** Right-click for new, rename, duplicate, copy, paste and Trash, drag to move, and <kbd>Cmd</kbd>+<kbd>Z</kbd> takes back the last move, rename or Trash.

![The Files panel with its right-click menu, beside the editor](docs/images/file-actions.webp)

- **At a glance:** each type's icon, a dot on folders with changes inside, and the file in the editor highlighted.
- **To a terminal:** drag a file onto a terminal to paste its path, a quick way to hand it to an agent.
- **In and out.** Drop files in from Finder, open one in a [configured external app](docs/external-apps.md), or show it in your desktop’s file manager.
- **Search:** the header opens Project Search, and the folder menu can narrow it to that folder.

[Everything about File Explorer](docs/file-actions.md)

### Hide Names

**A screenshot without your project names.** <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd> gives every space, folder, tab, branch and machine around the content a plausible made-up name, the same one every time. What the panes show stays real: that is the content you chose to show.

![The same window twice: with its real names, and with made-up names](docs/images/hide-names.webp)

[Everything about hide names](docs/hide-names.md)

### Workspace controls

Use the status bar arrows or press a mouse side button over a terminal to return to the tab and pane you left. Right-click either arrow to jump to a recent workspace. **Quick Actions** opens with <kbd>Alt</kbd>+<kbd>Q</kbd> or the adjacent status button. Save a project command once and run it in a new terminal tab on that project’s machine.

![Saved DDEV commands, the recent workspaces menu and the status bar arrows](docs/images/workspace-tools.webp)

[Back and Forward](docs/back-forward.md) · [Quick Actions](docs/quick-actions.md)

### Spotify Mini

The status equalizer moves while Spotify plays. Pause keeps the song, artist and controls in place. Long names scroll. **Ctrl+Cmd+P** plays or pauses from a terminal, and **Ctrl+Cmd+M** opens the player with artwork, volume and pinned playlists. Works with the Spotify desktop app on macOS and a Free account. [Spotify Mini controls and setup](docs/spotify-mini.md)

![Spotify Mini with pinned playlists and the status-bar controls](docs/images/spotify-mini.webp)

## The same everywhere

Three things hold for every feature, so the pages don't repeat them:

- **Other machines.** A space on another machine works the same way: files, search, git and the editor run there through Herdr, with nothing installed. What needs this Mac (opening in an app, Finder, the clipboard, the Trash) is offered only for files here.
- **Nothing is overwritten or lost quietly.** A file operation onto a name that exists is refused, a save over a change made elsewhere asks first, discarded git changes become a stash, and the Git panel checks that what it showed is still true before it changes anything.
- **Quiet in the background.** The panels read while they are on screen and Herdr is the active app, and catch up when you come back.

## Keys

All in `keys.json`. A feature's page says what each key does; this is what to copy into a `keys.json` of your own.

| For | Copy |
|---|---|
| Undo in the Files panel | `"cmd-z": "file-explorer.undo"` in `global` |
| The editor | the sections `mod:file-editor` and `mod:file-editor > Input`, plus `cmd-shift-e` from `global` to toggle its pane with the Power Tools tab bar |
| Git Panel | `ctrl-cmd-g` from `global` to toggle Git with the Power Tools tab bar |
| Project Search | the sections `mod:project-search` and `mod:project-search > Input`, and `cmd-shift-f`, `f4`, `shift-f4` from `global` |
| Go to File | the section `mod:go-to-file > Input`, and `cmd-o` from `global` |
| Quick Actions | `alt-q` from `global` |
| Spotify Mini | The `spotify-mini` actions in `global` (Ctrl+Cmd with M, P, arrows or L) |
| Hide Names | `cmd-shift-h` from `global` |
| Usage | `cmd-shift-u` from `global` |
| Jumping to an agent | `cmd-alt-1` to `cmd-alt-9` from `global` |

Commands without a key (folders, the Git panel's, the diff's, more of the editor's) are in the command palette, Cmd+Shift+P, and listed on each page.

## Install

On Windows, see [Connect Herdr to Ubuntu on WSL over SSH](docs/windows-wsl-ssh.md) for a complete setup and verification guide for people and coding agents. To get Claude Code agents back after `wsl --shutdown` or a Windows restart, see [Resume Claude Code in WSL after a restart](docs/windows-wsl-resume.md).

### Install and update with herdr-pkg

Start Herdr once. From a clone of this repository, install the community [herdr-pkg manager](https://github.com/manastalukdar/herdr-pkg#install) if you do not already use it. The full install below uses `gh` and `jq`. Sign in with `gh auth login` because the file icons alone exceed GitHub's anonymous hourly download quota.

```sh
git clone https://github.com/manastalukdar/herdr-pkg.git ../herdr-pkg
python3 ../herdr-pkg/scripts/install.py --no-adopt
```

From this repository's checkout, install every mod package, then install and select the layout. A package folder without a `RECIPE.md` is the owner's own and is skipped.

```sh
(
  set -e
  repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
  pkg="${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/pkg/pkg.py"
  install_package() {
    python3 "$pkg" --json install "$1" --yes | jq -er '
      if .ok then
        (.items[] | "Installed \(.kind) \(.name)"),
        (.skipped_keys[] | "Shortcut already in use: \(.key) (\(.section))")
      else error(.reason)
      end'
  }
  for directory in packages/*/mods; do
    [ -f "${directory%/mods}/RECIPE.md" ] || continue
    install_package "$repo/${directory%/mods}"
  done
  install_package "$repo"
  herdr-app do layout.switch '{"name":"herdr-powertools"}'
)
```

For one feature, install its folder under [packages/](packages). If you installed Space Folders previously, follow the [Spaces Sidebar upgrade instructions](docs/spaces-sidebar.md#upgrading-from-space-folders).

```sh
repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
pkg="${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/pkg/pkg.py"
python3 "$pkg" install "$repo/packages/agent-usage" --yes
```

The feature recipes explain where to place the mods and which companion tools they open. Resolve any shortcut conflicts the manager reports.

Open **Packages** and choose **Update all** to update installed mods and layouts. Newly added tools and future shortcut changes are handled separately. To see daily update status, add a layout block with `{"mod":"pkg","props":{"bar":true}}`.

### Install on Windows

The collection was built on macOS. It runs on Windows with Herdr 0.1.18, but the herdr-pkg route above doesn't work there as written: it needs Python, and on a fresh Windows `python3` is often only the Microsoft Store stub, which runs nothing. Use the Node installer in [`windows/`](windows) instead.

**What Windows needs**

| Tool | Why | Install |
|---|---|---|
| [Git for Windows](https://gitforwindows.org) | Every panel runs `sh -c` through Herdr. `sh.exe` comes from Git's `bin` folder | `winget install Git.Git` |
| [Node.js](https://nodejs.org) 18+ | Runs the installer, Agent Usage and the Claude statusline | `winget install OpenJS.NodeJS.LTS` |
| [ripgrep](https://github.com/BurntSushi/ripgrep) | Project Search and Go to File | `winget install BurntSushi.ripgrep.MSVC` |
| [GitHub CLI](https://cli.github.com) (optional) | The Git panel's pull requests and CI checks | `winget install GitHub.cli` |

**One step.** Start Herdr once. Then, from a clone of this repository, run:

```powershell
git clone https://github.com/c99597795/herdr-powertools.git
cd herdr-powertools
node windows/install.mjs --deps --statusline
```

When it finishes, **quit Herdr completely and start it again** so it picks up the new PATH. Terminals and agents keep running while the window is closed.

The installer does the following:

1. Checks the tools above. With `--deps`, it installs any that are missing with winget.
2. Adds `C:\Program Files\Git\bin` to your user PATH.
3. Copies every package's mods into `~/.config/herdr-app/mods/`. It skips `box-dashboard`, the author's own mod with no recipe, and leaves out its status-bar block from the layout.
4. Installs `layouts/herdr-powertools.json`.
5. Merges [`windows/keys.json`](windows/keys.json) into your `keys.json`. Keys you already use are kept and listed, and the old file is backed up.
6. With `--statusline`, sets Claude Code's `statusLine` to [`windows/herdr-statusline.mjs`](windows/herdr-statusline.mjs) so Agent Usage can show Claude's weekly limit. Your `~/.claude/settings.json` is backed up first.
7. Runs `herdr-app check` on every mod and switches to the `herdr-powertools` layout.

It never overwrites anything. Rerun it with `--update` to replace mods and the layout from an earlier install; the old copies are moved to `~/.config/herdr-app/powertools-backup-<time>/`. `--no-switch` leaves the current layout shown.

**Problems you may hit on Windows, and the fixes**

| What you see | Why | Fix (the installer does it, except where noted) |
|---|---|---|
| Search, Git, Files: `` `herdr.exec`: cannot run sh: program not found `` | Herdr started from Windows only has `Git\cmd` on PATH, which has `git.exe` but no `sh.exe` | Add `C:\Program Files\Git\bin` to the user PATH and restart Herdr. Don't use `Git\usr\bin`: it shadows Windows' `find` and `sort`, while `bin\sh.exe` finds its own tools |
| Search says ripgrep is missing | `rg` isn't installed, or Herdr started before it was | `winget install BurntSushi.ripgrep.MSVC`, then restart Herdr |
| No **Files** or **Git** button on the tab bar, so no Git panel or diff | The tab bar shows the panels picked on Herdr's welcome screen (shared `workspace.panels`). If only Search was picked, Files and Git are hidden | Run `herdr-app do app.welcome`, turn on Files and Changes. The installer opens it when they're off |
| Shortcuts in the docs (Cmd+Shift+F, Cmd+O, ...) do nothing | `cmd` in `keys.json` is the Windows key on Windows, and Windows takes most of those | Use the Windows keys below |
| The usage widget shows Codex but no Claude limit | Claude's limit comes from `~/.claude/statusline/.usage-cache.json`, written by a statusline | `--statusline`, or set `statusLine` to `node "C:/Users/<you>/.claude/statusline/herdr-statusline.mjs"` by hand. Only one statusline can run: this replaces another tool's (such as Orca's) |
| `code .` in a WSL terminal says `code: not found` | Over SSH, WSL's Windows `PATH` and `WSL_DISTRO_NAME` are missing | Not done by the installer: see [Open VS Code from a WSL terminal](docs/windows-wsl-ssh.md#open-vs-code-from-a-wsl-terminal) |
| Agent Usage doesn't count the `wsl` machine | Herdr runs `node` there in a non-interactive shell, which doesn't load nvm, and Claude Code in WSL has no statusline | Not done by the installer: see [Count WSL in Agent Usage](docs/windows-wsl-ssh.md#count-wsl-in-agent-usage) |
| `python3` does nothing / herdr-pkg fails | `python3.exe` in `WindowsApps` is the Microsoft Store stub | Use `node windows/install.mjs`, or install real Python |
| The layout's status bar points at a `box-dashboard` mod that isn't installed | herdr-pkg skips that package, but the layout still references it | The installer leaves that block out |
| Spotify Mini does nothing | It controls the macOS Spotify app through AppleScript | Not on Windows. Its keys aren't added |

**Windows keys** (from [`windows/keys.json`](windows/keys.json); the panel keys only apply in the `herdr-powertools` layout):

| Action | macOS | Windows |
|---|---|---|
| Toggle editor / Git panel | Cmd+Shift+E / Ctrl+Cmd+G | Alt+E / Alt+G |
| Go to File | Cmd+O | Alt+O |
| Project Search | Cmd+Shift+F | Ctrl+Shift+S (Ctrl+Shift+F stays terminal search) |
| Next / previous match | F4 / Shift+F4 | F4 / Shift+F4 |
| Usage dialog | Cmd+Shift+U | Ctrl+Shift+U |
| Hide names | Cmd+Shift+H | Ctrl+Shift+H |
| Quick Actions | Alt+Q | Alt+Q |
| Undo in Files | Cmd+Z | Ctrl+Z (while the Files panel has focus) |
| Editor: save, find, replace, next/previous match | Cmd+S, Cmd+F, Cmd+Alt+F, Cmd+G / Cmd+Shift+G | Ctrl+S, Ctrl+F, Ctrl+H, F3 / Shift+F3 |

Finder, Trash and Spotify Mini are Mac features. File Explorer, Quick Actions and the external-app launcher have their own Windows code paths.

### Dependencies and layout placement

- The collection was built against Herdr 0.1.18.
- `file-explorer`, `project-search`, `go-to-file`, `editor-links` and `git-panel` open files in `file-editor`. `git-panel` needs `git-diff`, which is what a click on a file opens.
- `project-search` and `go-to-file` need [ripgrep](https://github.com/BurntSushi/ripgrep) (`brew install ripgrep`), also on another machine whose project is searched. `agent-usage` needs `node`. The Git panel's GitHub marks need [`gh`](https://cli.github.com), and its message writer `claude` or `codex`.
- `editor-links` is turned on by the layout's `"link_handlers": ["editor-links"]` (Herdr adds it to a layout of your own the first time it sees the mod).
- `go-to-file` and the `agent-usage` dialog are in no layout: their keys open them.
- The four hide names mods, `spaces-sidebar`, `mark-agents-unread` and `agent-usage` share the mode: with only some of them, only those hide their names. `hide-names` holds the command that switches it.

To place an individual mod in your layout, set the `spaces` block to `{ "mod": "spaces-sidebar" }`, the `agents` block to `{ "mod": "mark-agents-unread" }`, the `files` block to `{ "mod": "file-explorer" }`, or the `changes` block to `{ "mod": "git-panel" }`. The usage widget takes a 62 px block with `{ "mod": "agent-usage", "props": { "role": "side" } }`. As shown in `herdr-powertools.json`, `project-search` needs the panel and an always-visible block with props `{ "keys": true, "show": { ... } }`. That block can be 0 px tall and handles Cmd+Shift+F. Clone a shipped layout before editing it.

```sh
herdr-app do layout.clone '{"name":"main","as":"my-layout"}'
```

The layout and the cloned mods are copies of Herdr's `main`, `spaces`, `agents`, `files`, `tabs`, `pane`, `workspace-status` and `toast`, so they don't pick up changes Herdr makes to those later.

## How the repository works

The mod sources live under `packages/<feature>/mods/`. For development, run `python3 docs/sync-mods.py` from the checkout to populate the ignored `mods/` directory. Add `--watch` to keep those copies synced while you edit the packages so Herdr can hot-reload them. The script needs `rsync` and uses the checkout as the app home by default. To test in a separate app home, pass the same path as `--home` to the script and `HERDR_APP_HOME` to Herdr.

To keep those copies in step with git, turn on the repository's hooks once in each clone: `git config core.hooksPath .githooks`. After a pull, a checkout or a rebase they sync `mods/`. Before a push they check that `mods/` is what `packages/` holds (`python3 docs/sync-mods.py --check`), that shared helper copies match (`python3 docs/check-shared.py`), that the tests of every package the push changes pass, and that the gallery files are up to date; `git push --no-verify` skips the checks.

The gallery check needs Pillow. Set it up once from the repository root so Herdr and your terminal use the same Python for the gallery check.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install Pillow
```

The hook uses `python3` from its PATH when there is no `.venv/bin/python`.

The checkout can itself be the Herdr app home. The runtime mods, Herdr's shipped layouts and private app state are ignored.

## License

Herdr Power Tools and the parts derived from Herdr are Apache-2.0. The bundled Material Icon Theme icons, Back and Forward, Quick Actions and the macOS notification listener adapted for Spotify Mini are MIT. [LICENSE](LICENSE) · [NOTICE](NOTICE)
