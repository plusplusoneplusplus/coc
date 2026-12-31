<p align="center">
  <img src="images/icon.png" alt="" width="96" />
</p>

<h1 align="center">CoC</h1>

<p align="center">
  Run many agents at once, on your own computers or in the cloud, and review what they make.
</p>

<p align="center">
  <a href="https://github.com/plusplusoneplusplus/coc/releases/latest"><b>Download</b></a> ·
  <a href="https://github.com/plusplusoneplusplus/coc/issues">Report a problem</a>
</p>

<p align="center">
  <img src="images/project.png" alt="A CoC project: the project chat in the middle, and its threads grouped by what they are doing on the right" />
</p>

CoC is a desktop app for GitHub Copilot, Claude Code and OpenAI Codex. Give a project an ambitious goal. It splits the work among several agents, runs them side by side, and comes back to you when something is done or needs an answer. Agents can make documents and pages, use your apps, and write code.

## What you can do

- **Work in projects.** A project groups your repositories, files and instructions under one chat. That chat starts threads, follows them and reports back.
- **Run agents side by side.** Threads can work in sandboxes, each a separate checkout with its own branch, so they don't change each other's files.
- **Pick the agent per chat.** Use Copilot, Claude or Codex with the account or plan you already have.
- **Review instead of reading along.** Comment on diffs, documents and pages, and send all comments back at once.
- **Follow pull requests to the merge.** Open and review them on GitHub and Azure DevOps. CoC can fix failing checks and merge conflicts on its own.
- **Use more than one computer.** [Connect them](#connect-your-other-computers) over SSH, Tailscale or a Dev Tunnel, and run threads there. A cloud machine works the same way, once you have set up CoC on it.
- **Check in from your phone.** CoC also works in the phone's browser.
- **Automate.** Run chats on a schedule or when something happens, and add skills, plugins and MCP servers.

<p align="center">
  <img src="images/artifact.png" alt="A page made by a thread, open next to the thread's chat" />
  <br />
  <em>Pages, documents and drawings that a thread makes open beside its chat.</em>
</p>

## A real code editor

CoC has Monaco built in, the editor that VS Code is built on. Open, edit and save your files next to the chat, with completions, hover help, go to definition and references. Review changes as side by side diffs, and comment on a line to send it to the agent.

<p align="center">
  <img src="images/editor.png" alt="A TypeScript file open in CoC's editor, with help for the function under the mouse and the repository's files on the right" width="720" />
</p>

## Let Copilot use your apps

Ask Copilot for something that needs an app, and it opens and uses the app for you on Windows or macOS. CoC asks you before it uses an app for the first time, and you can stop it at any time. On Windows you can also turn on voice control and just say what you want.

https://github.com/user-attachments/assets/793d9c5b-0147-469d-b67a-bc89a3b2290d

<p align="center"><em>A voice control demo at real speed, with computer-made voices.</em></p>

## Install

Download the file for your system from the [latest release](https://github.com/plusplusoneplusplus/coc/releases/latest):

| System | File | Updates |
| --- | --- | --- |
| macOS (Apple silicon) | `CoC-<version>-arm64.dmg` | In the app |
| Windows (x64) | `CoC.Setup.<version>.exe` | In the app |
| Linux (ARM64) | `CoC-<version>-arm64.AppImage` | Download the new file |

The app is not signed yet, so macOS and Windows warn you the first time:

- **macOS:** drag CoC to Applications, run `xattr -dr com.apple.quarantine /Applications/CoC.app` in Terminal, then open it.
- **Windows:** run the file. If SmartScreen stops it, choose **More info**, then **Run anyway**.
- **Linux:** run `chmod +x` on the file, then start it. It needs a desktop, glibc 2.36 or newer and FUSE 2. Without FUSE, add `--appimage-extract-and-run`.

Installed CoC before version 3.5.101? Download the new version by hand once. Your chats and settings stay.

Each file has a `.sha256` file next to it to check the download.

## Get started

1. Open CoC and sign in to at least one of Copilot, Claude or Codex. Their command line tools come with the app.
2. Create a project and add a repository.
3. Write what you want done in the project chat.
4. Open the threads it starts, answer their questions, and review the changes.

## Connect your other computers

CoC can show and run work on several computers in one window. Start CoC on each of them. It listens on port 4000 there and accepts connections from that computer only, so you choose the way in. Then open **Servers** in CoC on the computer you work at and choose **Add server**.

### SSH

CoC opens the connection with the `ssh` on your computer and reconnects when it drops. Add the other computer to `~/.ssh/config`, with a free port on your side:

```
Host workstation
  HostName workstation.example.com
  User me
  LocalForward 4001 127.0.0.1:4000
```

Check that `ssh workstation` signs in without asking for a password. Then choose **SSH Tunnel**, with the host alias `workstation` and the local port `4001`.

### Tailscale

If both computers are in the same tailnet, you have two ways:

- **SSH over Tailscale.** Follow the SSH steps, with the computer's Tailscale name as `HostName`.
- **A direct address.** On the other computer, run `tailscale serve --bg 4000`. Then choose **Direct URL** and enter the address it prints, such as `https://workstation.example.ts.net`.

CoC has no password of its own on a direct address: everyone in your tailnet who can reach it can use CoC on that computer. Limit that in Tailscale's access controls, and don't put CoC on the open internet or on Tailscale Funnel.

### Dev Tunnel

Choose **DevTunnel ID** to connect through a Microsoft Dev Tunnel instead, for example when neither SSH nor Tailscale gets through.

## Your data

Your chats, settings and files are kept in `~/.coc` on the computer that runs CoC. What you send to an agent goes to that agent's provider, such as GitHub, Anthropic or OpenAI, under your account with them.

## Upgrading from before October 2026

If CoC says that its database is too old, keep your `~/.coc` folder as it is. A version that upgrades it is coming to this page.

## Help

[Open an issue](https://github.com/plusplusoneplusplus/coc/issues), or use **Report an Issue** in the app's menu. Issues are public, so leave out passwords, tokens and anything private.

This repository holds CoC's downloads, release notes and issues, and [CoC's own plugins](plugins). CoC's source code is not in it.

## License

Copyright CoC. All rights reserved. You may download and use CoC, and copy the [plugin template](plugins/template) to write your own plugin.
