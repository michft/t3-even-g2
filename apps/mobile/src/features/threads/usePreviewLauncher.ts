import { useEffect } from "react";

/** The + menu can start a preview. A shortcut to a vanished live preview should dismiss. */
export function usePreviewLauncher({
  fromSurfaces,
  focused,
  empty,
  onClose,
}: {
  readonly fromSurfaces: boolean | undefined;
  readonly focused: boolean;
  readonly empty: boolean;
  readonly onClose: () => void;
}) {
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- dismiss the focused preview route through the native navigator
  useEffect(() => {
    if (focused && empty && !fromSurfaces) onClose();
  }, [focused, empty, fromSurfaces, onClose]);
  return fromSurfaces === true && empty;
}
