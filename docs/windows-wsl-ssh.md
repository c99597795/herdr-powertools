# Connect Windows Herdr to Ubuntu on WSL over SSH

This is a setup guide for a person or an agent working on the Windows computer. It connects the Windows Herdr app to an Ubuntu WSL 2 distribution as an SSH machine. The SSH client starts the distribution on demand; its traffic stays on the WSL loopback interface. Herdr's terminals and core run as the normal Linux user.

The procedure was developed on Windows, Ubuntu 24.04 with systemd, Herdr app 0.1.18 and herdr-core 0.1.22. SSH login, the on-demand proxy, `hc exec` and a Herdr space were exercised on that machine. A cold Windows reboot and a fresh installation on another computer have not been tested. Ubuntu's package and systemd details can differ on other distributions.

## Before changing anything

1. In Windows PowerShell, run `wsl.exe --list --verbose`. Choose the intended **WSL 2** distribution. If there is more than one plausible choice, ask the person; do not use a container distribution. Keep its exact name as `DISTRO` below.
2. Run `wsl.exe -d DISTRO -- id -un`, `wsl.exe -d DISTRO -- id -u`, and `wsl.exe -d DISTRO -- printenv HOME`. Record the normal Linux user's name and home. It must not be `root`. Replace every `DISTRO`, `LINUX_USER`, `LINUX_HOME`, `PORT` and other marked placeholder below with the values discovered on **this** computer; none of these are literal account names.
3. Check `wsl.exe -d DISTRO -- ps -p 1 -o comm=`. This guide requires `systemd`. If it is not running, first investigate the distribution and its `/etc/wsl.conf`. Enabling systemd requires restarting WSL; do not stop a distribution with someone else's work running. Get approval for a disruptive restart.
4. Find Windows `ssh.exe`, `ssh-keygen.exe`, `hc.exe` and `herdr-app.exe`. The last two are commonly under `%LOCALAPPDATA%\Programs\herdr-core` and `%LOCALAPPDATA%\Programs\herdr-app`; use the paths actually installed. Start Herdr once and use the same Windows account for these commands. Check `hc machine add --help`: it must support `--install`.
5. Inspect the existing Windows SSH config, keys and known hosts; inspect `hc machine ls --json`; in WSL inspect `ss -lnt`, `dpkg-query -s openssh-server`, the existing SSH configuration and `systemctl status ssh.socket ssh.service`. **Do not replace existing files, keys, host records, machines or a working SSH service.** Use a different alias, key, service name and port if any name is taken. An installed SSH server may be serving other clients even if it is not listening on port 22.

The examples use `herdr-wsl` as the Windows SSH alias, `wsl` as the lower-case Herdr machine name, and port `22222`. Choose a port free **inside WSL**. The proxy below connects to WSL loopback directly, so a Windows listener on the same port does not need to be changed. Herdr machine names must be lower-case and must satisfy the installed `hc machine add --help`.

## 1. Prepare OpenSSH without disturbing an existing server

Use `wsl.exe -d DISTRO -u root -- ...` for root commands if the Windows account is allowed to start that distribution as root. Otherwise use the distribution's normal administrator workflow. Never ask the person to send an administrator password to an agent.

If `openssh-server` is already installed, leave its existing service and configuration alone. Install `netcat-openbsd` separately if `/usr/bin/nc` is missing. This guide uses a **separate** service and configuration. Check that `/etc/ssh/sshd_config_herdr_wsl`, `/etc/ssh/herdr_wsl_host_ed25519_key`, and `/etc/systemd/system/herdr-wsl-sshd.service` are unused before creating them. On a repeat run, inspect and reuse matching files; never regenerate a host key over an existing one.

If the server is absent and there is no retained server configuration or existing `ssh.service`/`ssh.socket`, install Ubuntu's `openssh-server` and `netcat-openbsd`. Before installing, create the following temporary drop-in as root at `/etc/ssh/sshd_config.d/00-herdr-wsl-install-guard.conf` (choose an unused name). Ubuntu may automatically start its default SSH service during package installation; the guard makes that first listener local and disables password login:

```text
Port PORT
ListenAddress 127.0.0.1
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
```

