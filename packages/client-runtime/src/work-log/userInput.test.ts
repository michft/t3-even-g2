import { describe, expect, it } from "vite-plus/test";
import { getQuestionAnswerText } from "@t3tools/shared/questionAnswers";

import {
  formatUserInputQuestions,
  resolveUserInputTextAnswer,
  getQuestionAnswerHistory,
} from "./userInput.js";

const question = {
  id: "runtime",
  header: "Runtime",
  question: "Which runtime?",
  options: [
    { label: "Same label", description: "First runtime", value: " first\t" },
    { label: "Same label", description: "Second runtime", value: "second" },
  ],
};

describe("plain text question answers", () => {
  it("maps a typed number to the exact provider value", () => {
    expect(resolveUserInputTextAnswer(question, " 1 ")).toBe(" first\t");
    expect(resolveUserInputTextAnswer(question, "2")).toBe("second");
    expect(
      resolveUserInputTextAnswer({ ...question, options: [{ label: "Only label" }] }, "1"),
    ).toBe("Only label");
  });
  it("preserves free text and requires words for Something else", () => {
    expect(resolveUserInputTextAnswer(question, "Use the existing runtime")).toBe(
      "Use the existing runtime",
    );
    expect(resolveUserInputTextAnswer(question, "3")).toBeNull();
    expect(resolveUserInputTextAnswer(question, "99")).toBe("99");
    expect(resolveUserInputTextAnswer({ ...question, options: [] }, "3")).toBe("3");
  });
  it("enforces offered options when custom answers are forbidden", () => {
    const constrained = { ...question, allowCustomAnswer: false };
    expect(resolveUserInputTextAnswer(constrained, "1")).toBe(" first\t");
    expect(resolveUserInputTextAnswer(constrained, "another runtime")).toBeNull();
    expect(resolveUserInputTextAnswer(constrained, "99")).toBeNull();
    expect(resolveUserInputTextAnswer(constrained, "1,2")).toBeNull();
  });
  it("maps comma-separated multi-select answers, deduplicating in reply order", () => {
    const multi = { ...question, multiSelect: true, allowCustomAnswer: false };
    expect(resolveUserInputTextAnswer(multi, "2, 1,2")).toEqual(["second", " first\t"]);
    expect(resolveUserInputTextAnswer(multi, "2")).toEqual(["second"]);
    expect(resolveUserInputTextAnswer(multi, "2,99")).toBeNull();
  });
  it("matches labels without changing provider value casing or whitespace", () => {
    const constrained = { ...question, allowCustomAnswer: false };
    expect(resolveUserInputTextAnswer(constrained, "same LABEL")).toBe(" first\t");
    expect(resolveUserInputTextAnswer(constrained, "SECOND")).toBeNull();
    expect(resolveUserInputTextAnswer(constrained, "second")).toBe("second");
  });
  it("resolves multi-select labels and values in reply order without partial selection", () => {
    const multi = {
      ...question,
      multiSelect: true,
      allowCustomAnswer: false,
      options: [
        { label: "Blue", description: "", value: " blue-id\t" },
        { label: "Red", description: "", value: "red-id" },
        { label: "Green, Gold", description: "", value: "green-gold" },
      ],
    };
    expect(resolveUserInputTextAnswer(multi, "red-id, BLUE, Red")).toEqual([
      "red-id",
      " blue-id\t",
    ]);
    expect(resolveUserInputTextAnswer(multi, "Green, Gold")).toEqual(["green-gold"]);
    expect(resolveUserInputTextAnswer(multi, "Blue, unknown")).toBeNull();
    expect(resolveUserInputTextAnswer({ ...multi, allowCustomAnswer: true }, "Blue, unknown")).toBe(
      "Blue, unknown",
    );
  });
  it("renders numbered inert choices and only offers free text when supported", () => {
    expect(formatUserInputQuestions([question])).toContain("1. Same label: First runtime");
    expect(formatUserInputQuestions([question])).toContain(
      "3. Something else: reply in your own words.",
    );
    expect(formatUserInputQuestions([{ ...question, allowCustomAnswer: false }])).not.toContain(
      "Something else",
    );
    expect(
      formatUserInputQuestions([question, { ...question, id: "next", multiSelect: true }]),
    ).toContain("Question 2 of 2:");
    expect(formatUserInputQuestions([{ ...question, multiSelect: true }])).toContain(
      "separated by commas",
    );
  });
});

