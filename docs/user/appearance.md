# Appearance and themes

Customize T3 Code's theme, light/dark appearance, math rendering, motion, and custom CSS. Appearance settings are saved per device or browser.

## Switch themes and appearance

- **Web and desktop**: Open **Settings → Appearance** to choose a theme and light, dark, or system mode. Select the light or dark preview on a theme card to pair different themes with each mode.
  - Open theme picker from anywhere: `Cmd+Option+A` (macOS) or `Ctrl+Alt+A` (Windows/Linux), or **Change theme** in the command palette.
  - Cycle System / Light / Dark: `Cmd+Option+Shift+A` (macOS) or `Ctrl+Alt+Shift+A` (Windows/Linux), or **Change appearance** in the command palette.
- **Mobile**: Open **Settings → Appearance**. Mobile uses its own app theme
  and text, code, and terminal preferences. Thread origin colors use the
  server default described below.
  - On Android 12+, **Material You** pulls colors from your wallpaper (configurable separately for light and dark), and **Material You Layout** controls Material You shapes and spacing independently of the theme.

To replace the desktop interface with your own build or try live edits, see [Custom frontends on desktop](./custom-frontends.md).

## Thread details

On iPhone, iPad and Android, open **Settings → Appearance → Thread details**.
You can also open **Thread rows** directly in Settings. On web and desktop,
open **Settings → Appearance → Sidebar thread rows**.

By default, mobile shows the title and time on one line, with the project
folder and computer below. In **Snoozed**, the time counts down until the
thread wakes. If the title is too long, choose **Thread title** → **Wrap to
two lines** to see more of it.

For example, a thread in `~/src/even-g2` on `Studio Mac` shows **even-g2**
and **Studio Mac** even when you have only one connected computer. The folder
comes from the project root. A custom project name can differ from that folder.

Use the switches under the preview to choose what to show. Turn on
**Location above title** to scan by location or **Separate lines** for long
names. You can hide the project icon, PR number or provider icon independently.
The samples update as you change the switches. Changes apply to this device
and use the same layout as the detailed editor below.

Existing custom layouts stay in place. On mobile, choose **Reset to default**
to restore the title-first layout with both labels and no project icon.

## Thread origin colors

On mobile, including iPad and the G2 iPhone client, each thread uses its server's
default theme for its origin color. Set that default with the CLI on the server:

```sh
t3 theme set grove
```

