import { msg } from "gt-react-native";
import type { AppSymbolName } from "../../components/ui/AppSymbol";
import type { MessageResolver } from "../../i18n/messages";
import { PullRequestGlyph } from "../pull-requests/pullRequestGlyphs";

/** Thread tools that can stay open inside the native inspector. */
export type ThreadSurface = "surfaces" | "agents" | "workflows" | "files" | "git";

/** Available routes and inline tools for the current thread. */
export interface SurfaceActions {
  readonly select: (surface: ThreadSurface) => void;
  readonly files: boolean;
  readonly git: boolean;
  readonly device?: () => void;
  readonly browser?: () => void;
  readonly review?: () => void;
  readonly terminal?: () => void;
  readonly pullRequests?: () => void;
  readonly sideChats?: () => void;
}

/** Only full-screen routes need to wait for sheet dismissal. */
export function threadSurfaces(
  props: SurfaceActions,
  close: ((then?: () => void) => void) | null,
  resolve: MessageResolver,
) {
  const tabs: { key: ThreadSurface; label: string; icon: AppSymbolName }[] = [
    { key: "agents", label: resolve(msg("Subagents")), icon: "robot" },
    {
      key: "workflows",
      label: resolve(msg("Workflows")),
      icon: "point.3.connected.trianglepath.dotted",
    },
  ];
  if (props.files) tabs.push({ key: "files", label: resolve(msg("Files")), icon: "folder" });
  if (props.git)
    tabs.push({
      key: "git",
      label: resolve(msg("Git and changes")),
      icon: "arrow.triangle.branch",
    });
  const more = { key: "surfaces", label: resolve(msg("Open a surface")), icon: "plus" } as const;
  const actions: { label: string; icon: AppSymbolName; open: () => void }[] = tabs.map((tab) => ({
    ...tab,
    open: () => props.select(tab.key),
  }));
  function addAction(label: string, icon: AppSymbolName, open?: () => void) {
    if (open) actions.push({ label, icon, open: () => (close ? close(open) : open()) });
  }
  addAction(resolve(msg("Review changes")), "file.diff", props.review);
  addAction(resolve(msg("Device")), "iphone", props.device);
  addAction(resolve(msg("Browser")), "globe", props.browser);
  addAction(resolve(msg("Terminal")), "terminal", props.terminal);
  addAction(resolve(msg("Pull requests")), PullRequestGlyph.pullRequest, props.pullRequests);
  addAction(resolve(msg("Side chats")), "bubble.left.and.bubble.right", props.sideChats);
  return { tabs, more, actions };
}
