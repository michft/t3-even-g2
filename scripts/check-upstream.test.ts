import { expect, it } from "vite-plus/test";
import { localChanges, smokeTests } from "./check-upstream.ts";

it("keeps either side of conflicts and new resolutions, ignoring one-sided history", () => {
  const local = localChanges(
    new Set(["fork-only", "ours", "theirs", "both"]),
    new Set(["upstream-only", "ours", "theirs", "both"]),
    new Set(["upstream-only", "theirs", "both", "resolution"]),
    new Set(["fork-only", "ours", "both", "resolution"]),
  );
  expect(local).toEqual(["both", "ours", "resolution", "theirs"]);
});

it("limits Nightly to unit tests in the local area and its cross-client consumers", () => {
  const tests = smokeTests(
    ["apps/web/src/pendingUserInput.ts", "apps/server/src/new.test.ts"],
    [
      "apps/web/src/pendingUserInput.test.ts",
      "apps/web/src/pendingUserInput.browser.test.tsx",
      "apps/server/src/new.test.ts",
      "apps/server/src/unrelated.test.ts",
    ],
  );
  expect(tests).toEqual([
    "apps/mobile/src/features/threads/use-question-attachments.test.ts",
    "apps/server/src/new.test.ts",
    "apps/web/src/pendingUserInput.test.ts",
    "packages/client-runtime/src/state/pendingUserInput.test.ts",
  ]);
  expect(smokeTests([], ["apps/server/src/unrelated.test.ts"])).toEqual([]);
});
