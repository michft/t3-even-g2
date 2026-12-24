import {
  listedWorkflowRuns,
  readWorkflowQuestion,
  workflowQuestionKinds,
  workflowRunAsksKind,
} from "@t3tools/client-runtime/workflows";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { WorkflowQuestion, WorkflowRunsSnapshot } from "@t3tools/contracts/workflow";

/** Keep the selection and answer scoped to one occurrence of a step on one host. */
function questionKey(environmentId: EnvironmentId, question: WorkflowQuestion) {
  return JSON.stringify([environmentId, question.runId, question.name, question.askedAt]);
}

/** Combine outstanding questions across hosts, retaining paused runs without questions. */
export function workflowQueue(
  sections: ReadonlyArray<{
    readonly environment: { readonly environmentId: EnvironmentId; readonly label: string };
    readonly snapshot: WorkflowRunsSnapshot;
  }>,
  filters: {
    readonly kind: string | null;
    readonly search: string;
    readonly newest: boolean;
    readonly answered: ReadonlySet<string>;
  },
) {
  const { kind, search, newest, answered } = filters;
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const sources = sections.map(({ environment, snapshot }) => {
    const { workflows, runs, questions } = snapshot;
    const nodes = listedWorkflowRuns(runs, false).runs.map((run) => ({
      run,
      children: [],
      questions: questions.filter(
        (question) =>
          question.runId === run.runId &&
          !answered.has(questionKey(environment.environmentId, question)),
      ),
    }));
    return { environment, workflows, nodes };
  });
  const questions = sources
    .flatMap(({ environment, workflows, nodes }) =>
      nodes.flatMap(({ run, questions }) =>
        questions.flatMap((question) => {
          const key = questionKey(environment.environmentId, question);
          if (
            kind !== null &&
            !workflowRunAsksKind(workflows, { run, questions: [question], children: [] }, kind)
          )
            return [];
          const { title, body } = readWorkflowQuestion(question);
          const text = [
            title,
            body,
            run.title,
            run.workflow,
            environment.label,
            ...(run.tags ?? []),
          ]
            .join(" ")
            .toLowerCase();
          if (!words.every((word) => text.includes(word))) return [];
          return [{ key, environment, question, title, run }];
        }),
      ),
    )
    .sort(
      (a, b) =>
        (newest ? -1 : 1) * a.question.askedAt.localeCompare(b.question.askedAt) ||
        a.key.localeCompare(b.key),
    );
  const paused =
    kind !== null || words.length > 0
      ? []
      : sources.flatMap(({ environment, nodes }) => {
          const pausedRuns = nodes.filter((node) => node.run.status === "paused");
          return pausedRuns.length === 0 ? [] : [{ environment, nodes: pausedRuns }];
        });
  return { questions, paused, kinds: workflowQuestionKinds(sources, kind) };
}

/** One live question with its originating run and host. */
export type QueueItem = ReturnType<typeof workflowQueue>["questions"][number];