Built-in themes work immediately. Published custom themes use their canvas color;
updates to that palette update the thread color too. Threads use the theme's
matching light/dark variant for the mobile app's current appearance, falling back
to its base palette when that variant is unavailable. No phone-side
color mapping or fork-specific server changes are needed. A missing default or
unavailable palette uses the ordinary background. `t3 theme clear` removes the
origin color. See [Environment themes](#environment-themes) for publishing a palette
and [CLI installation](./install.md#command-line) if `t3` is not installed.

On this fork's web and desktop clients, the host desktop's current background
still supplies the origin color. Choose its theme under **Settings → Appearance**;
changing that local selection alone does not change the mobile origin color.
The color indicates thread origin, not activity, permissions, or safety.

Under **Settings → Appearance → Thread origin color**, choose **Tint** (default),
**Solid**, or **Off**. This device-local display choice applies to every server.
Tint preserves your theme with a light color wash; Solid uses the origin
color with readable text. Thread list rows and conversations show their host's
color; headers, the composer, and the surrounding sidebar retain your theme.

On iPhone and iPad, thread rows show the server theme's accent on the left
and a repository color on the right. In **Tint** mode, each color fades across
its side of the row. Under **Settings → Appearance**, adjust **Left tint** and
**Right tint** independently; zero removes that wash while keeping its tab.
Selection and activity indicators remain separate from repository colors.

Long-press a thread and choose **More → Repository color**, or open its thread
settings and use **Options → Repository color**. The choice applies to every thread and
branch in that repository. **Automatic** gives it a stable palette color;
choose another color or **None** to hide its right tab and tint. Colors span
red, orange, yellow, green, cyan, blue, purple, pink, and grey.

A known repository shares its color across clones and connected servers on this
device; a fork uses its own repository identity, independently of its upstream.
When a server cannot identify the repository, its project has a separate local
color. The left tab always identifies the server. Choices and tint strengths
are saved on this device; iPhone and iPad overrides do not sync or change the
server. Previously saved individual-thread highlights are retained for older
clients, but do not override the repository color.

## Composer context

Git-backed projects show branch and worktree controls below the composer before the first message. Turn on **Settings → Appearance → Composer context** (web and desktop) to keep those controls visible after the thread starts.

## Math

Turn on **Settings → Appearance → Render math** (per device) to render LaTeX in agent replies and Markdown previews on web, desktop, and mobile.

- Supports `$…$`, `$$…$$`, `\(…\)`, `\[…\]`, and fenced `math` blocks outside of code.
- Currency like `$5 and $10` stays plain text; use `\$` to escape other literal dollar signs.
- Copying a formula or exporting a table preserves the raw TeX. The composer and sent prompts do not typeset math.

## Motion

Sidebars, the right panel, and the terminal drawer open immediately by default. Adjust **Settings → Appearance → Panel animations** (0–400 ms) to enable transitions, unless OS reduced motion is enabled.

## Custom themes

On web and desktop, choose **Create theme** in **Settings → Appearance** to edit a palette, import a T3 Code or VS Code theme, or export your theme as JSON. An imported VS Code theme also colors code with its syntax colors.

### Custom CSS

Open **Custom CSS** in the theme editor for styling beyond palette colors. Custom CSS is saved with the theme and included in exports.

- Use `.dark` or `:root:not(.dark)` to target one appearance.
- Target `data-slot` and other `data-` attributes (such as `[data-chat-header]` or `[data-slot="button"]`) rather than class names, which change between releases.
- External resource loading (`@import`, `image-set()`, and non-`data:`/`#id` `url()`) is blocked for security. Use a [background image](#background-image) for full-size images.
- **Recovery**: If custom CSS hides something you need, run `t3 theme set t3-chat` on the server or press `Cmd+Option+A` / `Ctrl+Alt+A` to switch themes.

### Ask an agent

An agent running on the same machine as the server in **Full access** mode can restyle T3 Code for you (for example, "give T3 Code a solarized theme"). It publishes an [environment theme](#environment-themes) and switches connected web and desktop clients to it. Ask the agent to switch back to a built-in theme to undo. It can also arrange thread rows in the sidebar and the mobile thread list (for example, "put the branch on the top line and hide the project name"). Each device applies the layout once; your own later edits in **Settings → Appearance** (mobile: **Settings → Thread rows**) win.

## Environment themes

Environment themes come from the server serving your web app or the desktop app's local environment (or local [background service](./background-service.md) when the built-in local environment is off). Hosted `app.t3.codes` and remote connections do not apply them.

Select a published theme in **Settings → Appearance** to track server updates, or **Duplicate** it for an independent editable copy.

Manage the server default from the CLI:

```bash
t3 theme set nightfall   # Set default and switch connected/reconnecting clients once
t3 theme clear           # Remove the default without changing current client themes
t3 theme show            # List the default and all published themes
```

### Publish a theme

Save an exported theme JSON into `~/.t3/userdata/themes/` on the server (or `themes/` under your custom state directory). The filename sets the theme ID (e.g. `nightfall.json` → `t3 theme set nightfall`). Avoid reserved IDs (`system`, `light`, `dark`, or built-in theme IDs).

You can also use a minimal palette format—T3 Code generates the remaining tokens:

```json
{
  "name": "Nightfall",
  "appearance": "dark",
  "canvas": "#1a1b26",
  "accent": "#7aa2f7",
  "colors": {
    "terminalSelection": "#292e42",
    "error": "#f7768e"
  }
}
```

Include an optional `css` string for [custom CSS](#custom-css). Write updates atomically (temp file + rename) so clients never read a partial file.

### Background image

Place a JPEG, PNG, or WebP file (up to 16 MB) next to a published theme file with the same base name (e.g. `nightfall.jpg` beside `nightfall.json`), or ask an agent to set one. Reference it in the theme's CSS:

```css
[data-workspace-area="conversation"] {
  background: var(--theme-background-image) center / cover no-repeat;
}
```

Delete the image file to remove it.
