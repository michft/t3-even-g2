import { mSource as m, msg } from "gt-react-native";
import {
  convertPastedImagesToAttachments,
  pickComposerFiles,
  pickComposerMedia,
  type ComposerMediaSource,
} from "../../lib/composerImages";
import { PROVIDER_SEND_TURN_MAX_ATTACHMENTS } from "@t3tools/contracts/chatAttachment";
import { type UserInputQuestion } from "@t3tools/contracts/providerRuntime";
import { useAtomValue } from "@effect/atom-react";
import { Alert } from "react-native";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useThreadSelection } from "../../state/use-thread-selection";
import { useServerConfigs } from "../../state/entities";
import { appAtomRegistry } from "../../state/atom-registry";
import {
  appendComposerDraftAttachments,
  composerDraftsAtom,
  removeComposerDraftAttachment,
  releaseUnusedComposerAttachmentFiles,
} from "../../state/use-composer-drafts";
import {
  changeQuestionAttachmentPreparation,
  questionAttachmentDraftKey,
  questionAttachmentPreparationAtom,
} from "../../state/question-attachments";

/**
 * The active question's attachment draft with picker, paste, and removal callbacks.
 * `questions` is the whole request, which shares one attachment limit. Files prepared
 * after the question changes or resolves go to best-effort unused-file cleanup.
 */
