import { act, renderHook } from "@testing-library/react";
import { expect, test } from "vitest";

import { useSheetImageReview } from "./useSheetImageReview";

test("mounts Director sheet review offline without a Clerk provider", () => {
  const { result, rerender } = renderHook(
    (id: string) => useSheetImageReview(id),
    { initialProps: "first" }
  );
  expect(result.current.isSheetImageReviewStorageReady).toBe(true);
  act(() => result.current.markSheetImageViewed("fox"));
  expect(result.current.viewedSheetImageIds.has("fox")).toBe(true);
  rerender("second");
  expect(result.current.viewedSheetImageIds.has("fox")).toBe(false);
});
