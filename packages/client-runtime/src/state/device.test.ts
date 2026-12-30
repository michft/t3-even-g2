import { expect, it } from "vite-plus/test";

import { deviceDiscoveryNotices } from "./device.ts";

const hosts = [
  { id: "local", kind: "local", label: "This machine" },
  { id: "mac", kind: "ssh", label: "Build Mac" },
  { id: "lab", kind: "ssh", label: "Lab" },
] as const;

it("keeps failed remote hosts visible even when local discovery succeeds", () => {
  expect(
    deviceDiscoveryNotices({
      hosts,
      hostStatuses: {
        local: { status: "ready" },
        mac: { status: "failed", detail: "SSH timed out" },
        lab: { status: "failed" },
      },
    }),
  ).toEqual([
    { id: "mac", label: "Build Mac", detail: "SSH timed out" },
    { id: "lab", label: "Lab", detail: "Failed" },
  ]);
});

it("uses the legacy local detail once and clears notices after recovery", () => {
  expect(deviceDiscoveryNotices({ hosts, hostStatuses: {}, hostStatusDetail: "Starting" })).toEqual(
    [{ id: "local", label: "This machine", detail: "Starting" }],
  );
  expect(deviceDiscoveryNotices({ hosts, hostStatuses: { mac: { status: "ready" } } })).toEqual([]);
});
