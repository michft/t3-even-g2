import {
  defaultWorkflowListTab,
  groupWorkflowRuns,
  listedWorkflowRuns,
  workflowChip,
  workflowResultLines,
  workflowRunLists,
  workflowRunNow,
  workflowRunState,
  type WorkflowListTab,
  type WorkflowRunNode,
  type WorkflowRunTone,
} from "@t3tools/client-runtime/workflows";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { WorkflowRunsSnapshot } from "@t3tools/contracts/workflow";
import { useAtomValue } from "@effect/atom-react";
import * as Option from "effect/Option";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { StackActions, useNavigation } from "@react-navigation/native";
import { msg, useGT, useMessages, type Msg } from "gt-react-native";
import { use, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RelativeTime } from "../../components/RelativeTime";
import { AppText as Text, AppTextInput } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { ScreenScrollView } from "../../components/ui/ScreenScrollView";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { cn } from "../../lib/cn";
import { useEnvironments } from "../../state/environments";
import { mobilePreferencesAtom, saveMobilePreferences } from "../../state/preferences";
import { formatEnvironmentQueryError, useEnvironmentQuery } from "../../state/query";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { InspectorSheetContext } from "../layout/workspace-inspector-sheet";
import { workflowQueue, type QueueItem } from "./workflow-queue";
import { QuestionCard, type QuestionReason } from "./WorkflowQuestionCard";
import { useWorkflowThreadOpener } from "./WorkflowStepCard";
import { useWorkflowSubjectOpener, workflowSubjectLine } from "./WorkflowSubject";

/** Wait for the phone inspector to close before pushing another route. */
function useAfterInspector() {
  const close = use(InspectorSheetContext);
  return (action: () => void) => () => (close ? close(action) : action());
}

const TABS = [
  {
    value: "needs-you",
    label: msg({ context: "tab, workflow runs waiting on the user" })`Needs you`,
  },
  { value: "running", label: msg({ context: "tab, workflow runs under way" })`Running` },
  { value: "all", label: msg({ context: "tab, all workflow runs" })`All` },
] as const satisfies ReadonlyArray<{
  readonly value: WorkflowListTab;
  readonly label: string | Msg;
}>;

const NOTHING: Record<WorkflowListTab, string> = {
  "needs-you": msg("Nothing waits on you."),
  running: msg("Nothing is running."),
  all: msg("No runs yet."),
};

export const WORKFLOW_TONE_CLASS: Record<WorkflowRunTone, string> = {
  input: "text-warning-foreground",
  failed: "text-danger-foreground",
  working: "text-primary-text",
  quiet: "text-foreground-muted",
  done: "text-foreground-muted",
};

// The same few colours every time for one workflow, so a list is read by its marks.
const CHIP_CLASS = [
  "bg-primary/15 text-primary-text",
  "bg-warning/20 text-warning-foreground",
  "bg-danger/15 text-danger-foreground",
  "bg-subtle-strong text-foreground-secondary",
  "bg-foreground/10 text-foreground",
] as const;

export function WorkflowChip(props: { readonly name: string }) {
  const chip = workflowChip(props.name);
  const [surface, text] = (CHIP_CLASS[chip.tone % CHIP_CLASS.length] ?? CHIP_CLASS[0]).split(" ");
  return (
    <View className={cn("h-5 w-6 items-center justify-center rounded-md", surface)}>
      <Text className={cn("font-t3-bold text-3xs", text)}>{chip.letters}</Text>
    </View>
  );
}

/** Render run links with the correct host and navigation context. */
function RunRows(props: {
  readonly nodes: readonly WorkflowRunNode[];
  readonly environmentId: EnvironmentId;
}) {
  const navigation = useNavigation();
  const afterInspector = useAfterInspector();
  const subjectOpener = useWorkflowSubjectOpener(props.environmentId);
  return props.nodes.map((node) => (
    <RunRow
      key={node.run.runId}
      node={node}
      onOpen={afterInspector(() =>
        navigation.dispatch(
          StackActions.push("WorkflowRun", {
            environmentId: props.environmentId,
            runId: node.run.runId,
          }),
        ),
      )}
      onOpenSubject={node.run.subject === undefined ? null : subjectOpener(node.run.subject)}
    />
  ));
}

