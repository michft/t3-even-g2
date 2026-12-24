import { describe, expect, it } from "vite-plus/test";
import {
  deriveWorkflowGroups,
  projectedSubagentsToRuntime,
} from "@t3tools/client-runtime/state/subagentRuntime";
import { deriveThreadSubagentsOverview } from "@t3tools/client-runtime/state/thread-subagents";
import { RuntimeRequestId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { OrchestrationV2SubagentWorkflow } from "@t3tools/contracts/orchestrationV2";
import * as DateTime from "effect/DateTime";

import { makeRawThreadShell } from "../../test-fixtures";
import {
  agentRequestLabel,
  filterAgentOverview,
  resolveSubagentRowPresentation,
  workflowRail,
} from "./threadAgentsPresentation";

const base = {
  title: null,
  prompt: "Audit the timestamps",
  status: "running" as const,
  result: null,
  childThreadId: "thread-child" as never,
};

describe("resolveSubagentRowPresentation", () => {
  it("leads with the result once the agent has settled", () => {
    const row = resolveSubagentRowPresentation({
      ...base,
      status: "completed",
      progress: "Reading files",
      result: "Found two\n  problems",
    });

    expect(row.detail).toBe("Found two problems");
    expect(row.tone).toBe("completed");
    expect(row.statusLabel).toBe("Completed");
  });
});

type WorkflowAgent = OrchestrationV2SubagentWorkflow["agents"][number];

const workflowGroupOf = (
  agents: ReadonlyArray<WorkflowAgent>,
  status: "running" | "completed" = "running",
) =>
  deriveWorkflowGroups(
    projectedSubagentsToRuntime([
      {
        id: "workflow",
        title: "Mobile Stop review",
        prompt: "",
        model: null,
        status,
        result: null,
        startedAt: DateTime.makeUnsafe("2026-08-01T10:00:00.000Z"),
        completedAt: null,
        updatedAt: DateTime.makeUnsafe("2026-08-01T10:00:05.000Z"),
        workflow: {
          phases: [
            { index: 0, title: "Inspect" },
            { index: 1, title: "Verify" },
            { index: 2, title: "Report" },
          ],
          agents,
        },
      },
    ]),
  )[0]!;

const agent = (
  index: number,
  phaseIndex: number | undefined,
  state: WorkflowAgent["state"],
  overrides: Partial<WorkflowAgent> = {},
): WorkflowAgent => ({
  index,
  label: `agent ${index}`,
  state,
  ...(phaseIndex === undefined ? {} : { phaseIndex }),
  ...overrides,
});

describe("workflowRail", () => {
  it("keeps declared phases without agents and gives unphased agents a stop", () => {
    const rail = workflowRail(
      workflowGroupOf([
        agent(1, 0, "completed"),
        agent(2, 1, "running"),
        agent(3, undefined, "queued"),
      ]),
    );

    expect(rail.map((item) => [item.title, item.tone, item.members.length])).toEqual([
      ["Inspect", "completed", 1],
      ["Verify", "working", 1],
      ["Report", "queued", 0],
      ["Other", "queued", 1],
    ]);
  });
});

describe("filterAgentOverview", () => {
  it("keeps a blocked descendant's path, without stale or provider-owned sibling requests", () => {
    const root = ThreadId.make("root");
    const parent = makeRawThreadShell({
      id: ThreadId.make("parent"),
      lineage: { rootThreadId: root, parentThreadId: root, relationshipToParent: "subagent" },
      status: "completed",
    });
    const child = makeRawThreadShell({
      id: ThreadId.make("child"),
      lineage: { ...parent.lineage, parentThreadId: parent.id },
      status: "running",
      pendingRuntimeRequest: {
        id: RuntimeRequestId.make("request"),
        kind: "command",
        createdAt: parent.createdAt,
      },
    });
    expect(agentRequestLabel(child)).toBe("Needs approval");
    expect(
      agentRequestLabel({
        ...child,
        pendingRuntimeRequest: { ...child.pendingRuntimeRequest!, kind: "user_input" },
      }),
    ).toBe("Needs your input");
    const shells = [
      parent,
      child,
      makeRawThreadShell({ ...child, id: ThreadId.make("stale"), status: "completed" }),
      makeRawThreadShell({ ...child, id: ThreadId.make("native"), creationSource: "provider" }),
    ];
    const overview = deriveThreadSubagentsOverview({
      currentThreadId: root,
      projection: null,
      shells,
    });
    expect(
      filterAgentOverview(overview, shells, "needs").rows.map((row) => row.childThreadId),
    ).toEqual([parent.id, child.id]);
    expect(
      filterAgentOverview(overview, shells, "live").rows.map((row) => row.childThreadId),
    ).toEqual([parent.id, child.id, ThreadId.make("native")]);
    expect(filterAgentOverview(overview, shells, "all").rows).toHaveLength(4);
  });

  it("retains only the workflow phase and member with a pending request", () => {
    const root = ThreadId.make("root");
    const member = makeRawThreadShell({
      id: ThreadId.make("member"),
      lineage: { rootThreadId: root, parentThreadId: root, relationshipToParent: "subagent" },
      status: "running",
      pendingRuntimeRequest: {
        id: RuntimeRequestId.make("question"),
        kind: "user_input",
        createdAt: DateTime.makeUnsafe("2026-08-01T10:00:00.000Z"),
      },
    });
    const overview = deriveThreadSubagentsOverview({
      currentThreadId: root,
      projection: null,
      shells: [member],
    });
    const workflowGroup = workflowGroupOf([
      agent(1, 0, "completed"),
      agent(2, 1, "running", { childThreadId: member.id }),
      agent(3, undefined, "running"),
    ]);
    const rows = [{ ...overview.rows[0]!, childShell: null, childThreadId: null, workflowGroup }];
    const filtered = filterAgentOverview({ ...overview, rows }, [member], "needs");
    expect(workflowRail(filtered.rows[0]!.workflowGroup!).map((item) => item.title)).toEqual([
      "Verify",
    ]);
  });
});
