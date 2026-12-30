# Changelog

Changes maintained by the Even G2 fork. Upstream release history remains in
[T3 Code releases](https://github.com/pingdotgg/t3code/releases).

## Unreleased

### Added

- Usage now offers 180-day and 365-day views for Cost and Tokens, grouped
  by week. Servers keep scanned usage for 365 days by default. Existing
  retention overrides still apply.

- Mobile thread rows show the project folder and computer under the title by
  default. Preview changes in **Settings → Appearance → Thread details**.
  Web and desktop have the same switches in the sidebar row editor.

- Configure Working, Snoozed and Settled in **Settings → General** on mobile
  and iPad. Choose which sections to expand and whether to show empty headings.

- Open subagents, workflows and project tools in a right-hand panel on iPad or swipe left from the right edge of a thread on iPhone. Filter the agent tree by activity or requests, and review workflow questions individually before confirming an answer.

### Changed

- Mobile thread layout labels expand to fit larger text. The title sample
  can use the available space on iPad.

- Mobile thread rows now default to two lines. Snoozed threads show the time
  left beside the title, next to any status. The project icon sits beside the
  title without indenting the details below.

- Integrate T3 Nightly `v0.1.19-nightly.20261229.6992`. Keep G2 dictation,
  plain-chat answers, Spaces and repository colours alongside the new thread
  group actions and accessibility controls.

- Integrate T3 Nightly `v0.1.18-nightly.20261223.6701`. Keep fork G2 controls,
  Spaces and question attachments with the new contract imports and keyboard
  jump hints.

- Check fork PRs and their cross-package interactions on GitHub. Published
  Nightly imports use focused local tests and retain independent review.

- Integrate T3 Nightly `v0.1.18-nightly.20261222.6640`. Keep Spaces, thread
  colors and G2 controls alongside updated search and snooze behavior.

- Integrate T3 Nightly `v0.1.18-nightly.20261222.6600`. Keep thread origin colors,
  plain chat replies and workflow confirmation with the updated sidebar,
  composer and mobile navigation.

- Integrate T3 Nightly `v0.1.18-nightly.20261219.6491`. Keep the iOS surface picker,
  agent filters, Spaces and G2 dictation with the updated timeline, sidebar
  search and virtualized agent list. Questions still accept plain chat replies.

- Integrate T3 Nightly `v0.1.12-nightly.20261120.5009`, preserving G2/R1,
  bottom Spaces, phone navigation, appearance, ordinary-composer question replies,
  existing iOS identity and GitHub-hosted runners. Adapt fork preferences,
  native image paste and presentation text to the incoming client APIs.

- Integrate T3 Nightly `v0.1.10-nightly.20261116.4787` onto refreshed fork main,
  carrying the reviewed Nightly4736 stack into main and retaining bottom Spaces,
  actual conversation memory, phone sidebar tabs and sensor-side safe areas with
  incoming tab prewarming and shared column measurements. Hidden tab visibility
  events no longer reveal the phone dock over the portrait composer.

- Integrate T3 Nightly `v0.1.10-nightly.20261115.4736` on top of Nightly4695,
  retaining fork features while adopting current worktree preparation and
  pending-question draft ownership.

- Integrate T3 Nightly `v0.1.10-nightly.20261114.4695` onto refreshed fork main,
  preserving G2/R1, fresh sessions, ordinary-composer questions, bottom Spaces,
  phone navigation, origin colours, signing identity and GitHub-hosted CI.

- Integrate T3 Nightly `v0.1.9-nightly.20261110.4478` onto current fork main,
  retaining bottom Spaces, phone navigation, G2/R1 and fresh-session dictation,
  ordinary-composer questions, origin colours and existing signed app identity.

- Integrate T3 Nightly `v0.1.8-nightly.20261107.4301` onto current fork main,
  preserving bottom Spaces on iPhone and iPad, the filter-free iOS header,
  G2/R1 controls and fresh sessions, phone layout, colours and app identity.

- Add Spaces to iPhone in portrait and landscape, and float the space bar at the
  bottom of the thread list on iPhone and iPad in the app's glass style. Remove the
  iOS environment and project filters in favour of Spaces and search.

- Keep the navigation tabs in the thread column on a landscape iPhone, as on
  iPad, instead of over the conversation. Hiding the sidebar hides them too. The
  column's rows keep the same width on either side of the Dynamic Island.

- Integrate T3 Nightly `v0.1.8-nightly.20261106.4288` onto current fork main,
  preserving G2/R1, Spaces, phone landscape/sidebar navigation, host and repo
  colours, ordinary-composer questions, app identity and GitHub-hosted runners.

- Integrate T3 Nightly `v0.1.8-nightly.20261105.4234` onto current fork main,
  preserving G2/R1, Spaces, phone landscape/sidebar navigation, host and repo
  colours, ordinary-composer questions, app identity and GitHub-hosted runners.

- Integrate T3 Nightly `v0.1.8-nightly.20261105.4218` onto current fork main,
  preserving G2/R1, Spaces, phone landscape/sidebar navigation, host and repo
  colours, ordinary-composer questions, app identity and GitHub-hosted runners.

- Integrate T3 Nightly `v0.1.8-nightly.20261105.4205` onto current fork main,
  preserving G2/R1, Spaces, phone landscape/sidebar navigation, host and repo
  colours, ordinary-composer questions, app identity and GitHub-hosted runners.

- Integrate T3 Nightly `v0.1.8-nightly.20261104.4165` onto current fork main,
  preserving G2/R1, Spaces, phone landscape/sidebar navigation, host colours,
  ordinary-composer question answers, existing app identity and GitHub runners.

- Integrate T3 Nightly `v0.1.7-nightly.20261102.4093` onto current fork main,
  preserving G2/R1, Spaces, phone/sidebar navigation, host colours, question
  handling, fork signing, and GitHub-hosted runners.

- Integrate T3 Nightly `v0.1.7-nightly.20261102.4066` onto current fork main,
  preserving G2/R1, Spaces, host colours, plain-chat questions, fork signing,
  and GitHub-hosted runners.

- Integrate T3 Nightly `v0.1.6-nightly.20261030.3940`, retaining G2/R1 controls,
  Spaces, host colours, numbered question replies, and iPhone landscape/search
  behaviour while adopting upstream shared answer helpers and mobile updates.

- Integrate T3 Nightly `v0.1.4-nightly.20261028.3814`, preserving G2 controls,
  spaces, host tints, numbered replies, signing, and GitHub-hosted runners. Even
  G2 controls move to their own Settings section, and Codex now uses its native
  plan mode instead of the fork's plain-chat question instructions.

- Allow thread questions, prompts, and responses as evidence in private fork PRs,
  while excluding credentials, `.env` files, and other secrets from uploads.

### Added

- Choose Machine, Repo, or editable Work type grouping per iPad space, with
  shared member colours and repository work-type assignments on this device.

- Group sidebar projects into swipeable spaces on web and desktop, with the
  current space shown in the sidebar footer.

- Use spaces in the iPad sidebar: a space bar above the sidebar toolbar switches,
  creates, edits, and deletes spaces, and pages between them with a sideways swipe.

### Fixed

- On iPad and iPhone, **+ → Device** and **+ → Browser** now let you choose
  a device or enter a URL when the thread has no active preview.

- Keep the T3 Code title after rotating an iPhone from landscape back to portrait.

- Remove the second T3 Code title and Settings button from the top of the thread
  column on a landscape iPhone.

- Give the iPhone and iPad Spaces bar the same height, shape, glass, and spacing
  as the navigation tabs beneath it, with thread-title-sized text.

- Keep manual PR merging available while auto-merge is pending, preserve unset
  Codex service tiers, and warn when Cursor compaction trims conversation history.

- Keep expanded work headings in place after initial timeline positioning, and
  release follow when expansion leaves the viewport above the latest messages.

- Use the current iPhone sidebar width after landscape rotation instead of
  retaining portrait width bounds, and keep its native stack mounted when
  rotating back to portrait.

- Reclaim iPhone thread-list height by removing the duplicate stacked search field.

- Restore each iPad sidebar space's last-opened thread when switching spaces,
  with a recent thread or empty detail as the fallback.

- Use the full width on the side of a landscape iPhone without the Dynamic Island,
  keeping content clear of the island instead of leaving both edges blank.

- Keep iPhone Settings and New Task closable when the phone rotates while they
  are open, instead of leaving them stuck behind the sidebar layout.

- Show the thread sidebar on iPhones in landscape with larger text or Display
  Zoom, as on iPad, instead of keeping the portrait layout.

- Keep iPhone thread headings readable with one Thread tools menu, allow
  landscape rotation, show the existing sidebar when usable width fits, and
  retain thread-list navigation after returning to portrait.

- Route the fork checkout's triage command, source lookups, and reports to
  `michft/t3-even-g2`, preserving maintainer acceptance and publishing controls.

- Submit the current address and pairing code from mobile native toolbar buttons.

- Prevent the mobile header from crashing while connecting an environment.

- Stop redrawing the G2 thread picker when unchanged choices arrive, and wait
  for glasses acknowledgements without polling.

- Keep fork workflows on available GitHub-hosted runners after Nightly imports.

- Recover mobile secure-storage reads after iOS protected-data denials and
  unlock, preserving the saved connection catalog and healthy background reads.

### Changed

- Run installed-native connection checks on iPhone and iPad simulators with the
  same private read-only test configuration used for physical iOS deployments.

- Allow iOS test deployments to require authenticated host and installed-native
  configuration checks, using private read-only credentials and isolated sessions.

- Integrate T3 Nightly `v0.1.2-nightly.20261021.3499`, restoring mobile config
  compatibility while preserving G2 controls,
  fork appearance, numbered replies, signing, and GitHub-hosted runners.

- Integrate T3 Nightly 20261020 on current fork main, retaining G2 controls,
  repository/server tints, numbered replies and the existing iOS app identity.

- Integrate T3 Nightly 20261017 on current fork main, preserving G2/R1,
  repository colours, numbered clarification replies and fork signing.

- Document the upstream relay deploy and Release workflows as disabled in the
  fork because they need T3 secrets; the relay failed on pushes to `main` and
  Release on scheduled runs.

- Restore upstream-owned files to the published Nightly, removing fork-only
  refactors, export narrowing and docstrings that caused merge conflicts.
  Mention server and repository thread colours in the README.

- Integrate T3 Nightly 20261015 on current fork main, preserving repository
  colours, G2 settings, numbered clarification replies and fork signing.

- Restore mobile repository colour tabs and independent server/repository tints;
  remove the explanatory subtitle and place Natural G2 scrolling and G2 + R1
  below the other Interface settings.

- Integrate T3 Nightly 20261013 into current fork main, preserving G2/R1,
  numbered clarification replies, fork signing and host-owned appearance;
  retain imported reference submodule metadata for CI checkout cleanup.

- Validate physical iOS updates before installation, preserve signed app and
  Keychain identity, and retain one artifact with per-device deployment receipts.
- Add an isolated fork TestFlight profile with explicit Apple/Expo identity,
  store signing, increasing build numbers, and Expo OTA updates disabled.
- Integrate T3 Nightly 20261011, preserving G2/R1 controls, numbered
  clarification replies, fork app signing, and environment appearance.
- Keep native layout metrics buildable with Xcode 27.0 by checking the UIKit
  SDK version before compiling iOS 27.1 hinge APIs.

- Render structured clarification questions as ordinary conversation text on
  web, desktop, and mobile; accept numbered choices through the text composer.

- Document enrolled Developer Team signing for longer-lived iOS deployments,
  including profile expiry and app identity/Keychain compatibility checks.
- Ask agent clarification questions in chat, using numbered choices with
  "Something else" last instead of question-tool button panels.
- Require docstring coverage above 90%, targeting 100%, with measurement
  evidence in PR validation.
- Require PR documentation relevance decisions, design and regression
  assessments, and independent agent review evidence tied to the final commit
  and PR description. CI checks the evidence; maintainers require `Check` and
  `PR quality` in the main ruleset to enforce merging.
