import { useUser } from "@platform/identity";
import { buildUserScopedStorageKey } from "@store/utils/buildUserScopedStorageKey";
import { useSyncExternalStore } from "react";

type SheetImageReview = {
  viewedSheetImageIds: string[];
  isSheetImageBaselineRecorded: boolean;
};

const SHEET_IMAGE_REVIEW_STORAGE_NAME = "sheet-image-review";
const SHEET_IMAGE_REVIEW_CHANGED_EVENT = "mago:sheet-image-review";
const SHEET_IMAGE_REVIEW_BEFORE_FIRST_VISIT_JSON = JSON.stringify({
  viewedSheetImageIds: [],
  isSheetImageBaselineRecorded: false
} satisfies SheetImageReview);

const readStoredSheetImageReviewJson = (storageKey: string | undefined) => {
  if (!storageKey) return SHEET_IMAGE_REVIEW_BEFORE_FIRST_VISIT_JSON;
  try {
    return (
      window.localStorage.getItem(storageKey) ??
      SHEET_IMAGE_REVIEW_BEFORE_FIRST_VISIT_JSON
    );
  } catch {
    return SHEET_IMAGE_REVIEW_BEFORE_FIRST_VISIT_JSON;
  }
};

const parseSheetImageReview = (storedJson: string): SheetImageReview => {
  try {
    const parsed = JSON.parse(storedJson);
    return {
      viewedSheetImageIds: Array.isArray(parsed?.viewedSheetImageIds)
        ? parsed.viewedSheetImageIds.filter(
            (assetId: unknown) => typeof assetId === "string"
          )
        : [],
      isSheetImageBaselineRecorded:
        parsed?.isSheetImageBaselineRecorded === true
    };
  } catch {
    return { viewedSheetImageIds: [], isSheetImageBaselineRecorded: false };
  }
};

export const useSheetImageReview = (projectId: string | undefined) => {
  const { user } = useUser();
  const storageKey = buildUserScopedStorageKey(
    SHEET_IMAGE_REVIEW_STORAGE_NAME,
    { level: "project", userId: user?.id, projectId }
  );
  const subscribeToSheetImageReview = (onChange: () => void) => {
    if (!storageKey) return () => {};
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey) onChange();
    };
    const onSheetImageReviewChanged = (event: Event) => {
      if ((event as CustomEvent).detail === storageKey) onChange();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(
      SHEET_IMAGE_REVIEW_CHANGED_EVENT,
      onSheetImageReviewChanged
    );
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(
        SHEET_IMAGE_REVIEW_CHANGED_EVENT,
        onSheetImageReviewChanged
      );
    };
  };
  const storedSheetImageReviewJson = useSyncExternalStore(
    subscribeToSheetImageReview,
    () => readStoredSheetImageReviewJson(storageKey),
    () => SHEET_IMAGE_REVIEW_BEFORE_FIRST_VISIT_JSON
  );
  const sheetImageReview = parseSheetImageReview(storedSheetImageReviewJson);
  const viewedSheetImageIds = new Set(sheetImageReview.viewedSheetImageIds);

  const updateSheetImageReview = (
    change: (current: SheetImageReview) => SheetImageReview
  ) => {
    if (!storageKey) return;
    try {
      const current = parseSheetImageReview(
        readStoredSheetImageReviewJson(storageKey)
      );
      window.localStorage.setItem(storageKey, JSON.stringify(change(current)));
      window.dispatchEvent(
        new CustomEvent(SHEET_IMAGE_REVIEW_CHANGED_EVENT, {
          detail: storageKey
        })
      );
    } catch {
      return;
    }
  };

  return {
    isSheetImageReviewStorageReady: storageKey !== undefined,
    viewedSheetImageIds,
    isSheetImageBaselineRecorded: sheetImageReview.isSheetImageBaselineRecorded,
    recordSheetImageBaseline: (succeededSheetImageIds: string[]) =>
      updateSheetImageReview((current) => {
        if (current.isSheetImageBaselineRecorded) return current;
        return {
          viewedSheetImageIds: [
            ...new Set([
              ...current.viewedSheetImageIds,
              ...succeededSheetImageIds
            ])
          ],
          isSheetImageBaselineRecorded: true
        };
      }),
    markSheetImageViewed: (assetId: string) => {
      if (viewedSheetImageIds.has(assetId)) return;
      updateSheetImageReview((current) => ({
        ...current,
        viewedSheetImageIds: [...current.viewedSheetImageIds, assetId]
      }));
    }
  };
};
