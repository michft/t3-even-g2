/** Add cross-package callers that sibling test discovery cannot see. */
export function forkInteractionTests(files: ReadonlyArray<string>): string[] {
  const paths = files.filter((file) => !file.endsWith(".md"));
  const tests: string[] = [];
  if (paths.some((file) => /even-?g2|threadFeed|thread-surfaces|work-log\//i.test(file))) {
    tests.push(
      "apps/mobile/src/features/even-g2/evenG2ThreadBridge.logic.test.ts",
      "packages/client-runtime/src/work-log/threadFeed.test.ts",
    );
  }
  if (
    paths.some((file) => /sidebar|thread-list|HomeScreen|environmentColor|mobileTheme/i.test(file))
  ) {
    tests.push(
      "packages/client-runtime/src/state/sidebarSpaces.test.ts",
      "apps/mobile/src/features/threads/thread-list-v2-row-appearance.test.ts",
      "packages/shared/src/environmentColor.test.ts",
    );
  }
  if (
    paths.some((file) =>
      /pendingUserInput|userInput|composer|RequestCards|threadRequests|ChatView|question-attachments/i.test(
        file,
      ),
    )
  ) {
    tests.push(
      "packages/client-runtime/src/state/pendingUserInput.test.ts",
      "apps/web/src/pendingUserInput.test.ts",
      "apps/mobile/src/features/threads/use-question-attachments.test.ts",
    );
  }
  if (
    paths.some((file) => /serverSettings|contracts\/src\/settings|SettingsRouteScreen/i.test(file))
  ) {
    tests.push(
      "packages/contracts/src/settings.test.ts",
      "apps/mobile/src/features/settings/SettingsRouteScreen.evenG2.test.tsx",
    );
  }
  return tests;
}