export function useQuestionAttachments(props: {
  requestId: string;
  question: UserInputQuestion;
  questions: ReadonlyArray<UserInputQuestion>;
  disabled: boolean;
}) {
  const { selectedThread } = useThreadSelection();
  const configs = useServerConfigs();
  const drafts = useAtomValue(composerDraftsAtom);
  const scopeKey = JSON.stringify([
    selectedThread?.environmentId,
    selectedThread?.id,
    props.requestId,
    props.question.id,
  ]);
  const pickerScope = useRef<{ key: string; active: boolean } | null>(null);
  const disabledRef = useRef(props.disabled);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- mirrors committed editability into the ref async picker completions check
  useLayoutEffect(
    /** Keep async completion guards aligned with the question's committed editable state. */ () => {
      disabledRef.current = props.disabled;
    },
    [props.disabled],
  );
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- invalidates in-flight picker and paste results when the question changes or unmounts
  useEffect(
    /** Track whether asynchronous attachment work still belongs to the active question. */ () => {
      const scope = { key: scopeKey, active: true };
      pickerScope.current = scope;
      return /** Invalidate pending picker and paste results when the question changes or unmounts. */ () => {
        scope.active = false;
      };
    },
    [scopeKey],
  );
  /** Append within the request's remaining attachment allowance and return the rejected count. */
  const append = (
    key: string,
    attachments: Parameters<typeof appendComposerDraftAttachments>[1],
  ) => {
    if (!selectedThread) return 0;
    const current = appAtomRegistry.get(composerDraftsAtom);
    const otherCount = props.questions.reduce(
      /** Count attachments reserved by the request's other questions. */ (count, question) => {
        const target = questionAttachmentDraftKey(
          selectedThread.environmentId,
          selectedThread.id,
          props.requestId,
          question.id,
        );
        return target === key ? count : count + (current[target]?.attachments.length ?? 0);
      },
      0,
    );
    return appendComposerDraftAttachments(key, attachments, {
      maxAttachments: Math.max(0, PROVIDER_SEND_TURN_MAX_ATTACHMENTS - otherCount),
    });
  };
  /** Reserve pasted images for this question; release them if its request resolves meanwhile. */
  const pasteImages = async (uris: ReadonlyArray<string>) => {
    const scope = pickerScope.current;
    if (
      !selectedThread ||
      props.disabled ||
      props.question.allowCustomAnswer === false ||
      !configs.get(selectedThread.environmentId)?.environment.capabilities.questionAttachments
    )
      return false;
    const key = questionAttachmentDraftKey(
      selectedThread.environmentId,
      selectedThread.id,
      props.requestId,
      props.question.id,
    );
    changeQuestionAttachmentPreparation(key, 1);
    return convertPastedImagesToAttachments({
      uris,
      existingCount: appAtomRegistry.get(composerDraftsAtom)[key]?.attachments.length ?? 0,
    })
      .then(
        /** Append converted images if the question is still active; otherwise release unused files. */ async ({
          attachments: images,
          error,
        }) => {
          if (
            scope?.active &&
            !disabledRef.current &&
            (appAtomRegistry.get(questionAttachmentPreparationAtom)[key] ?? 0) > 0
          ) {
            const dropped = append(key, images);
            if (error) Alert.alert(m(msg("Could not paste image")), error);
            else if (dropped > 0)
              Alert.alert(m(msg("Could not paste image")), m(msg("Too many attachments.")));
            return !error && dropped === 0 && images.length > 0;
          }
          await releaseUnusedComposerAttachmentFiles(images);
          return false;
        },
      )
      .catch(
        /** Report a rejected paste operation using its error message when available. */ (
          error,
        ) => {
          Alert.alert(
            m(msg("Could not paste image")),
            error instanceof Error ? error.message : m(msg("Try again.")),
          );
          return false;
        },
      )
      .finally(
        /** Release the preparation reservation after either paste success or failure. */ () =>
          changeQuestionAttachmentPreparation(key, -1),
      );
  };
  const environmentId = selectedThread?.environmentId;
  const threadId = selectedThread?.id;
  const capabilities = environmentId
    ? configs.get(environmentId)?.environment.capabilities
    : undefined;
  const canAttach =
    capabilities?.questionAttachments === true && props.question.allowCustomAnswer !== false;
  const key =
    environmentId && threadId
      ? questionAttachmentDraftKey(environmentId, threadId, props.requestId, props.question.id)
      : "";
  const attachments = drafts[key]?.attachments ?? [];
  /** Attach picked files within the request-wide limit while this question remains active. */
  const pick = async (kind: ComposerMediaSource | "files") => {
    if (!canAttach || props.disabled || !selectedThread) return;
    const scope = pickerScope.current;
    changeQuestionAttachmentPreparation(key, 1);
    await Promise.resolve()
      .then(
        /** Keep picker errors and every early return inside the reservation's cleanup chain. */ async () => {
          const existingCount =
            appAtomRegistry.get(composerDraftsAtom)[key]?.attachments.length ?? 0;
          const result =
            kind === "files"
              ? await pickComposerFiles({
                  existingCount,
                  maxBytes: capabilities?.fileAttachments?.maxUploadBytes,
                })
              : await pickComposerMedia({
                  existingCount,
                  source: kind,
                  maxVideoBytes: capabilities?.fileAttachments?.maxUploadBytes,
                });
          const picked = "files" in result ? result.files : result.attachments;
          // Resolution on another client clears the reservation while the picker is open.
          if (
            !scope?.active ||
            disabledRef.current ||
            (appAtomRegistry.get(questionAttachmentPreparationAtom)[key] ?? 0) === 0
          ) {
            await releaseUnusedComposerAttachmentFiles(picked);
            return;
          }
          const rejected = append(key, picked);
          if (result.error || rejected > 0)
            Alert.alert(
              m(msg("Could not attach file")),
              result.error ?? m(msg("Too many attachments.")),
            );
        },
      )
      .catch(
        /** Report failed picker or unused-file cleanup without leaving a preparation pending. */ (
          error,
        ) =>
          Alert.alert(
            m(msg("Could not attach file")),
            error instanceof Error ? error.message : m(msg("Try again.")),
          ),
      )
      .finally(
        /** Release exactly once after selection, cancellation, stale results, or failure. */ () =>
          changeQuestionAttachmentPreparation(key, -1),
      );
  };
  return {
    key,
    attachments,
    canAttach,
    /** Pick media into the active question's attachment draft within request-wide limits. */
    onPickMedia: (source: ComposerMediaSource) => pick(source),
    /** Pick documents into the active question's attachment draft within request-wide limits. */
    onPickFiles: () => pick("files"),
    onPasteImages: pasteImages,
    /** Remove a question attachment while its request remains editable. */
    onRemove: (id: string) => {
      if (!props.disabled) removeComposerDraftAttachment(key, id);
    },
  };
}
