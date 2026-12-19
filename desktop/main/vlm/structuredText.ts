import { stripQwenReasoning } from "../scriptProjects/stripQwenReasoning";

type JsonRecord = Record<string, unknown>;

// The model ran but failed to produce an answer. Missing models, connection
// failures and cancellations still surface to the caller.
export class TextGenerationError extends Error {}

export const parseAdaptationOutput = (answer: string): JsonRecord | null => {
  try {
    const parsed = JSON.parse(stripQwenReasoning(answer)) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as JsonRecord)
      : null;
  } catch {
    return null;
  }
};

// The local text runtime requires a JSON object even for prose responses.
export const requestPromptText = async (
  run: (prompt: string) => Promise<string>,
  prompt: string,
  field: "adapted_prompt" | "enhanced_prompt"
): Promise<string | null> => {
  const request = `${prompt}\n\nReturn the complete result as the only string field "${field}" in a JSON object. Preserve line breaks as escaped newlines.`;
  const read = (raw: string) => {
    const text = parseAdaptationOutput(raw)?.[field];
    return typeof text === "string" && text.trim() ? text.trim() : null;
  };
  return (
    read(await run(request)) ??
    read(
      await run(
        `${request}\nRetry: Return only valid JSON with a non-empty "${field}" string.`
      )
    )
  );
};
