# T3 Code docs

[Install and sign in](user/install.md) · [Connect a phone or another computer](user/remote-access.md) · [All user guides](user/README.md#documentation-index) · [FAQ](user/faq.md)

- [Even G2 glasses and R1 ring](./user/even-g2.md)
- [T3 Mobile roadmap for the Even G2 fork](../README.md#planned-for-t3-mobile)
  covers local hosting, open-weight inference, GitHub downloads and TestFlight
  requests.

## Working on T3 Code

[Development](operations/00_development.md) · [Dev container](operations/01_devcontainer.md) · [Contributing](../CONTRIBUTING.md) · [Documentation policy](../AGENTS.md#documentation)

For this fork, also read [G2 workflow instructions](./agents/fork-instructions.md).
Every PR follows [PR quality and human acceptance](./agents/pr-quality.md).
Run parallel agent tasks in [JJ workspaces](./agents/worktree.md).

### Internals

- [Architecture](internals/01_architecture.md) · [Effect](internals/02_effect-services.md) · [Providers](internals/03_providers.md) · [Scripts](internals/17_scripts.md)
- [Auth](internals/04_environment-auth.md) · [Remote](internals/05_remote.md) · [Connect](internals/06_t3-connect.md) · [Updates](internals/07_server-updates.md) · [Analytics](internals/08_product-analytics.md)
- [Connection runtime](internals/09_connection-runtime.md) · [Web](internals/10_web-ui.md) · [Mobile](internals/11_mobile-layout.md) · [Translation](internals/14_i18n.md) · [Client parity](internals/18_client-parity.md)
- [Testing](internals/15_testing.md) · [Performance](internals/16_performance-regressions.md)

### Runbooks

[Connect setup](operations/02_connect-setup.md) · [Release](operations/03_release.md) · [Server diagnostics](operations/04_observability.md) · [Relay diagnostics](operations/05_relay-observability.md)

- [Even G2 native builds and diagnostics](./operations/even-g2.md)
- [Even G2 issue triage and maintainer workflow](./operations/even-g2-triage.md)
