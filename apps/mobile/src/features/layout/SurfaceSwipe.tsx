import type { ReactNode } from "react";
import { Platform, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useDeviceType } from "../../native/native-layout-metrics";

/** Keep horizontal gestures inside the feed available except at the outer navigation edge. */
export function SurfaceSwipe(props: {
  readonly children: ReactNode;
  readonly onSwipe?: () => void;
  readonly back?: boolean;
}) {
  const phone = useDeviceType() === "phone";
  if (Platform.OS !== "ios" || !phone) return props.children;
  // oxlint-disable-next-line react/capitalized-calls -- Gesture.Pan is a gesture factory.
  const gesture = Gesture.Pan()
    .enabled(props.onSwipe !== undefined)
    .hitSlop(props.back ? { left: 0, width: 56 } : { right: 0, width: 56 })
    .activeOffsetX(props.back ? 32 : -32)
    .failOffsetX(props.back ? -12 : 12)
    .failOffsetY([-16, 16])
    .runOnJS(true)
    .onEnd((event) => {
      if ((props.back ? event.translationX : -event.translationX) >= 40) props.onSwipe?.();
    });
  return (
    <GestureDetector gesture={gesture}>
      <View className="flex-1" collapsable={false}>
        {props.children}
      </View>
    </GestureDetector>
  );
}
