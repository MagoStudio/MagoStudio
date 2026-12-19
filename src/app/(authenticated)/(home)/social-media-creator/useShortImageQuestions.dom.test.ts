import { ShortImage } from "@schemas/short";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useShortImageQuestions } from "./useShortImageQuestions";

const SHORT_ID = "short-1";

const buildShortImage = (
  assetId: string,
  { isJobSetByUser = false } = {}
): ShortImage => ({
  asset_id: assetId,
  caption: null,
  job: "draw_from",
  subject: "Captain Mara",
  by_user: isJobSetByUser
});
const SHORT_IMAGES = [buildShortImage("captain"), buildShortImage("atrium")];

const renderImageQuestions = ({
  areImageJobsEditable = true,
  shortImages = SHORT_IMAGES
} = {}) => {
  const changeImageJob = vi.fn();
  const rendered = renderHook(
    (props: { shortImages: ShortImage[] }) =>
      useShortImageQuestions({
        shortId: SHORT_ID,
        shortImages: props.shortImages,
        areImageJobsEditable,
        changeImageJob
      }),
    { initialProps: { shortImages } }
  );
  return { ...rendered, changeImageJob };
};

describe("useShortImageQuestions", () => {
  beforeEach(() => localStorage.clear());

  it("saves a new answer and moves to the next image", () => {
    const { result, changeImageJob } = renderImageQuestions();
    expect(result.current.imageBeingAskedAbout).toBe(SHORT_IMAGES[0]);
    act(() => result.current.answerImageQuestion(SHORT_IMAGES[0], "style"));
    expect(changeImageJob).toHaveBeenCalledWith(
      SHORT_IMAGES[0],
      "style",
      expect.any(Function)
    );
    expect(result.current.imageBeingAskedAbout).toBe(SHORT_IMAGES[1]);
  });

  it("saves the Agent's pick too, so a later story change keeps it", () => {
    const { result, changeImageJob } = renderImageQuestions();
    act(() => result.current.answerImageQuestion(SHORT_IMAGES[0], "draw_from"));
    expect(changeImageJob).toHaveBeenCalledWith(
      SHORT_IMAGES[0],
      "draw_from",
      expect.any(Function)
    );
    expect(result.current.imageBeingAskedAbout).toBe(SHORT_IMAGES[1]);
  });

  it("keeps every pick when skipped", () => {
    const { result, changeImageJob } = renderImageQuestions();
    act(() => result.current.skipImageQuestions());
    expect(changeImageJob).not.toHaveBeenCalled();
    expect(result.current.imageBeingAskedAbout).toBeNull();
  });

  it("asks about one image alone after Change, then about none", () => {
    const { result } = renderImageQuestions();
    act(() => result.current.skipImageQuestions());
    act(() => result.current.askAboutImageAgain?.(SHORT_IMAGES[1]));
    expect(result.current.imageBeingAskedAbout).toBe(SHORT_IMAGES[1]);
    expect(result.current.imageQuestionNumber).toBe(1);
    expect(result.current.imageQuestionCount).toBe(1);
    act(() => result.current.answerImageQuestion(SHORT_IMAGES[1], "style"));
    expect(result.current.imageBeingAskedAbout).toBeNull();
  });

  it("remembers the answers after the page reloads", () => {
    const firstVisit = renderImageQuestions();
    act(() =>
      firstVisit.result.current.answerImageQuestion(SHORT_IMAGES[0], "style")
    );
    firstVisit.unmount();

    const { result } = renderImageQuestions();
    expect(result.current.imageBeingAskedAbout).toBe(SHORT_IMAGES[1]);
  });

  it("does not ask about an image whose use the user already set", () => {
    const { result } = renderImageQuestions({
      shortImages: [
        buildShortImage("captain", { isJobSetByUser: true }),
        SHORT_IMAGES[1]
      ]
    });
    expect(result.current.imageBeingAskedAbout).toBe(SHORT_IMAGES[1]);
  });

  it("asks again about an image the user set, after Change", () => {
    const imageSetByUser = buildShortImage("captain", { isJobSetByUser: true });
    const { result } = renderImageQuestions({
      shortImages: [imageSetByUser]
    });
    expect(result.current.imageBeingAskedAbout).toBeNull();
    act(() => result.current.askAboutImageAgain?.(imageSetByUser));
    expect(result.current.imageBeingAskedAbout).toBe(imageSetByUser);
  });

  it("asks again about an image whose answer could not be saved", () => {
    const { result, changeImageJob } = renderImageQuestions();
    act(() => result.current.answerImageQuestion(SHORT_IMAGES[0], "style"));
    expect(result.current.imageBeingAskedAbout).toBe(SHORT_IMAGES[1]);
    const reportSaveFailed = changeImageJob.mock.calls[0][2] as () => void;
    act(() => reportSaveFailed());
    expect(result.current.imageBeingAskedAbout).toBe(SHORT_IMAGES[0]);
  });

  it("numbers only the images it asks about", () => {
    const imageSetByUser = buildShortImage("captain", { isJobSetByUser: true });
    const { result } = renderImageQuestions({
      shortImages: [imageSetByUser, ...SHORT_IMAGES.slice(1)]
    });
    expect(result.current.imageQuestionNumber).toBe(1);
    expect(result.current.imageQuestionCount).toBe(1);
  });

  it("keeps counting an image after its answer is saved on the server", () => {
    const { result, rerender } = renderImageQuestions();
    act(() => result.current.answerImageQuestion(SHORT_IMAGES[0], "style"));
    rerender({
      shortImages: [
        buildShortImage("captain", { isJobSetByUser: true }),
        SHORT_IMAGES[1]
      ]
    });
    expect(result.current.imageQuestionNumber).toBe(2);
    expect(result.current.imageQuestionCount).toBe(2);
  });

  it("asks nothing after the story stop", () => {
    const { result } = renderImageQuestions({ areImageJobsEditable: false });
    expect(result.current.imageBeingAskedAbout).toBeNull();
    expect(result.current.askAboutImageAgain).toBeNull();
  });
});