Substitute the chosen port, then install from the configured Ubuntu package repositories. As root, `apt-get update` followed by `DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends openssh-server netcat-openbsd` is the usual Ubuntu command. Check the install result. On Ubuntu 24.04 the default socket reads the SSH configuration through a systemd generator. Because this is a new server installation and the dedicated service below will be used instead, disable and stop only the newly installed default `ssh.socket` and `ssh.service` with `systemctl disable --now ssh.socket ssh.service`, remove only the guard file created for this installation, and run `systemctl daemon-reload`. If the package or service existed beforehand, **do not** disable it or apply this temporary guard. If an install fails, keep the guard in place until the listener is checked. Do not change the firewall or expose a port on the LAN.

Use the package manager's verified repositories. If an Ubuntu mirror fails, inspect the error and use a trusted configured mirror; a manually downloaded package must match the SHA-256 in the trusted APT metadata. Do not run an unverified downloaded installer or change the person's permanent repository configuration just to get past one failure.

## 2. Create a dedicated key and authorize it

Create a new Windows Ed25519 key in the Windows user's `.ssh` directory, for example `herdr_wsl_ed25519`. Never overwrite an existing key. For unattended Herdr connections it may have an empty passphrase; that allows anyone able to read the private key to log in as the Linux user. Check that its Windows ACL grants access only to the intended user and the required system/administrator principals. If the person's policy requires a passphrase, use an SSH agent and verify Herdr can use the loaded key instead.

In WSL, create the normal user's `~/.ssh` if needed and set its mode to `700`. Add the Windows key's **public** `.pub` line to a dedicated `~/.ssh/authorized_keys_herdr_wsl`, preserving any existing lines and avoiding duplicates; set that file's mode to `600` and ensure it is owned by the Linux user. Never copy the Windows private key into WSL or publish either key. Check that the Linux home and `.ssh` directories are not group- or world-writable; OpenSSH's `StrictModes` rejects unsafe permissions.

PowerShell and native Windows programs do not always pass an empty argument the same way. One way to create an unencrypted key reliably, after checking that neither destination exists, is:

```powershell
$key = Join-Path $env:USERPROFILE '.ssh\herdr_wsl_ed25519'
if ((Test-Path -LiteralPath $key) -or (Test-Path -LiteralPath "$key.pub")) { throw 'Key path already exists' }
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $key) | Out-Null
$start = New-Object System.Diagnostics.ProcessStartInfo
$start.FileName = Join-Path $env:WINDIR 'System32\OpenSSH\ssh-keygen.exe'
$start.Arguments = "-q -t ed25519 -f `"$key`" -N `"`" -C herdr-wsl"
$start.UseShellExecute = $false
$process = [System.Diagnostics.Process]::Start($start)
$process.WaitForExit()
if ($process.ExitCode -ne 0) { throw 'ssh-keygen failed' }
```

The `.pub` file, not the private key, is the line to authorize. Verify the key path and ACL before continuing.

## 3. Start a separate loopback-only SSH service

As root in WSL, generate a new Ed25519 **host** key with `ssh-keygen -q -t ed25519 -N '' -f /etc/ssh/herdr_wsl_host_ed25519_key` only if neither that file nor its `.pub` exists. Then create `/etc/ssh/sshd_config_herdr_wsl` with the following contents, replacing `PORT` and `LINUX_USER`. This is a separate `sshd` configuration: it does not include or replace the other server's settings.

```text
Port PORT
ListenAddress 127.0.0.1
HostKey /etc/ssh/herdr_wsl_host_ed25519_key
PidFile /run/herdr-wsl-sshd.pid
AuthorizedKeysFile .ssh/authorized_keys_herdr_wsl
PubkeyAuthentication yes
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
UsePAM yes
AllowUsers LINUX_USER
Subsystem sftp internal-sftp
```

Create `/etc/systemd/system/herdr-wsl-sshd.service` as root:

```ini
[Unit]
Description=Herdr WSL local-only SSH server
After=network.target

[Service]
Type=simple
ExecStartPre=/usr/bin/install -d -m 0755 /run/sshd
ExecStartPre=/usr/sbin/sshd -t -f /etc/ssh/sshd_config_herdr_wsl
ExecStart=/usr/sbin/sshd -D -e -f /etc/ssh/sshd_config_herdr_wsl
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