function RunRow(props: {
  readonly node: WorkflowRunNode;
  readonly onOpen: () => void;
  readonly onOpenSubject: (() => void) | null;
}) {
  const { run } = props.node;
  const afterInspector = useAfterInspector();
  const openSubject = props.onOpenSubject;
  const m = useMessages();
  const state = workflowRunState(props.node, m);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${run.title}, ${state.word}`}
      className="gap-1 border-b border-border-subtle px-5 py-3 active:bg-subtle"
      onPress={props.onOpen}
    >
      <View className="flex-row items-center gap-2">
        <WorkflowChip name={run.workflow} />
        <Text className="min-w-0 flex-1 text-xs text-foreground-muted" numberOfLines={1}>
          {run.workflow}
        </Text>
        <Text className={cn("font-t3-medium text-xs", WORKFLOW_TONE_CLASS[state.tone])}>
          {state.word}
        </Text>
      </View>
      <Text className="font-t3-medium text-base text-foreground" numberOfLines={1}>
        {run.title}
      </Text>
      {run.subject === undefined ? null : (
        <Pressable
          accessibilityRole="link"
          disabled={openSubject === null}
          onPress={openSubject === null ? undefined : afterInspector(openSubject)}
          hitSlop={6}
          className="self-start active:opacity-60"
        >
          <Text
            className={cn(
              "text-xs",
              openSubject === null ? "text-foreground-secondary" : "text-primary-text",
            )}
            numberOfLines={1}
          >
            {workflowSubjectLine(run.subject)}
          </Text>
        </Pressable>
      )}
      <View className="flex-row items-center gap-2">
        <Text className="min-w-0 flex-1 text-xs text-foreground-muted" numberOfLines={1}>
          {workflowRunNow(props.node, m)}
        </Text>
        <Text className="text-xs text-foreground-muted">
          <RelativeTime timestamp={run.updatedAt} />
        </Text>
      </View>
    </Pressable>
  );
}

/** One environment's runs in the picked list. */
function EnvironmentRuns(props: {
  readonly environmentId: EnvironmentId;
  readonly label: string | null;
  readonly snapshot: WorkflowRunsSnapshot;
  readonly tab: WorkflowListTab;
}) {
  const gt = useGT();
  const m = useMessages();
  const [showSkipped, setShowSkipped] = useState(false);
  const { snapshot, tab } = props;
  const visible = listedWorkflowRuns(snapshot.runs, showSkipped);
  const listed = workflowRunLists(
    groupWorkflowRuns(snapshot.workflows, visible.runs, snapshot.questions),
  )[tab];
  return (
    <View>
      {props.label === null ? null : (
        <Text className="px-5 pb-1 pt-3 font-t3-medium text-xs text-foreground-muted">
          {props.label}
        </Text>
      )}
      {listed.length === 0 ? (
        <Text className="px-5 py-6 text-center text-sm text-foreground-muted">
          {m(NOTHING[tab])}
        </Text>
      ) : (
        <RunRows nodes={listed} environmentId={props.environmentId} />
      )}
      {tab === "all" && visible.skipped > 0 ? (
        <Pressable
          accessibilityRole="button"
          className="items-center px-5 py-4"
          onPress={() => setShowSkipped(!showSkipped)}
        >
          <Text className="text-xs text-foreground-muted">
            {showSkipped ? gt`Hide skipped` : gt`Show ${{ count: visible.skipped }} skipped`}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const TAB_ORDER: ReadonlyArray<WorkflowListTab> = ["needs-you", "running", "all"];

/** The Workflows tab: what waits on you first, in every environment this device is connected to. */
export function WorkflowsScreen() {
  const { environments, isReady } = useEnvironments();
  const [search, setSearch] = useState("");
  const [newest, setNewest] = useState(false);
  const [picked, setPicked] = useState<{ readonly key: string } | null>(null);
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set());
  const [tab, setTab] = useState<WorkflowListTab | null>(null);
  const insets = useSafeAreaInsets();
  const gt = useGT();
  const m = useMessages();
  const live = useAtomValue(
    serverEnvironment.workflowsLiveAcross(
      JSON.stringify(environments.map((environment) => environment.environmentId)),
    ),
  );
  const preferences = useAtomValue(mobilePreferencesAtom);
  const savePreferences = useAtomCommand(saveMobilePreferences);
  if (isReady && environments.length === 0) {
    return (
      <EmptyState
        variant="plain"
        title={gt`No environment connected`}
        detail={gt`Connect an environment to see its workflow runs.`}
      />
    );
  }
  const sections = environments.map((environment) => {
    const result = live.find((entry) => entry.environmentId === environment.environmentId)?.result;
    return {
      environment,
      snapshot: result === undefined ? null : Option.getOrNull(AsyncResult.value(result)),
      error: result?._tag === "Failure" ? formatEnvironmentQueryError(result.cause, m) : null,
    };
  });
  const withRuns = sections.flatMap(({ environment, snapshot }) =>
    snapshot !== null && snapshot.runs.length > 0 ? [{ environment, snapshot }] : [],
  );
  const settled = sections.every(({ snapshot, error }) => snapshot !== null || error !== null);
  // Open on the most pressing list any environment has.
  const opening =
    TAB_ORDER.find((candidate) =>
      withRuns.some(
        ({ snapshot }) =>
          defaultWorkflowListTab(
            groupWorkflowRuns(snapshot.workflows, snapshot.runs, snapshot.questions),
          ) === candidate,
      ),
    ) ?? "all";
  const shown = tab ?? opening;
  // The pick stays when its last question is answered: the rest must not appear in its place.
  const kind =
    shown === "needs-you" && AsyncResult.isSuccess(preferences)
      ? (preferences.value.workflowQuestionKind ?? null)
      : null;
  const { questions, paused, kinds } = workflowQueue(shown === "needs-you" ? withRuns : [], {
    kind,
    search,
    newest,
    answered,
  });
  const pickKind = (next: string | undefined) => {
    // Held here, so answering the kind's last question does not move the list on.
    setTab("needs-you");
    void savePreferences({ workflowQuestionKind: next });
  };
  if (picked !== null) {
    const at = questions.findIndex((row) => row.key === picked.key);
    const current = questions[at];
    return (
      <ScreenScrollView
        key={picked.key}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="gap-3 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: insets.bottom + 96 }}
      >
        <Button tone="text" label={gt`Back to questions`} onPress={() => setPicked(null)} />
        {current === undefined ? (
          <Text className="text-foreground">{gt`This question is no longer available.`}</Text>
        ) : (
          <Review
            item={current}
            onAnswered={() => {
              setAnswered((old) => new Set([...old, picked.key]));
              const next = questions[at + 1] ?? questions[0];
              setPicked((old) =>
                old === picked
                  ? next === undefined || next === current
                    ? null
                    : { key: next.key }
                  : old,
              );
            }}
          />
        )}
      </ScreenScrollView>
    );
  }
  return (
    <ScreenScrollView
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: insets.bottom + 96 }}
    >
      {sections.flatMap(({ environment, snapshot, error }) =>
        snapshot === null && error !== null
          ? [
              <Text
                key={`error:${environment.environmentId}`}
                className="px-5 py-3 text-sm text-danger-foreground"
              >
                {environments.length > 1 ? `${environment.label}: ${error}` : error}
              </Text>,
            ]
          : [],
      )}
      {withRuns.length === 0 ? (
        settled ? (
          <EmptyState
            variant="plain"
            title={gt`No workflow runs yet`}
            detail={gt`A workflow ties agents, code, schedules and questions to you into one run that survives restarts. Write one on your computer, under Workflows, then Definitions.`}
          />
        ) : null
      ) : (
        <>
          <View className="px-5 pb-2 pt-3">
            <SegmentedControl
              options={TABS.map((option) => ({ ...option, label: m(option.label) }))}
              selected={shown}
              onSelect={setTab}
              role="tab"
            />
          </View>
          {kinds.length === 0 ? null : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2 px-5 pb-2"
            >
              <Chip
                label={gt({ context: "filter, every kind of workflow question" })`All kinds`}
                selected={kind === null}
                onPress={() => pickKind(undefined)}
              />
              {kinds.map((candidate) => (
                <Chip
                  key={candidate.kind}
                  label={`${
                    candidate.label ??
                    gt({ context: "workflow questions that have no kind" })`Other`
                  } ${candidate.count}`}
                  selected={kind === candidate.kind}
                  onPress={() => pickKind(candidate.kind)}
                />
              ))}
            </ScrollView>
          )}
          {shown === "needs-you" ? (
            <>
              <View className="flex-row items-center gap-2 px-5 py-2">
                <AppTextInput
                  className="min-w-0 flex-1"
                  placeholder={gt`Search questions or tags`}
                  accessibilityLabel={gt`Search questions or tags`}
                  value={search}
                  onChangeText={(value) => {
                    setTab("needs-you");
                    setSearch(value);
                  }}
                  clearButtonMode="while-editing"
                  autoCorrect={false}
                />
                <Chip
                  label={newest ? gt`Newest first` : gt`Oldest first`}
                  selected={newest}
                  onPress={() => setNewest(!newest)}
                />
              </View>
              {questions.map(({ key, question, environment, title, run }) => (
                <Pressable
                  accessibilityRole="button"
                  key={key}
                  onPress={() => {
                    setTab("needs-you");
                    setPicked({ key });
                  }}
                  className="gap-1 border-b border-border-subtle px-5 py-3 active:bg-subtle"
                >
                  <View className="flex-row items-center gap-2">
                    <WorkflowChip name={run.workflow} />
                    <Text numberOfLines={1} className="flex-1 text-xs text-foreground-muted">
                      {environment.label} · {run.title}
                    </Text>
                    <Text className="text-xs text-foreground-muted">
                      <RelativeTime timestamp={question.askedAt} />
                    </Text>
                  </View>
                  <Text className="font-t3-medium text-base text-foreground">{title}</Text>
                  {run.tags?.length ? (
                    <Text className="text-xs text-foreground-muted">{run.tags.join(" · ")}</Text>
                  ) : null}
                </Pressable>
              ))}
              {paused.map(({ nodes, environment }) => (
                <View key={environment.environmentId}>
                  <Text className="px-5 pt-3 text-xs text-foreground-muted">
                    {environment.label}
                  </Text>
                  <RunRows nodes={nodes} environmentId={environment.environmentId} />
                </View>
              ))}
              {!questions.length && !paused.length && (
                <Text className="px-5 py-3 text-foreground-muted">
                  {kind === null && !search.trim()
                    ? m(NOTHING["needs-you"])
                    : gt`No matching questions.`}
                </Text>
              )}
            </>
          ) : (
            withRuns.map(({ environment, snapshot }) => (
              <EnvironmentRuns
                key={environment.environmentId}
                environmentId={environment.environmentId}
                label={environments.length > 1 ? environment.label : null}
                snapshot={snapshot}
                tab={shown}
              />
            ))
          )}
        </>
      )}
    </ScreenScrollView>
  );
}

/** Review the latest run evidence alongside the decision when space permits. */
function Review({
  item,
  onAnswered,
}: {
  readonly item: QueueItem;
  readonly onAnswered: () => void;
}) {
  const { environment, question, run } = item;
  const { environmentId } = environment;
  const navigation = useNavigation();
  const gt = useGT();
  const [reason, setReason] = useState<QuestionReason | null>(null);
  const detail = useEnvironmentQuery(
    serverEnvironment.workflowRun({ environmentId, input: { runId: question.runId } }),
  );
  const { presentationById } = useEnvironments();
  const connected = presentationById.get(environmentId)?.connection.phase === "connected";
  const canAnswer = useAtomValue(
    serverEnvironment.answerWorkflowQuestion.permissionAtom(environmentId),
  );
  const openSubject = useWorkflowSubjectOpener(environmentId);
  const afterInspector = useAfterInspector();
  const subject = run.subject;
  const open = subject && openSubject(subject);
  const opener = useWorkflowThreadOpener(environmentId, (thread) =>
    navigation.dispatch(StackActions.push("Thread", thread)),
  );
  const openThread = question.thread === null ? null : opener(question.thread);
  return (
    <View className="flex-row flex-wrap gap-4">
      <View className="flex-1 basis-72 gap-3">
        <Text className="text-sm text-foreground-muted">
          {environment.label} · {run.title}
        </Text>
        {subject && open && (
          <Button label={workflowSubjectLine(subject)} tone="text" onPress={afterInspector(open)} />
        )}
        {detail.data === null ? (
          <Text className="text-xs text-foreground-muted">
            {detail.error ?? gt`Loading the run's steps…`}
          </Text>
        ) : (
          detail.data.steps
            .filter((step) => step.kind !== "ask")
            .slice(-3)
            .map((step) => (
              <Text key={step.name} numberOfLines={3} className="text-sm text-foreground">
                {step.name} ·{" "}
                {step.said ??
                  step.detail ??
                  workflowResultLines(step.result)[0]?.value ??
                  step.status}
              </Text>
            ))
        )}
        <Button
          label={gt`Open run`}
          tone="text"
          onPress={afterInspector(() =>
            navigation.dispatch(
              StackActions.push("WorkflowRun", { environmentId, runId: question.runId }),
            ),
          )}
        />
      </View>
      <View className="flex-1 basis-72">
        <QuestionCard
          environmentId={environmentId}
          question={question}
          reason={reason}
          onReason={setReason}
          canAnswer={canAnswer && connected}
          onAnswered={onAnswered}
          onOpenThread={openThread === null ? null : afterInspector(openThread)}
        />
      </View>
    </View>
  );
}
