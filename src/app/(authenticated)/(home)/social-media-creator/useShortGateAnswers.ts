import { saveEntryForMostRecentShorts } from "@domains/socialMediaCreator/utils/saveEntryForMostRecentShorts";
import { ShortGate } from "@schemas/short";
import { useLocalStorage } from "usehooks-ts";

const SHORT_GATE_ANSWERS_STORAGE_KEY =
  "social-media-creator-short-gate-answers";
const NO_GATE_ANSWERS: ShortGateAnswer[] = [];

export type ShortGateAnswer = {
  gate: ShortGate;
  credits: number;
  afterDisplayedMessageCount: number;
};

export const useShortGateAnswers = (shortId: string | undefined) => {
  const [gateAnswersByShortId, setGateAnswersByShortId] = useLocalStorage<
    Record<string, ShortGateAnswer[]>
  >(SHORT_GATE_ANSWERS_STORAGE_KEY, {});

  const gateAnswers = shortId
    ? (gateAnswersByShortId[shortId] ?? NO_GATE_ANSWERS)
    : NO_GATE_ANSWERS;

  const recordGateAnswer = (gateAnswer: ShortGateAnswer) => {
    if (!shortId) return;
    setGateAnswersByShortId((savedGateAnswersByShortId) => {
      const savedGateAnswers =
        savedGateAnswersByShortId[shortId] ?? NO_GATE_ANSWERS;
      const isAlreadyRecordedHere = savedGateAnswers.some(
        (savedGateAnswer) =>
          savedGateAnswer.gate === gateAnswer.gate &&
          savedGateAnswer.afterDisplayedMessageCount ===
            gateAnswer.afterDisplayedMessageCount
      );
      if (isAlreadyRecordedHere) return savedGateAnswersByShortId;
      return saveEntryForMostRecentShorts({
        entriesByShortId: savedGateAnswersByShortId,
        shortId,
        entry: [...savedGateAnswers, gateAnswer]
      });
    });
  };

  return { gateAnswers, recordGateAnswer };
};
