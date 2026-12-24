import type { PendingUserInputQuestion } from "../state/pendingUserInput.ts";
import type {
  OrchestrationV2TurnItem,
  OrchestrationV2UserInputQuestion,
} from "@t3tools/contracts/orchestrationV2";
import type { UserInputAttachmentAnswerPayload } from "@t3tools/contracts/providerPolicy";
import { questionAnswerEntries } from "@t3tools/shared/questionAnswers";
import { mSource, msg, type M } from "gt-i18n";

export function userInputRequestQuestions(item: OrchestrationV2TurnItem | undefined) {
  return item?.type === "user_input_request" ? item.questions : undefined;
}

export function noneSelectedLabel(resolve: M = mSource) {
  return resolve(msg("None selected"));
}

export function getQuestionAnswerHistory(
  answer: UserInputAttachmentAnswerPayload,
  questions: ReturnType<typeof userInputRequestQuestions>,
  resolve: M = mSource,
) {
  const entries = questionAnswerEntries(answer, questions).map(({ noneSelected, ...entry }) => ({
    ...entry,
    text: noneSelected ? noneSelectedLabel(resolve) : entry.text,
  }));
  const preview =
    entries
      .map((entry) => entry.text)
      .filter(Boolean)
      .join(" · ") ||
    entries.flatMap((entry) => entry.attachments.map((file) => file.name)).join(", ");
  return { entries, preview: preview.replace(/\s+/g, " ").trim() };
}

export function getQuestionTextPreview(answer: UserInputAttachmentAnswerPayload): string {
  return Object.values(answer.questionTextById ?? {})
    .map((text) => text.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" · ");
}

/** Render provider questions as ordinary conversation text, keeping choices inert. */
export function formatUserInputQuestions(
  questions: ReadonlyArray<OrchestrationV2UserInputQuestion>,
): string {
  return questions
    .map(
      /** Render each question with numbered choices and only supported reply hints. */ (
        question,
        index,
      ) => {
        const minimum =
          question.required && question.multiSelect ? question.minSelections : undefined;
        const canReplyInOwnWords = question.allowCustomAnswer !== false && minimum === undefined;
        const lines = [
          questions.length > 1
            ? `Question ${index + 1} of ${questions.length}: ${question.question}`
            : question.question,
        ];
        if (question.options.length > 0) {
          lines.push(
            "",
            ...question.options.map(
              /** Number display labels without repeating identical option descriptions. */ (
                option,
                optionIndex,
              ) => {
                const label = `${optionIndex + 1}. ${option.label}${option.description && option.description !== option.label ? `: ${option.description}` : ""}`;
                if (!option.preview?.trim()) return label;
                const indent = " ".repeat(String(optionIndex + 1).length + 2);
                return `${label}\n\n${option.preview
                  .split("\n")
                  .map((line) => `${indent}${line}`)
                  .join("\n")}`;
              },
            ),
          );
          if (canReplyInOwnWords)
            lines.push(`${question.options.length + 1}. Something else: reply in your own words.`);
          lines.push(
            "",
            minimum !== undefined && minimum > 1
              ? `Reply with at least ${minimum} option numbers separated by commas.`
              : question.multiSelect
                ? "Reply with one or more option numbers separated by commas."
                : "Reply with an option number.",
          );
        }
        if (canReplyInOwnWords) lines.push("Reply in your own words if you prefer.");
        return lines.join("\n");
      },
    )
    .join("\n\n");
}

/**
 * Resolve typed choices to option values; numbers win over labels, whole labels over lists.
 * Multi-select returns deduplicated values in reply order. Unmatched or partly matched
 * replies become trimmed custom text where allowed; blank or "Something else" alone is null.
 */
export function resolveUserInputTextAnswer(
  question: Pick<PendingUserInputQuestion, "options" | "multiSelect" | "allowCustomAnswer">,
  text: string,
): string | string[] | null {
  const answer = text.trim();
  if (!answer) return null;
  const numbers = /^(?:[1-9]\d*)(?:\s*,\s*[1-9]\d*)*$/.test(answer)
    ? answer
        .split(",")
        .map(
          /** Parse numeric list tokens after the complete reply passes syntax validation. */ (
            number,
          ) => Number(number.trim()),
        )
    : null;
  if (
    numbers &&
    (question.multiSelect || numbers.length === 1) &&
    numbers.every(
      /** Require every displayed option number to be within the available choices. */ (number) =>
        number <= question.options.length,
    )
  ) {
    const values = [
      ...new Set(
        numbers.map(
          /** Translate a displayed number to its exact provider value. */ (number) => {
            const option = question.options[number - 1]!;
            return option.value ?? option.label;
          },
        ),
      ),
    ];
    return question.multiSelect ? values : values[0]!;
  }
  // The final numbered choice asks for words, rather than sending a synthetic option to the provider.
  if (
    numbers?.length === 1 &&
    numbers[0] === question.options.length + 1 &&
    question.options.length > 0 &&
    question.allowCustomAnswer !== false
  )
    return null;
  const option = question.options.find(
    /** Match labels without case sensitivity while preserving exact provider-value matching. */ (
      option,
    ) => option.label.toLowerCase() === answer.toLowerCase() || option.value === answer,
  );
  if (option)
    return question.multiSelect ? [option.value ?? option.label] : (option.value ?? option.label);
  if (question.multiSelect) {
    const options = answer.split(",").map(
      /** Resolve each comma-separated word independently before accepting a multi-select list. */ (
        part,
      ) => {
        const choice = part.trim();
        return question.options.find(
          /** Match a listed label case-insensitively or its provider value exactly. */ (option) =>
            option.label.toLowerCase() === choice.toLowerCase() || option.value === choice,
        );
      },
    );
    if (
      options.every(
        /** Require a complete list match so unknown words cannot silently drop selections. */ (
          option,
        ) => option !== undefined,
      )
    )
      return [
        ...new Set(
          options.map(
            /** Preserve exact provider values when collecting the validated selections. */ (
              option,
            ) => option!.value ?? option!.label,
          ),
        ),
      ];
  }
  return question.allowCustomAnswer === false ? null : answer;
}
