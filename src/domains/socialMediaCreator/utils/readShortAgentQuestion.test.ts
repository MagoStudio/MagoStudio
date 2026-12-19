import { describe, expect, it } from "vitest";

import { readShortAgentQuestion } from "./readShortAgentQuestion";

const ANSWER_OPTIONS = ["The grey one", "The black one"];

describe("readShortAgentQuestion", () => {
  it("is null when the message has no answers to choose from", () => {
    expect(
      readShortAgentQuestion({ content: "Which cat?", options: null })
    ).toBeNull();
    expect(
      readShortAgentQuestion({ content: "Which cat?", options: [] })
    ).toBeNull();
  });

  it("uses the last paragraph as the question when it asks one", () => {
    expect(
      readShortAgentQuestion({
        content:
          "There are two cats in the story.\n\nWhich **cat** do you mean?",
        question: "Which cat?",
        options: ANSWER_OPTIONS
      })
    ).toEqual({
      messageBeforeQuestion: "There are two cats in the story.",
      questionText: "Which cat do you mean?",
      answerOptions: ANSWER_OPTIONS
    });
  });

  it("sees a question written in bold", () => {
    expect(
      readShortAgentQuestion({
        content: "There are two cats.\n\n**Which cat do you mean?**",
        question: "Which cat?",
        options: ANSWER_OPTIONS
      })
    ).toEqual({
      messageBeforeQuestion: "There are two cats.",
      questionText: "Which cat do you mean?",
      answerOptions: ANSWER_OPTIONS
    });
  });

  it("shows the separate question under a message that does not ask anything", () => {
    expect(
      readShortAgentQuestion({
        content: "There are two cats in the story.",
        question: "Which cat?",
        options: ANSWER_OPTIONS
      })
    ).toEqual({
      messageBeforeQuestion: "There are two cats in the story.",
      questionText: "Which cat?",
      answerOptions: ANSWER_OPTIONS
    });
  });

  it("shows the whole message with no heading when nothing is asked", () => {
    expect(
      readShortAgentQuestion({
        content: "Pick one of the cats.",
        question: null,
        options: ANSWER_OPTIONS
      })
    ).toEqual({
      messageBeforeQuestion: "Pick one of the cats.",
      questionText: null,
      answerOptions: ANSWER_OPTIONS
    });
  });

  it("never turns a list of the answers into the question", () => {
    const listOfDirections =
      "Here are two directions:\n\n1. *Noir* chase\n2. Comedy heist";
    expect(
      readShortAgentQuestion({
        content: listOfDirections,
        question: null,
        options: ANSWER_OPTIONS
      })
    ).toEqual({
      messageBeforeQuestion: listOfDirections,
      questionText: null,
      answerOptions: ANSWER_OPTIONS
    });
  });
});
