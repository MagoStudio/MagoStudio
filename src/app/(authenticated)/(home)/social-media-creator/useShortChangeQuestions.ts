import { useState } from "react";

const SHORT_CHANGE_QUESTIONS_STORAGE_KEY =
  "social-media-creator-short-change-questions";
const NO_CHANGE_QUESTIONS: number[] = [];

type ChangeQuestionMessageCountsByShortId = Record<string, number[]>;

const readSavedChangeQuestions = (): ChangeQuestionMessageCountsByShortId => {
  const isRenderingOnServer = typeof window === "undefined";
  if (isRenderingOnServer) return {};
  try {
    return JSON.parse(
      window.localStorage.getItem(SHORT_CHANGE_QUESTIONS_STORAGE_KEY) ?? "{}"
    ) as ChangeQuestionMessageCountsByShortId;
  } catch (err) {
    console.warn("The saved change questions could not be read:", err);
    return {};
  }
};

export const useShortChangeQuestions = (shortId: string | undefined) => {
  const [changeQuestionsByShortId, setChangeQuestionsByShortId] =
    useState<ChangeQuestionMessageCountsByShortId>(readSavedChangeQuestions);

  const changeQuestionMessageCounts = shortId
    ? (changeQuestionsByShortId[shortId] ?? NO_CHANGE_QUESTIONS)
    : NO_CHANGE_QUESTIONS;

  const recordChangeQuestion = (afterDisplayedMessageCount: number) => {
    if (!shortId) return;
    const isAlreadyAskedHere = changeQuestionMessageCounts.includes(
      afterDisplayedMessageCount
    );
    if (isAlreadyAskedHere) return;
    const updatedChangeQuestions = {
      ...changeQuestionsByShortId,
      [shortId]: [...changeQuestionMessageCounts, afterDisplayedMessageCount]
    };
    setChangeQuestionsByShortId(updatedChangeQuestions);
    window.localStorage.setItem(
      SHORT_CHANGE_QUESTIONS_STORAGE_KEY,
      JSON.stringify(updatedChangeQuestions)
    );
  };

  return { changeQuestionMessageCounts, recordChangeQuestion };
};
