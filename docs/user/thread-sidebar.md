# Working with threads

## Start a thread

Choose **New thread** and a project. On web or desktop, Shift-click to use the current project. Mobile reuses the last project unless you turn off **Settings → General → Use last project**.

Threads in one checkout share files and a branch. Choose **New worktree** for isolation, or **New thread in this worktree** in the branch toolbar to share one. On web and desktop, Shift-click several models in a new Git thread to give each the same prompt in its own worktree.

Press `Cmd/Ctrl+Enter` to send and open another draft or, from an idle thread, advance to the next thread. Add Shift if that's already your send shortcut.

### Start without a project

Pick **No project** (`mod+alt+n` on web or desktop). **Turn into project** keeps the scratch folder in place. Use [Git actions](./source-control.md#show-git-actions) → **Initialize Git** for version control. Deleting the thread leaves its folder under `~/.t3/scratch`. Scratch threads aren't available inside a Git-managed T3 data directory.

## Move or repair a thread

Choose **Move to project…** on an idle thread. The conversation, its side chats and [subagents](./subagents.md), and its link follow you. Files stay behind. A side chat or subagent that is still working, or a subagent with its own worktree, blocks the move. [Moving between machines](./remote-access.md#continue-a-thread-on-another-machine) can transfer files too.

For a missing workspace, restore it and choose **Check again**, **Choose folder** for a worktree, or **Continue without project** for an empty folder. **Change project folder** affects every thread using that project folder.

## Find and organize work

- Search by title, branch, PR, project or message with `Cmd/Ctrl+K` or mobile thread search. Quote an exact phrase. Missing results? On web or desktop check **Projects → All environments** beside Search. Drag the left window edge to restore a hidden sidebar.
- **Copy reference** prefers the PR. Use **Copy link** (**Copy thread** on mobile) for the conversation or **Copy other → Thread ID** for scripts.
- Pin or drag threads to reorder them. On mobile use **Arrange threads**. **Settings → General → Working section** moves busy threads out of Active until they finish or need you. **Boring sidebar (group by project)** disables this and manual thread ordering.
- Enable **Settings → Labs → Thread groups** on each machine. From the thread menu choose **Add to group**, **Move to group** or **Remove from group** (long-press → **More** on mobile). Use the group menu to start a thread, edit or ungroup. Reopen a settled member to find a fully settled group. Joining an entirely snoozed group can snooze the new member too.

- **What each row shows**: On web and desktop, grouped rows follow your sidebar row settings and show the provider icon without the model name. On mobile, grouped rows use your [thread details](./appearance.md#thread-details) layout when the folder or computer name is visible. With both hidden, the group shows only enabled details that differ between its threads.

### Thread sections on mobile

On iPhone, iPad and Android, open **Settings → General → Thread sections**.
Choose **Expand Working**, **Expand Snoozed** or **Expand Settled** to open
each section independently. Tapping a heading in Chats changes the same
setting. Each device remembers its own choices.

- **Working** collects running and monitoring threads. To use it, turn off
  **Boring sidebar (group by project)** and turn on **Working section**.
  Turning it off keeps those threads in Active.
- **Snoozed** holds threads until they wake. **Settled** holds threads you
  have put away. Collapsing either section leaves its threads unchanged.
- Turn off **Show empty sections** to hide headings with a zero count.
  Headings appear below the active list. Search results and empty lists
  have no section headings.

## Group projects into spaces

On web and desktop, a space is a named set of projects, such as Work or Personal.
The sidebar then lists only that space's threads. Open the space menu at the
right of the sidebar footer and choose **New space…** to name it, pick a color,
and tick its projects. The thread list footer shows the current space's name,
and thread search covers only that space.

Switch spaces with the footer dots, or swipe sideways on the thread list with a
trackpad or touch screen. The grid icon shows all projects. Spaces are saved on
each device and do not sync, so a work computer can keep only work spaces.

On iPhone and iPad, the space bar sits at the bottom of the thread list. Tap it to
switch, create, edit, or delete spaces, or swipe sideways on the bar to page between
them; thread rows keep their own swipe actions. Use spaces and search to narrow the
list. These spaces are separate from the spaces on your computer.

When the list sits beside a conversation, switching spaces restores the last thread
opened in that space on this device. If that thread is no longer available, the most
recently updated thread opens; an empty space clears the detail. An open Settings or
pull request page stays open. Editing included members also updates the open thread.
Losing an environment connection leaves navigation alone, so it does not dismiss
Settings.

Each iPhone or iPad space has its own **Group by** choice: **Machine**, **Repo**, or
**Work type**. Machine spaces include new projects from their selected machines;
repo spaces include matching clones across connected machines. Work type spaces
use one editable category per repository. Start with the suggested categories,
add or rename your own, then assign repositories in the space editor. Unassigned
repositories belong to **Unclassified**. Review the included members before saving
a grouping change.

Changing a space's color also changes its selected machines, repositories, or
work types everywhere on this device. Overlapping spaces share those member
colors; the latest explicit color edit wins. A space shows **Mixed** when its
members have different colors. Select a color again to make them uniform.
Changing only a name or grouping keeps existing member colors. Deleting a space
keeps the colors and work-type assignments.

## Work on an iPhone in landscape

Rotate your iPhone with system rotation lock off to show the sidebar beside the
conversation. Text size and Display Zoom can stay as set. Windows too narrow
for both keep one pane. Content keeps clear of the Dynamic Island and uses the
full width on the other side. Rotate back to
return to the phone layout. Terminal, Files, and Git remain in **Thread tools**.

## Open a surface on iPhone or iPad

Open a thread and tap **Open a surface** in the toolbar. On iPhone you can also swipe left from the right edge of the conversation. Swipe right from the left edge of the panel to return to your draft. The thread list stays to the left of the conversation.

On a wide iPad the panel opens beside the thread. Tap the toolbar button again to hide it. Narrow windows use a sheet. Use **+** in the panel to see the available tools, or switch directly between tabs. Files, Git, terminal and preview options depend on the thread, host and permissions.

Choose **+ → Device** to open a running device or start one on the connected machine. Choose **+ → Browser** and enter a URL to open a page on that machine. If the thread already has a device or browser tab, the corresponding option opens its live preview.

In **Subagents**, choose **Needs you** to find approval and input requests, or **Live** for active work. Tap an agent to open its thread. **Workflows** shows runs from connected environments. Use **Needs you** to review individual questions, check the evidence and confirm your answer.

## Settle, snooze, and archive

Use the thread menu. On web and desktop, `mod+z` undoes a change while the notice is visible.

- **Snooze** until a preset time, **Custom…** or **Indefinitely**. Work continues. Input requests, errors and messages can wake it early. Expand **Snoozed** in the sidebar and choose **Wake thread**. Edit presets in **Settings → Threads → Snooze options**.
- **Settle** keeps the thread searchable. Reopen from **Settled** or send a message. Idle terminals close and [settle actions](./t3-json.md) can run. Check [worktree cleanup](./project-settings.md#storage-cleanup) before leaving uncommitted work.
- **Archive** removes it from search and blocks messages, including scheduled tasks. Restore in **Settings → Archive**.

On web and desktop, drag from **Settle**, **Un-settle** or **Wake** across several rows. Press `Esc` to cancel.

![Dragging down from one thread's Settle button selects the threads below it; releasing settles all of them and the Settled count goes up](./images/drag-to-settle.webp)

## Link a pull request

Open PRs matching the branch link automatically. Right-click a PR link on web or desktop to link or unlink it. By default, seven idle days or a merged or closed PR can settle a thread. Other open linked PRs prevent PR-based settlement. Active work and pending input block automatic settlement.

Change the rules in **Settings → Threads** or choose the thread title → **Auto-settle behavior → Never**. See [PR watching](./source-control.md#linked-pull-requests-and-watching).

## Resume after a usage limit

Choose **Resume** in an empty composer after reset. If the provider gives a reset time, choose **Resume at reset** or **Snooze until reset**. Set defaults in **Settings → Threads**. Choose **Cancel auto-resume** to stop retries.

- **Delegated work** can wait up to five minutes for a known quota reset. For longer waits, the parent receives the limit and reset time. Settling or archiving the parent prevents automatic retries of its local subagents. A **Resume at reset** choice on the child still applies. Cancel a task you’ve replaced so it stays stopped.
- **Workflow steps** follow the workflow’s retry policy. You can still choose **Resume at reset** on a specific step.

## Side chats

On web or desktop send `/side <question>` or `/btw <question>`, or select reply text and choose **Ask in side chat**. The side chat shares the parent's folder, permissions and starting context. Find it under **Side chats** in thread details or above the mobile composer. Choose **Add to chat** to bring back results. Deleting or archiving the parent also affects its side chats.

![The right panel, highlighted, open beside a thread. Its + button opens a new tab: Browser, Terminal, Files, Diff, Pull request, Linked items, Device, or Side chat](./images/right-panel.webp)

Side chats and [subagents](./subagents.md) open beside the thread. Cmd/Ctrl-click to open in the main view. Change the default in **Settings → Chat**. For a separate desktop window enable **Settings → Labs → Thread pop-out windows** and choose **Pop out into window** from the thread menu.
