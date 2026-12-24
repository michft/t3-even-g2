import { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { type WorkflowQuestion, type WorkflowRun } from "@t3tools/contracts/workflow";
import { describe, expect, it } from "vite-plus/test";

import { workflowQueue } from "./workflow-queue";

const run: WorkflowRun = {
  runId: "sync",
  workflow: "release",
  version: 1,
  title: "Sync main",
  status: "waiting",
  detail: null,
  result: null,
  pauses: 0,
  retired: false,
  resumesAt: null,
  parentRunId: null,
  parentStep: null,
  startedAt: "2026-12-18T08:00:00Z",
  updatedAt: "2026-12-18T08:00:00Z",
  endedAt: null,
  tags: ["iOS"],
};
const ask: WorkflowQuestion = {
  runId: run.runId,
  name: "approve",
  kind: "approval",
  request: { title: "Deploy?", data: { body: "Tests passed" } },
  askedAt: "2026-12-18T10:00:00Z",
  thread: null,
};
function section(label: string, questions: readonly WorkflowQuestion[]) {
  return {
    environment: { environmentId: EnvironmentId.make(label), label },
    snapshot: {
      workflows: [
        {
          name: "release",
          version: 1,
          triggers: [],
          asks: [{ kind: "approval", label: "Approval" }],
        },
      ],
      runs: [run, { ...run, runId: "child", parentRunId: run.runId, status: "paused" as const }],
      questions,
    },
  };
}
const filters = { search: "", newest: false, kind: null, answered: new Set<string>() };
describe("workflowQueue", () => {
  it("lists individual questions in global time order and keeps a paused child reachable", () => {
    const hosts = [
      section("Mac", [
        ask,
        { ...ask, name: "review", kind: "unknown", askedAt: "2026-12-18T11:00:00Z" },
      ]),
      section("Linux", [{ ...ask, askedAt: "2026-12-18T09:00:00Z" }]),
    ];
    const queue = workflowQueue(hosts, filters);
    expect(queue.questions.map((row) => [row.environment.label, row.question.name])).toEqual([
      ["Linux", "approve"],
      ["Mac", "approve"],
      ["Mac", "review"],
    ]);
    expect(queue.paused.flatMap((row) => row.nodes.map((node) => node.run.runId))).toEqual([
      "child",
      "child",
    ]);
    expect(workflowQueue(hosts, { ...filters, newest: true }).questions).toEqual(
      [...queue.questions].reverse(),
    );
    const narrowed = workflowQueue(hosts, {
      ...filters,
      kind: "approval",
      search: "mac IOS passed",
    });
    expect(narrowed.questions).toEqual([queue.questions[1]]);
    expect(narrowed.paused).toEqual([]);
    expect(workflowQueue(hosts, { ...filters, kind: "" }).questions).toEqual([queue.questions[2]]);
  });
  it("never hides another host's question or a retry of a previously answered step", () => {
    const original = section("Mac", [ask]);
    const [item] = workflowQueue([original], filters).questions;
    if (!item) throw new Error("Missing initial question");
    const answered = new Set([item.key]);
    const other = section("Linux", [ask]);
    expect(
      workflowQueue([original, other], { ...filters, answered }).questions.map(
        (row) => row.environment.label,
      ),
    ).toEqual(["Linux"]);
    const retry = section("Mac", [{ ...ask, askedAt: "2026-12-18T11:00:00Z" }]);
    const updated = workflowQueue([retry], { ...filters, answered }).questions;
    expect(updated).toHaveLength(1);
    expect(updated[0]?.key).not.toBe(item.key);
  });
});