If using different file or service names to avoid a collision, change all references consistently. The configuration and unit should be owned by root and not writable by other users; the private host key should be root-owned with mode `600`. Run `systemctl daemon-reload`, then `systemctl enable --now herdr-wsl-sshd.service`. Check its status, `ss -lnt`, and `/usr/sbin/sshd -T -f /etc/ssh/sshd_config_herdr_wsl`: the chosen port must listen on `127.0.0.1` and both password and keyboard-interactive authentication must be `no`. Investigate errors before proceeding. A running socket alone does not prove authentication works.

## 4. Make SSH start WSL and verify the host key

Create an executable `LINUX_HOME/.local/bin/herdr-wsl-ssh-proxy` as the Linux user. Substitute the chosen port in **both** places. It waits for the service during WSL startup, then keeps a byte stream open for the real SSH client:

```sh
#!/bin/sh
attempt=0
while [ "$attempt" -lt 30 ]; do
    if /usr/bin/nc -z -w 1 127.0.0.1 PORT >/dev/null 2>&1; then
        exec /usr/bin/nc 127.0.0.1 PORT
    fi
    attempt=$((attempt + 1))
    sleep 1
done
printf '%s\n' 'WSL SSH service did not start on loopback.' >&2
exit 1
```

Make sure `/usr/bin/nc` exists and `chmod 755` the helper. In the Windows user's `.ssh/config`, add a **new** host block. Place it before any matching `Host *` defaults so first-obtained options cannot silently override it.

The proxy template below assumes the distribution name, Linux user and Linux home contain no whitespace. Leave these arguments **unquoted** in this template. On the tested Windows OpenSSH/WSL versions, adding quotes even around a simple distribution name passed those quotes through to WSL and caused `WSL_E_DISTRO_NOT_FOUND` / an invalid SSH banner. If a value contains whitespace, use a separately verified binary-safe proxy for that computer; do not assume adding quotes will work or silently rename the distribution. Inspect the effective command with `ssh -G herdr-wsl`, then actually test it.

```text
Host herdr-wsl
    HostName 127.0.0.1
    Port PORT
    User LINUX_USER
    IdentityFile ~/.ssh/herdr_wsl_ed25519
    IdentitiesOnly yes
    UserKnownHostsFile ~/.ssh/known_hosts_herdr_wsl
    StrictHostKeyChecking yes
    ProxyCommand C:/Windows/System32/wsl.exe -d DISTRO -u LINUX_USER -- LINUX_HOME/.local/bin/herdr-wsl-ssh-proxy
```

Do not use `StrictHostKeyChecking no`. Read `/etc/ssh/herdr_wsl_host_ed25519_key.pub` directly through `wsl.exe -d DISTRO -u root -- cat ...`, not from the network. Pin it in the new Windows `~/.ssh/known_hosts_herdr_wsl` as one line:

```text
[127.0.0.1]:PORT ssh-ed25519 PUBLIC_HOST_KEY
```

Use the actual public-key type and bytes from that file; an optional trailing comment is harmless. Do not overwrite an existing host-key file or ignore a mismatch: compare it with the locally read key and investigate. Compare the fingerprints with `ssh-keygen -lf` on the WSL public host key and the Windows known-hosts file.

Now run `ssh.exe -o BatchMode=yes -o ConnectTimeout=30 herdr-wsl id -un` from Windows. It must print the discovered Linux user without prompting. If it fails, inspect `ssh -G herdr-wsl`, `ssh -vvv herdr-wsl`, the dedicated service's journal, key ownership and ACLs. Do not add the machine until this succeeds. `banner exchange ... Connection refused` can mean WSL or the service was not ready; check the proxy and service instead of repeatedly trying plain `localhost`.

## 5. Add and verify the Herdr machine

With the Windows core used by the running app, add the SSH alias once:

```powershell
hc machine add herdr-wsl --name wsl --install
hc machine ls --json
hc exec --on wsl -- id -un
```

`--install` lets the local core install a compatible **Linux** core if the remote one is missing. The machine state must become `connected`, and `hc exec` must print the Linux user. The old `herdr` terminal app is not a substitute for `herdr-core` (`hc`). If a matching machine was already added, reuse it rather than adding a duplicate; do not remove another machine to make the name available.