it("preserves empty provider option IDs", () => {
  expect(
    resolveUserInputTextAnswer(
      { ...question, options: [{ label: "Empty result", value: "" }] },
      "1",
    ),
  ).toBe("");
});

it("keeps option previews inside their numbered transcript choices", () => {
  const formatted = formatUserInputQuestions([
    {
      ...question,
      options: [
        {
          label: "Report",
          description: "Report",
          preview: "Title: Login fails\n\nBody: A quote breaks login.",
        },
        { label: "Skip", description: "Do nothing" },
      ],
    },
  ]);
  expect(formatted).toContain(
    "1. Report\n\n   Title: Login fails\n   \n   Body: A quote breaks login.\n2. Skip: Do nothing",
  );
  expect(formatted).toContain("3. Something else: reply in your own words.");
});
// agy's ask_question submits 1-based option values that differ from the labels shown.
const numberedQuestion = {
  id: "q1",
  header: "Question 1",
  question: "What should happen next?",
  options: [
    { label: "Add focused tests", description: "Add focused tests", value: "1" },
    { label: "Refactor the module", description: "Refactor the module", value: "2" },
  ],
};

describe("answers to questions whose option values differ from their labels", () => {
  it("shows the picked option labels, not the submitted values", () => {
    expect(getQuestionAnswerText("1", numberedQuestion)).toBe("Add focused tests");
    expect(getQuestionAnswerText(["1", "2"], numberedQuestion)).toBe(
      "Add focused tests, Refactor the module",
    );
    expect(
      getQuestionAnswerHistory(
        {
          requestId: "request-1",
          answers: { q1: "1" },
          attachmentsByQuestionId: {},
          questionTextById: { q1: "What should happen next?" },
        },
        [numberedQuestion],
      ).preview,
    ).toBe("Add focused tests");
  });
});

describe("answers with attached files", () => {
  const img = {
    type: "image" as const,
    id: "a",
    name: "screen.png",
    mimeType: "image/png",
    sizeBytes: 1,
  };
  const doc = {
    type: "file" as const,
    id: "b",
    name: 'spec "1".pdf',
    mimeType: "application/pdf",
    sizeBytes: 1,
  };
  const imgLine = 'Attached image "screen.png": "/srv/a.png"';
  const docLine =
    'Attached file "spec \\"1\\".pdf": "/srv/b.pdf" (text extracted to: "/srv/b.pdf.txt")';
  const text = (answer: unknown, attachments: ReadonlyArray<typeof img | typeof doc>) =>
    getQuestionAnswerHistory(
      { requestId: "r", answers: { q1: answer }, attachmentsByQuestionId: { q1: attachments } },
      [numberedQuestion],
    ).entries[0]?.text;

  it("hides the file paths the server appended for the provider", () => {
    expect(text(`My note\n\n${imgLine}\n${docLine}`, [img, doc])).toBe("My note");
    expect(text(["1", `${imgLine}\n${docLine}`], [img, doc])).toBe("Add focused tests");
    expect(text(imgLine, [img])).toBe("");
  });

  it("keeps text the user typed that only looks like a path line", () => {
    expect(text(imgLine, [])).toBe(imgLine);
    // Answers by message carry no appended paths, so a typed line naming the attachment stays.
    const typed = 'Attached image "screen.png": "/tmp/original.png"';
    expect(text(typed, [img])).toBe(typed);
    expect(text(`My note\n${imgLine}`, [img])).toBe(`My note\n${imgLine}`);
  });
});
