import type { ShortChatMessage } from "@schemas/short";

export type ShortAgentQuestion = {
  messageBeforeQuestion: string;
  questionText: string | null;
  answerOptions: string[];
};

const PARAGRAPH_BREAK = /\n{2,}/;

const removeBoldMarks = (text: string) => text.replaceAll("**", "");

export const readShortAgentQuestion = ({
  content,
  question,
  options
}: Pick<
  ShortChatMessage,
  "content" | "question" | "options"
>): ShortAgentQuestion | null => {
  if (!options?.length) return null;
  const agentMessage = (content ?? "").trim();
  const paragraphs = agentMessage.split(PARAGRAPH_BREAK);
  const lastParagraph = paragraphs.at(-1) ?? "";
  const doesMessageEndWithQuestion = removeBoldMarks(lastParagraph)
    .trimEnd()
    .endsWith("?");
  const separateQuestion = question?.trim() || null;

  if (doesMessageEndWithQuestion)
    return {
      messageBeforeQuestion: paragraphs.slice(0, -1).join("\n\n"),
      questionText: removeBoldMarks(lastParagraph),
      answerOptions: options
    };
  return {
    messageBeforeQuestion: agentMessage,
    questionText: separateQuestion && removeBoldMarks(separateQuestion),
    answerOptions: options
  };
};