In a running Herdr window, create a space on `wsl` from the sidebar or, with the app CLI, `herdr-app do space.new --name 'Ubuntu WSL' --machine wsl --focus false`. The latter leaves the person's current space in view. Use `herdr-app ls` and `hc read` on the returned remote terminal to confirm that the space belongs to `wsl` and shows a Linux shell. If the app is not running, the machine can still be added with `hc`; create the space when the app is open.

The proxy starts Ubuntu when a connection is attempted. This is not a promise that WSL or its programs survive a Windows shutdown, `wsl --shutdown`, or the absence of every WSL client. If Herdr warns that Linux programs end when the last login ends, inspect the warning and consider enabling user lingering; lingering alone does not keep a stopped WSL distribution running. To bring Claude Code sessions back after WSL restarts, see [Resume Claude Code in WSL after a restart](windows-wsl-resume.md).

## 6. Restore what an SSH login leaves out

A login over SSH does not go through WSL's own start-up, so two things a normal WSL terminal has are missing:

- **WSL's environment:** `WSL_DISTRO_NAME`, and the Windows folders WSL appends to `PATH`.
- **Settings only an interactive shell loads**, such as nvm in `~/.bashrc`. Herdr runs `hc exec` commands in a non-interactive shell.

Two features break because of this: `code .` in a WSL terminal, and Agent Usage on the `wsl` machine. The fixes below were developed on the machine named in the introduction, with bash as the login shell and Node installed with nvm. Back up every file before you change it, and keep the backups' names for undoing.

### Open VS Code from a WSL terminal

**Symptom:** `code .` in a Herdr terminal on `wsl` says `code: not found`.

**Why:** VS Code's `bin` folder is on the Windows part of `PATH`, which the SSH login doesn't have. Calling `code` by its full path doesn't help either: the `code` script checks `WSL_DISTRO_NAME` to know it runs in WSL, and its fallback check only recognizes WSL 1's kernel name. On WSL 2 it then opens the folder as a plain Linux program would, not with `--remote wsl+DISTRO`. Running Windows programs still works.

1. Find VS Code's `bin` folder as WSL sees it. In PowerShell, `wsl.exe -d DISTRO -- sh -c 'dirname "$(command -v code)"'` prints it, for example `/mnt/c/Users/WINDOWS_USER/AppData/Local/Programs/Microsoft VS Code/bin`. Keep it as `VSCODE_BIN` below. VS Code needs the WSL extension (`ms-vscode-remote.remote-wsl`).
2. As the Linux user, create `~/.config/herdr-wsl/vscode-env.sh`, replacing `DISTRO` and `VSCODE_BIN`:

   ```sh
   # Herdr connects to WSL over SSH, which drops WSL's own environment.
   # Restore what VS Code's `code` launcher needs: WSL_DISTRO_NAME and its bin folder on PATH.
   # Only applies when WSL_DISTRO_NAME is missing, so normal WSL terminals are unchanged.
   if [ -z "$WSL_DISTRO_NAME" ] && grep -qi microsoft /proc/sys/kernel/osrelease 2>/dev/null; then
       export WSL_DISTRO_NAME=DISTRO
       VSCODE_BIN="VSCODE_BIN"
       case ":$PATH:" in
           *":$VSCODE_BIN:"*) ;;
           *) [ -d "$VSCODE_BIN" ] && PATH="$PATH:$VSCODE_BIN" ;;
       esac
       unset VSCODE_BIN
   fi
   ```

3. Back up `~/.bashrc` (for example to `~/.bashrc.bak-herdr-vscode-<time>`), then add these two lines at its end:

   ```sh
   # Herdr over SSH: let `code` open WSL folders in VS Code
   [ -f ~/.config/herdr-wsl/vscode-env.sh ] && . ~/.config/herdr-wsl/vscode-env.sh
   ```

Only VS Code's `bin` goes on `PATH`, at the end. Copying the whole Windows `PATH` would slow the shell down and could put Windows' `find` and `sort` ahead of Linux's. A terminal that already has `WSL_DISTRO_NAME` is left alone.

**Check:** open a new tab in the `wsl` space (or run `source ~/.bashrc` in an open one). `echo $WSL_DISTRO_NAME` prints the distribution, `type code` points into VS Code's `bin`, and `code .` opens a window titled `[WSL: DISTRO]`.

**Undo:** delete the two lines from the end of `~/.bashrc`, or restore its backup, and delete `~/.config/herdr-wsl/vscode-env.sh`.

