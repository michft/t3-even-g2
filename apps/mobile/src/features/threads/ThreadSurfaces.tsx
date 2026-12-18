import { useGT, useMessages } from "gt-react-native";
import { use, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppBar } from "../../components/ui/AppBar";
import { SymbolView } from "../../components/ui/AppSymbol";
import { AppText as Text } from "../../components/ui/AppText";
import { ScreenScrollView } from "../../components/ui/ScreenScrollView";
import { cn } from "../../lib/cn";
import { InspectorSheetContext } from "../layout/workspace-inspector-sheet";
import { WorkflowsScreen } from "../workflows/WorkflowsScreen";
import { useWorkspacePaneState } from "../layout/AdaptiveWorkspaceLayout";

import { threadSurfaces, type ThreadSurface, type SurfaceActions } from "./thread-surfaces";

/** Switch inline tools or dismiss the phone panel before pushing a full-screen tool. */
export function ThreadSurfaces(
  props: SurfaceActions & {
    readonly active: ThreadSurface;
    readonly children?: ReactNode;
  },
) {
  const resolve = useMessages();
  const insets = useSafeAreaInsets();
  const close = use(InspectorSheetContext);
  const { tabs, more, actions } = threadSurfaces(props, close, resolve);
  return (
    <>
      <View className="flex-1">
        {props.active === "surfaces" ? (
          <>
            <AppBar title={more.label} />
            <ScreenScrollView
              contentInsetAdjustmentBehavior="automatic"
              contentContainerClassName="gap-1 p-3"
            >
              {actions.map((action) => (
                <Pressable
                  key={action.label}
                  accessibilityRole="button"
                  onPress={action.open}
                  className="min-h-14 flex-row items-center gap-4 rounded-xl bg-subtle px-4 active:bg-subtle-strong"
                >
                  <SymbolView name={action.icon} size={20} tintColorClassName="accent-primary" />
                  <Text className="flex-1 text-base text-foreground">{action.label}</Text>
                  <SymbolView
                    name="chevron.right"
                    size={12}
                    tintColorClassName="accent-icon-muted"
                  />
                </Pressable>
              ))}
            </ScreenScrollView>
          </>
        ) : (
          props.children
        )}
      </View>
      <View
        className="flex-row border-t border-border bg-background px-2"
        style={{ paddingBottom: insets.bottom }}
      >
        {[...tabs, more].map((tab) => (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: tab.key === props.active }}
            onPress={() => props.select(tab.key)}
            className="min-h-12 flex-1 items-center justify-center"
          >
            <View
              className={cn("rounded-full px-4 py-2", tab.key === props.active && "bg-primary/15")}
            >
              <SymbolView
                name={tab.icon}
                size={19}
                tintColorClassName={
                  tab.key === props.active ? "accent-primary" : "accent-icon-muted"
                }
              />
            </View>
          </Pressable>
        ))}
      </View>
    </>
  );
}

/** Subscribe to workflow runs only while this inspector is visible. */
export function WorkflowsInspector(props: { readonly active: boolean }) {
  const gt = useGT();
  const { panes } = useWorkspacePaneState();
  const close = use(InspectorSheetContext);
  if (!props.active || !(close || panes.auxiliaryPaneVisible)) return null;
  return (
    <>
      <AppBar title={gt`Workflows`} />
      <WorkflowsScreen />
    </>
  );
}
