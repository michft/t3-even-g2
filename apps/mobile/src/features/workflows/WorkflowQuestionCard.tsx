import { askedAgo } from "@t3tools/client-runtime/relative-time";
import {
  readWorkflowQuestion,
  type WorkflowBeat,
  type WorkflowQuestionChoice,
} from "@t3tools/client-runtime/workflows";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { WorkflowQuestion } from "@t3tools/contracts/workflow";
import { T, Var, useGT } from "gt-react-native";
import { useRef, useState } from "react";
import { View } from "react-native";

import { RelativeTime } from "../../components/RelativeTime";
import { AppText as Text, AppTextInput as TextInput } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { tryOpenExternalUrl } from "../../lib/openExternalUrl";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { Card, plain, reportFailure } from "./WorkflowStepCard";

/** The editable explanation submitted with a workflow answer. */
export type QuestionReason = { readonly for: string; readonly text: string };

/** Stage an answer and collect any required reason before explicit confirmation. */
export function QuestionCard(props: {
  readonly environmentId: EnvironmentId;
  readonly question: WorkflowQuestion;
  readonly onAnswered?: () => void;
  readonly canAnswer: boolean;
  /** Null where this device cannot open the question's thread. */
  readonly onOpenThread: ((thread: NonNullable<WorkflowBeat["thread"]>) => void) | null;
  /** Under its step in the timeline, which already says that it asks. */
  readonly inline?: boolean;
  /** Held by the run: the card is made again under its step once the steps load. */
  readonly reason: QuestionReason | null;
  readonly onReason: (reason: QuestionReason) => void;
}) {
  const { question, reason, onReason: setReason } = props;
  const view = readWorkflowQuestion(question);
  const gt = useGT();
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [selected, setSelected] = useState<WorkflowQuestionChoice | null>(null);
  const answer = useAtomCommand(serverEnvironment.answerWorkflowQuestion, {
    label: "workflow answer",
    reportFailure: false,
  });
  const choose = async ({ value: choice, requireReason }: WorkflowQuestionChoice) => {
    if (submitting.current || !props.canAnswer) return;
    const given = reason?.text.trim() ?? "";
    if (requireReason && given === "") {
      setReason({ for: choice, text: reason?.text ?? "" });
      return;
    }
    submitting.current = true;
    setBusy(true);
    const result = await answer({
      environmentId: props.environmentId,
      input: {
        runId: question.runId,
        name: question.name,
        choice,
        ...(given === "" ? {} : { reason: given }),
      },
    });
    if (result._tag === "Success") {
      props.onAnswered?.();
      return;
    }
    submitting.current = false;
    setBusy(false);
    reportFailure(gt`Could not send the answer`, result);
  };
  const thread = question.thread;
  return (
    <Card tone="input">
      {props.inline === true ? null : (
        <View className="flex-row items-center gap-2">
          <Text className="font-t3-medium text-xs text-warning-foreground">
            {gt({ context: "workflow run status: it waits on a person" })`Needs you`}
          </Text>
          <Text className="text-xs text-foreground-muted">
            <RelativeTime timestamp={question.askedAt} sentence={askedAgo} />
          </Text>
        </View>
      )}
      <Text className="font-t3-medium text-base text-foreground">{view.title}</Text>
      {view.body === null ? null : (
        <Text className="text-sm text-foreground-secondary">{plain(view.body)}</Text>
      )}
      {view.links.map((link) => (
        <Button
          key={`${link.label}:${link.url}`}
          tone="text"
          label={link.label}
          onPress={() => void tryOpenExternalUrl(link.url)}
        />
      ))}
      <View className="gap-2 pt-1">
        {view.choices.map((choice) => (
          <View key={choice.value} className="gap-1">
            <Button
              label={choice.value}
              tone={selected?.value === choice.value ? "primary" : "secondary"}
              fullWidth
              disabled={!props.canAnswer || busy}
              onPress={() => {
                setSelected(choice);
                if (choice.requireReason || reason !== null)
                  setReason({ for: choice.value, text: reason?.text ?? "" });
              }}
            />
            {choice.description === null ? null : (
              <Text className="text-xs text-foreground-muted">{choice.description}</Text>
            )}
          </View>
        ))}
        {reason === null ? null : (
          <View className="gap-1">
            <TextInput
              autoFocus
              value={reason.text}
              editable={!busy && props.canAnswer}
              accessibilityLabel={gt`Reason for ${{ title: view.title }}`}
              placeholder={gt`Why, in a sentence. It goes with whichever answer you pick.`}
              onChangeText={(text) => setReason({ for: reason.for, text })}
            />
            {!selected?.requireReason || reason.text.trim() !== "" ? null : (
              <Text className="text-xs text-foreground-muted">
                <T>
                  <Var>{reason.for}</Var> needs a reason.
                </T>
              </Text>
            )}
          </View>
        )}
        {selected === null ? null : (
          <Button
            label={gt`Confirm ${{ choice: selected.value }}`}
            tone="primary"
            loading={busy}
            disabled={!props.canAnswer || busy || (selected.requireReason && !reason?.text.trim())}
            fullWidth
            onPress={() => void choose(selected)}
          />
        )}
        {thread === null || props.onOpenThread === null ? null : (
          <Button
            tone="text"
            label={gt`Ask the agent first`}
            onPress={() => props.onOpenThread?.(thread)}
          />
        )}
      </View>
      {props.canAnswer ? null : (
        <Text className="text-xs text-foreground-muted">
          <T>This connection can read runs but not answer them.</T>
        </Text>
      )}
    </Card>
  );
}