### Count WSL in Agent Usage

**Symptom:** Agent Usage shows only the Windows computer's usage. Claude Code and Codex in WSL are not counted.

**Why:** Agent Usage runs its collector on every connected machine with `node` (`exec("node", …, { on: "wsl" })`), and takes the weekly limit from the newest reading of all machines. Two things stop it on WSL:

1. **No `node`.** Installed with nvm, `node` is on `PATH` only in an interactive shell. The collector never ran, so `~/.local/state/herdr-usage/` doesn't exist in WSL, and the machine shows as unreachable.
2. **No source for Claude's limits.** They come from `~/.claude/statusline/.usage-cache.json`, which [`windows/herdr-statusline.mjs`](../windows/herdr-statusline.mjs) writes. Claude Code in WSL has no `statusLine`, so the file is never written.

The fixes:

1. As the Linux user, create `~/.local/bin/node` and `chmod 755` it. It runs nvm's default `node` from a shell that hasn't loaded nvm:

   ```sh
   #!/bin/sh
   # Lets non-interactive shells (Herdr's `hc exec` over SSH) run nvm's default node.
   # Interactive shells put nvm's own bin first on PATH, so this is only used without nvm loaded.
   NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
   want=$(cat "$NVM_DIR/alias/default" 2>/dev/null)
   want=${want#v}
   bin=$(ls -d "$NVM_DIR/versions/node/v$want"* 2>/dev/null | sort -V | tail -1)
   if [ -z "$bin" ] || [ ! -x "$bin/bin/node" ]; then
       bin=$(ls -d "$NVM_DIR/versions/node/v"* 2>/dev/null | sort -V | tail -1)
   fi
   [ -x "$bin/bin/node" ] || { echo "node: no nvm-installed node found in $NVM_DIR" >&2; exit 127; }
   exec "$bin/bin/node" "$@"
   ```

   On the tested machine `~/.local/bin` was already on `PATH` for Herdr's commands; check yours with `hc exec --on wsl -- sh -c 'echo $PATH'`. The script follows `nvm alias default`, so a new default version needs no change to it. In an interactive shell nvm's own folder comes first, and nvm's `node` runs as before. If `node` is installed without nvm, skip this step.
2. Copy [`windows/herdr-statusline.mjs`](../windows/herdr-statusline.mjs) from this repository to `LINUX_HOME/.claude/statusline/herdr-statusline.mjs` in WSL.
3. Back up WSL's `~/.claude/settings.json` (for example to `settings.json.bak-herdr-statusline-<time>`), then add, replacing `LINUX_HOME`:

   ```json
   "statusLine": {
     "type": "command",
     "command": "node LINUX_HOME/.claude/statusline/herdr-statusline.mjs"
   }
   ```

   If it already has a `statusLine`, don't replace it without asking: only one statusline can run.

**Check:**

- `hc exec --on wsl -- sh -c 'command -v node; node -v'` from Windows prints `LINUX_HOME/.local/bin/node` and a version, without nvm loaded.
- Press `r` in Agent Usage. Machines lists `wsl`, and WSL's `~/.local/state/herdr-usage/` gets `history.json` and `limits.json`.
- After Claude Code in WSL has replied once, `~/.claude/statusline/.usage-cache.json` exists.

**Watch out:**

- **Don't test the statusline with made-up input.** It writes a cache that Agent Usage may take as the newest limit reading. If you did, delete `.usage-cache.json` at once.
- Claude Code sessions that were already open may need a restart to pick up the new `statusLine`. Claude Code in WSL then shows one more line at the bottom: the model and the limits used.
- Don't send the whole `collect.mjs` through `hc exec` from a Windows command line to try it: it is longer than Windows allows for a command line. Herdr itself goes through its own API and isn't affected.

**Undo:** delete `~/.local/bin/node`; restore WSL's `~/.claude/settings.json` from its backup, or delete its `statusLine`; delete `~/.claude/statusline/`.

## Sources

- [Herdr: work on another machine](https://github.com/herdrdev/herdr-app#work-on-another-machine)
- [Microsoft: WSL networking](https://learn.microsoft.com/en-us/windows/wsl/networking)
- [Ubuntu: socket-based SSH activation](https://discourse.ubuntu.com/t/sshd-now-uses-socket-based-activation-ubuntu-22-10-and-later/30189)
