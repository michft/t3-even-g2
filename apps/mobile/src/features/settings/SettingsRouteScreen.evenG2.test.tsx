import { act, createContext, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { Children } = vi.hoisted(() => ({
  Children: ({ children }: { readonly children?: ReactNode }) => children,
}));

vi.mock("react-native", () => ({
  Platform: {
    OS: process.env.T3_MOBILE_TEST_PLATFORM === "android" ? "android" : "ios",
  },
  View: Children,
}));
vi.mock("@clerk/expo", () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: false }),
  useUser: () => ({ user: null }),
}));
vi.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: vi.fn() }),
  useNavigationState: () => null,
}));
vi.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ bottom: 0 }),
}));
vi.mock("../../components/ui/ScreenScrollView", () => ({ ScreenScrollView: Children }));
vi.mock("../../components/ui/EmptyState", () => ({ EmptyState: () => null }));
vi.mock("../../components/ui/Pane", () => ({ usePaneRole: () => "content" }));
vi.mock("../../native/native-layout-metrics", () => ({
  useNativeColumnLayoutMetrics: () => null,
}));
vi.mock("../cloud/publicConfig", () => ({ hasCloudPublicConfig: () => false }));
vi.mock("../layout/account-presentation", () => ({ openAccount: () => {} }));
vi.mock("../layout/adaptive-workspace-context", () => ({
  useAdaptiveWorkspaceLayout: () => ({ layout: { usesSplitView: false } }),
}));
vi.mock("../../state/presentation", async () => {
  const { Atom } = await import("effect/reactivity");
  return { mcpFailuresByEnvironmentAtom: Atom.make([]) };
});
vi.mock("../../state/use-remote-environment-registry", () => ({
  useSavedRemoteConnections: () => ({ savedConnectionsById: {} }),
}));
vi.mock("../layout/workspace/navigation-tab-order", () => ({
  overflowNavigationTabs: () => [],
}));
vi.mock("../layout/workspace/navigation-tabs", () => ({
  NAVIGATION_TAB_ICONS: {},
  WORKSPACE_TAB_LABELS: {},
  useNavigationTabOrder: () => [],
  useHiddenNavigationTabs: () => [],
}));
vi.mock("../layout/workspace/workspace-selection-store", () => ({
  currentWorkspaceSelections: () => ({}),
}));
vi.mock("../layout/workspace/workspace-tab-navigation", () => ({
  rememberedSettingsPage: () => null,
}));
vi.mock("../layout/workspace/useSelectWorkspaceTab", () => ({
  useSelectWorkspaceTab: () => vi.fn(),
}));
vi.mock("../layout/workspace/WorkspaceTabsContext", () => ({
  useWorkspaceTabControls: () => null,
  useWorkspaceTabsSelector: () => "",
}));
vi.mock("./components/SettingsRow", () => ({
  SettingsRow: ({ label }: { readonly label: string }) => <div data-settings-row={label} />,
}));
vi.mock("./components/SettingsSection", () => ({
  SettingsSidebarContext: createContext<{ readonly selected: string | null } | null>(null),
  SettingsSection: ({
    title,
    children,
  }: {
    readonly title?: string;
    readonly children?: ReactNode;
  }) => <section data-settings-section={title ?? ""}>{children}</section>,
}));
vi.mock("./components/SettingsScreen", () => ({ SettingsScreen: Children }));
vi.mock("./components/SettingsEnvironmentFilterHeader", () => ({
  useSettingsEnvironmentMenu: () => null,
}));
vi.mock("./settings-environment-filter", () => ({
  useSettingsEnvironmentFilter: () => ({
    selectedTargets: [],
    projectGroups: [],
    selectedProjectKey: null,
  }),
}));
vi.mock("./useHiddenSettings", () => ({
  useHiddenSettingsState: () => ({ hiddenSettingsUnlocked: false, foldBackgroundUpdates: false }),
  useOpenHiddenSettings: () => () => false,
}));
vi.mock("./settings-search", () => ({
  filterSettingsSections: <T,>(sections: T) => sections,
}));
vi.mock("../even-g2/EvenG2SettingsRows", () => ({
  EvenG2SettingsRows: () => <div data-testid="even-g2-settings-rows">G2 + R1</div>,
}));

import { WorkspaceSettingsList } from "./SettingsRouteScreen";

const isAndroid = process.env.T3_MOBILE_TEST_PLATFORM === "android";

let container: HTMLDivElement;
let root: Root;

/** Mount the Settings list into a fresh DOM root for platform rendering assertions. */
function renderWorkspaceSettingsList() {
  act(() => {
    root.render(<WorkspaceSettingsList />);
  });
}

describe("SettingsRouteScreen Even G2 section", () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it("renders the Even G2 settings section alongside Voice on iOS only", () => {
    renderWorkspaceSettingsList();

    expect(container.querySelector('[data-settings-row="Voice"]')).not.toBeNull();
    const g2Section = container.querySelector('[data-settings-section="Even G2"]');
    if (isAndroid) {
      expect(g2Section).toBeNull();
    } else {
      expect(g2Section).not.toBeNull();
      expect(g2Section?.querySelector('[data-testid="even-g2-settings-rows"]')).not.toBeNull();
    }
  });
});
