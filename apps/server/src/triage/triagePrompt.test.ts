// oxlint-disable effecttsgo/node-builtin-import -- reads the repository playbook synchronously to compare it with the bundled copy
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

import { assert, it } from "@effect/vitest";

import { TRIAGE_PLAYBOOK } from "./triagePrompt.ts";

it("stays byte-identical to .github/triage/PLAYBOOK.md", () => {
  // Older releases fetch the repository playbook.
  const canonicalPath = NodePath.join(
    import.meta.dirname,
    "../../../../.github/triage/PLAYBOOK.md",
  );
  assert.equal(TRIAGE_PLAYBOOK, NodeFS.readFileSync(canonicalPath, "utf8"));
});
it("keeps playbook refresh, source acquisition and reporting in the fork", () => {
  assert.include(
    TRIAGE_PLAYBOOK,
    "https://raw.githubusercontent.com/michft/t3-even-g2/main/.github/triage/PLAYBOOK.md",
  );
  assert.include(TRIAGE_PLAYBOOK, "https://github.com/michft/t3-even-g2");
  assert.include(TRIAGE_PLAYBOOK, "--repo michft/t3-even-g2");
  assert.include(TRIAGE_PLAYBOOK, "https://github.com/michft/t3-even-g2/issues/new");
  assert.notInclude(TRIAGE_PLAYBOOK, "https://github.com/pingdotgg/t3code/issues/new");
});
