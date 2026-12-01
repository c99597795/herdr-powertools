# Resume Claude Code in WSL after a restart

`wsl --shutdown` or a Windows restart stops the WSL virtual machine and every program in it. Herdr keeps each terminal as a fresh shell in its last folder, at the same address, but never runs its old command again, so the Claude Code agents are gone. No setting keeps a process alive when the VM stops.

This brings each one back instead. When WSL starts, every Herdr terminal that lost its Claude Code session runs `claude --resume <that session>` in its folder, with the conversation, its folder and its tab as they were.

## Install

From a clone of this repository on Windows, with the `wsl` machine connected (see [Connect Herdr to Ubuntu on WSL over SSH](windows-wsl-ssh.md)):

```powershell
node windows/wsl-resume/install.mjs            # --machine <name> for another machine name
```

It needs systemd in WSL. For the unit to start without a login, it also needs user lingering. The SSH guide sets up both. Rerunning it is safe. `--uninstall` removes the scripts, the unit and the hooks, and keeps the records.

Sessions started after the install are covered. Sessions that are already gone were never recorded. Run `claude --resume` in their tabs and pick them from the list.

## How it works

| Piece | Where (in WSL) | What it does |
|---|---|---|
| `herdr-agent-record` | `~/.local/bin`, run by Claude Code's `SessionStart` and `SessionEnd` hooks | Writes `~/.local/state/herdr-agents/<terminal>`: the session id, then its folder. The terminal comes from `HC_TERMINAL_ID`, which every Herdr terminal has. When a session ends on purpose (`/exit`, Ctrl+D, logout: reason `prompt_input_exit` or `logout`), it deletes the record |
| `herdr-resume-agents.service` | `~/.config/systemd/user`, enabled | Runs `herdr-resume-agents` when WSL starts |
| `herdr-resume-agents` | `~/.local/bin` | Waits up to 10 minutes for herdr-core's terminals. For each record whose terminal is now a bare shell (bash, zsh, sh, fish or dash), it types `herdr-resume-here` and Enter into it. Each record is tried once (`<terminal>.tried`). `--dry-run` shows what it would do |
| `herdr-resume-here` | `~/.local/bin` | Reads its terminal's record, changes to the folder and runs `claude --resume <id>`. You can also run it by hand |

The resumed session records itself again, so it comes back after the next restart too. A session you closed isn't reopened. A terminal that runs something else is left alone.

## Watch out

- **Don't type into a shell with `hc send`.** `hc send` wraps the text in `<hc from="…">…</hc>` for any terminal that has run an agent. A shell then reports a syntax error. The resume types with `hc keys` instead.
- **Plain keys only.** A program killed with the VM can leave the terminal in an extended keyboard mode, which turns modified keys such as `ctrl+u` into escape sequences in the shell. That's why the resume types only letters, `-` and Enter, and the helper reads the record itself.
- **Empty sessions don't resume.** Claude Code doesn't save a session nobody wrote in. `claude --resume` then says "No conversation found".
- **Claude Code only.** Codex and other agents aren't recorded.
- **Git Bash mangles Linux paths.** When you run `hc file write --on wsl /home/...` from Git Bash, set `MSYS_NO_PATHCONV=1` first, or the path becomes a Windows path. The Node installer isn't affected.

## Checked

- A real `/exit` (`SessionEnd`, reason `prompt_input_exit`) deletes the record. Killing the Claude process with `SIGKILL`, as a VM stop does, keeps it.
- In a fresh shell terminal, `herdr-resume-agents` typed `herdr-resume-here`, and Claude Code came back in the recorded folder with the earlier conversation.
- The unit is enabled and a manual start succeeds. The installer is idempotent.
- Not yet checked: a full `wsl --shutdown` and reconnect. To check it, start Claude Code in a WSL tab, send it one message, run `wsl --shutdown` in PowerShell, and let Herdr reconnect to `wsl`. Within about ten minutes, the tab should show the same conversation.

---

[Back to the README](../README.md)
