# T3 Even G2

This fork adds direct Bluetooth integration with Even G2 glasses and the R1 ring
through a custom iPhone app on iOS 26 or later. It adds a glasses thread picker,
paginated assistant reply history, and on-device dictation from the glasses
microphone. R1 taps select threads, start dictation, and send speech. Right-arm
taps select threads in the picker or jump to the current thread's latest reply;
they do nothing during dictation. Left-arm taps go back or cancel. The display
blanks after 15 seconds without input, including during dictation while speech
capture continues; the first tap wakes it without performing an action. The fork
also adds configurable scroll direction, Bluetooth reconnection and display
recovery, and exportable native diagnostics.

Threads are tinted by the server they come from, with a device-local Tint,
Solid, or Off choice. On iPhone and iPad, thread rows also show a per-repository
color. Show the computer and project folder on each row in
[Thread details](docs/user/appearance.md#thread-details). See [thread origin colors](docs/user/appearance.md#thread-origin-colors).

## Planned for T3 Mobile

Today, the [Even G2 app](docs/user/even-g2.md) connects to a T3 server on
another computer. The following features are planned for this fork.

- **Local server.** Run the T3 server on the mobile device so you can start a
  thread without a separate computer.
- **Open-weight inference.** Run an open-weight model for coding threads.
  The choice of compute host and hardware requirements are still open.
- **GitHub downloads.** Download prebuilt apps from the fork’s GitHub Releases
  page without building from source.
- **TestFlight requests.** Request an invitation to test the fork on iPhone
  or iPad.

## Using the fork today

To help investigate fork issues, see the
[Even G2 triage guide](docs/operations/even-g2-triage.md), including reporting
from the phone and collecting diagnostics.
See [glasses setup and controls](docs/user/even-g2.md) and
[native builds and diagnostics](docs/operations/even-g2.md) for G2 examples.
Maintainers can follow the
[fork TestFlight setup](docs/operations/even-g2.md#testflight-updates-for-the-fork)
to distribute beta builds.
Fork contributors follow [PR quality and human acceptance](docs/agents/pr-quality.md).
See the [fork changelog](CHANGELOG.md) for downstream changes.

Outside these fork changes, we aim to track upstream T3 Code. The upstream
downloads below omit the G2 integration.

<p align="center">
  <a href="https://t3.codes">
    <img src="./assets/prod/t3-black-web-icon-192x192.png" width="80" height="80" alt="T3 Code logo" />
  </a>
</p>

<h1 align="center">T3 Code</h1>

<p align="center">The open-source control plane for coding agents.</p>

<p align="center">
  <a href="https://t3.codes/download"><strong>Download</strong></a> ·
  <a href="https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824">iOS</a> ·
  <a href="https://play.google.com/store/apps/details?id=com.t3tools.t3code">Android</a> ·
  <a href="https://app.t3.codes">Web</a> ·
  <a href="./docs/user/README.md">Docs</a> ·
  <a href="https://discord.gg/jn4EGJjrvv">Discord</a>
</p>

<p align="center">
  <a href="https://t3.codes">
    <img src="./.github/readme/hero.webp" width="100%" alt="T3 Code on desktop with a finished Claude thread, next to the phone app asking to approve a command from Codex" />
  </a>
</p>

T3 Code runs the coding agents on your machine and gives them one fast interface. Start a thread at your desk, then approve the next step from your phone.

Use your existing agent subscription or API key. T3 Code is free and open source.

## Install

### Desktop app

[Download T3 Code](https://t3.codes/download) for macOS, Windows, or Linux. See [package managers, WSL and AppImage](./docs/user/install.md#desktop-app).

### Command line

This installs the `t3` command. Run `t3` to start the server and open the web app.

```bash
curl -fsSL https://t3.codes/install.sh | sh
```

On Windows, in PowerShell:

```powershell
irm https://t3.codes/install.ps1 | iex
```

To try it once without an install, run `npx t3@latest`.

### Phone

Get the app from the [App Store](https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824) or [Google Play](https://play.google.com/store/apps/details?id=com.t3tools.t3code). Then follow [remote access](./docs/user/remote-access.md) to connect it to your computer.

### Sign in to an agent

On the machine with your code, choose **Set up** on the Welcome page or open [Settings → Providers](./docs/user/install.md#providers). Sign in to one agent, open a folder and start a [new thread](./docs/user/thread-sidebar.md).

## Documentation

[All user guides](./docs/user/README.md#documentation-index) · [Permissions](./docs/user/permission-modes.md) · [Source control](./docs/user/source-control.md) · [Outside agents](./docs/user/outside-agents.md) · [FAQ](./docs/user/faq.md) · [Contributor docs](./docs/README.md#working-on-t3-code)

## Contributing

We have limited review capacity. Small, focused fixes are the most likely to be merged. Features need an approved discussion first.

- Read [CONTRIBUTING.md](./CONTRIBUTING.md) before you report a bug or open a pull request.
- Put fork feature requests in the [G2 feature-request form](https://github.com/michft/t3-even-g2/issues/new?template=feature_request.yml). Upstream-only proposals belong in [Ideas](https://github.com/pingdotgg/t3code/discussions/categories/ideas).
- Build from source with the [development runbook](./docs/operations/00_development.md#first-checkout). The [architecture overview](./docs/internals/01_architecture.md) explains how it works.
- Get help in [Discord](https://discord.gg/jn4EGJjrvv).

## License

The source code in this repository is licensed under the [MIT License](./LICENSE).

## Trademarks and forks

The MIT license applies **only to the source code**. It does not grant any rights to T3 Tools, Inc.'s trademarks, branding, or trade dress, including the **T3 Code** name, wordmark, logos, and application icons.

If you fork, redistribute, or build on T3 Code's source code:

- **Use your own branding.** Replace the T3 Code name, wordmark, logos, and application icons in any public fork, redistributed build, website, package, or app store listing.
- **Be explicitly clear that your project is unofficial.** Do not use the T3 Code name, wordmark, logo, or branding in your own projects without making it unmistakably clear that your project is unofficial and not affiliated with or endorsed by T3 Tools, Inc.

Using our name, wordmark, logo, or branding in a way that suggests official status or affiliation is trademark infringement and unlawful. **Any project indicating or implying that it is an official version of T3 Code when it is not will be pursued to the full extent of the law.**

See [TRADEMARK.md](./TRADEMARK.md) for the full trademark and branding policy.
