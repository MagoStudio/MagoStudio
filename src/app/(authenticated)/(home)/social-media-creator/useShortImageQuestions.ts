import { saveEntryForMostRecentShorts } from "@domains/socialMediaCreator/utils/saveEntryForMostRecentShorts";
import { ShortImage, ShortImageJob } from "@schemas/short";
import { useState } from "react";
import { useLocalStorage } from "usehooks-ts";

const ANSWERED_SHORT_IMAGE_IDS_STORAGE_KEY =
  "social-media-creator-answered-short-image-ids";
const NO_ANSWERED_IMAGE_IDS: string[] = [];

export const useShortImageQuestions = ({
  shortId,
  shortImages,
  areImageJobsEditable,
  changeImageJob
}: {
  shortId: string | undefined;
  shortImages: ShortImage[];
  areImageJobsEditable: boolean;
  changeImageJob: (
    image: ShortImage,
    chosenJob: ShortImageJob,
    onSaveFailed: () => void
  ) => void;
}) => {
  const [answeredImageIdsByShortId, setAnsweredImageIdsByShortId] =
    useLocalStorage<Record<string, string[]>>(
      ANSWERED_SHORT_IMAGE_IDS_STORAGE_KEY,
      {}
    );
  const [imageIdsAskedAboutAgain, setImageIdsAskedAboutAgain] = useState<
    string[]
  >([]);
  const answeredImageIds = shortId
    ? (answeredImageIdsByShortId[shortId] ?? NO_ANSWERED_IMAGE_IDS)
    : NO_ANSWERED_IMAGE_IDS;
  const isImageQuestionAnswered = (image: ShortImage) =>
    answeredImageIds.includes(image.asset_id) ||
    (image.by_user && !imageIdsAskedAboutAgain.includes(image.asset_id));
  const imageBeingAskedAbout = areImageJobsEditable
    ? (shortImages.find((image) => !isImageQuestionAnswered(image)) ?? null)
    : null;
  const isImageAskedAboutAlone =
    imageBeingAskedAbout !== null &&
    imageIdsAskedAboutAgain.includes(imageBeingAskedAbout.asset_id);
  const wasImageSetByUserBeforeThisRound = (image: ShortImage) =>
    image.by_user &&
    !answeredImageIds.includes(image.asset_id) &&
    !imageIdsAskedAboutAgain.includes(image.asset_id);
  const imagesAskedAboutInThisRound = isImageAskedAboutAlone
    ? [imageBeingAskedAbout]
    : shortImages.filter((image) => !wasImageSetByUserBeforeThisRound(image));
  const imageQuestionNumber = imageBeingAskedAbout
    ? imagesAskedAboutInThisRound.indexOf(imageBeingAskedAbout) + 1
    : 0;
  const imageQuestionCount = imagesAskedAboutInThisRound.length;

  const saveAnsweredImageIds = (
    listAnsweredImageIds: (savedImageIds: string[]) => string[]
  ) => {
    if (!shortId) return;
    setAnsweredImageIdsByShortId((savedImageIdsByShortId) =>
      saveEntryForMostRecentShorts({
        entriesByShortId: savedImageIdsByShortId,
        shortId,
        entry: listAnsweredImageIds(
          savedImageIdsByShortId[shortId] ?? NO_ANSWERED_IMAGE_IDS
        )
      })
    );
  };
  const forgetImageAnswer = (image: ShortImage) =>
    saveAnsweredImageIds((savedImageIds) =>
      savedImageIds.filter((imageId) => imageId !== image.asset_id)
    );
  const answerImageQuestion = (image: ShortImage, chosenJob: ShortImageJob) => {
    saveAnsweredImageIds((savedImageIds) => [...savedImageIds, image.asset_id]);
    changeImageJob(image, chosenJob, () => forgetImageAnswer(image));
  };
  const skipImageQuestions = () =>
    saveAnsweredImageIds(() => shortImages.map((image) => image.asset_id));
  const askAboutImageAgain = (image: ShortImage) => {
    forgetImageAnswer(image);
    setImageIdsAskedAboutAgain((imageIds) => [...imageIds, image.asset_id]);
  };

  return {
    imageBeingAskedAbout,
    imageQuestionNumber,
    imageQuestionCount,
    answerImageQuestion,
    skipImageQuestions,
    askAboutImageAgain: areImageJobsEditable ? askAboutImageAgain : null
  };
};
