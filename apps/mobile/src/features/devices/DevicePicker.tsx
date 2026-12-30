import { deviceDiscoveryNotices, groupDevices } from "@t3tools/client-runtime/state/device";
import { atomCommandFailureMessage } from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { DeviceServiceState, DeviceSummary } from "@t3tools/contracts/device";
import { useGT, useMessages } from "gt-react-native";
import { useEffect, useEffectEvent, useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppActivityIndicator } from "../../components/ui/AppActivityIndicator";
import { AppText } from "../../components/ui/AppText";
import { ListRow } from "../../components/ui/ListRow";
import { ListSection } from "../../components/ui/ListSection";
import { ControlPill } from "../../components/ui/ControlPill";
import { deviceEnvironment } from "../../state/device";
import { useAtomCommand } from "../../state/use-atom-command";

/** The surface has no stream yet. Opening a device publishes the session to its parent. */
export function DevicePicker({
  environmentId,
  threadId,
  state,
  onClose,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly state: DeviceServiceState;
  readonly onClose: () => void;
}) {
  const gt = useGT();
  const resolve = useMessages();
  const list = useAtomCommand(deviceEnvironment.list, { reportFailure: false });
  const open = useAtomCommand(deviceEnvironment.open, { reportFailure: false });
  const [refreshing, setRefreshing] = useState(true);
  const [pending, setPending] = useState<DeviceSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refresh = (target: EnvironmentId) =>
    list({ environmentId: target, input: {} }).then((result) => {
      if (result._tag === "Failure") setError(atomCommandFailureMessage(result, resolve));
      setRefreshing(false);
    });
  const probe = useEffectEvent(refresh);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- probe the host on entry to discover devices, including remote hosts
  useEffect(() => {
    void probe(environmentId);
  }, [environmentId]);

  const select = async (device: DeviceSummary) => {
    setPending(device);
    setError(null);
    const result = await open({
      environmentId,
      input: { threadId, hostId: device.hostId, deviceId: device.id, platform: device.platform },
    });
    if (result._tag === "Failure") setError(atomCommandFailureMessage(result, resolve));
    setPending(null);
  };
  const groups = groupDevices(state.devices);
  const notices = deviceDiscoveryNotices(state, resolve);
  return (
    <SafeAreaView className="flex-1 bg-sheet">
      <View className="flex-row items-center gap-3 px-4 py-3">
        <ControlPill icon="xmark" accessibilityLabel={gt`Close device preview`} onPress={onClose} />
        <AppText className="flex-1 text-center text-base font-t3-bold text-foreground">{gt({
          context: "screen title",
        })`Devices`}</AppText>
        <ControlPill
          icon="arrow.clockwise"
          accessibilityLabel={gt`Refresh`}
          disabled={pending !== null || refreshing}
          onPress={() => {
            setRefreshing(true);
            setError(null);
            void refresh(environmentId);
          }}
        />
      </View>
      <ScrollView contentContainerClassName="w-full max-w-2xl self-center gap-5 p-4">
        {error ? (
          <AppText selectable className="text-danger-foreground">
            {error}
          </AppText>
        ) : null}
        {notices.map(({ id, label, detail }) => (
          <View key={id} className="gap-1">
            <AppText className="font-t3-medium text-foreground">{label}</AppText>
            <AppText selectable className="text-foreground-muted">
              {detail}
            </AppText>
          </View>
        ))}
        {groups.length === 0 && !error && notices.length === 0 ? (
          refreshing ? (
            <AppActivityIndicator />
          ) : (
            <AppText className="text-center text-foreground-muted">{gt`No simulators or emulators were found on this environment.`}</AppText>
          )
        ) : null}
        {groups.map(({ kind, devices }) => (
          <ListSection
            key={kind}
            separated
            title={
              kind === "running"
                ? gt({ context: "device state" })`Running`
                : kind === "ios"
                  ? "iOS"
                  : "Android"
            }
          >
            {devices.map((device) => (
              <ListRow
                key={JSON.stringify([device.hostId, device.id])}
                label={device.name}
                description={[
                  device.version,
                  state.hosts.find((host) => host.id === device.hostId)?.label,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                detail={
                  device.booted ? gt({ context: "verb, opens a running device" })`Open` : gt`Start`
                }
                disabled={pending !== null}
                leading={
                  pending?.hostId === device.hostId && pending.id === device.id ? (
                    <AppActivityIndicator />
                  ) : undefined
                }
                onPress={() => void select(device)}
              />
            ))}
          </ListSection>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
