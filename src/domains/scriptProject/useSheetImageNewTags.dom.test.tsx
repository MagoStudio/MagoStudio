import { SheetImage } from "@schemas/scriptProject";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useRecordSheetImageBaseline } from "./useRecordSheetImageBaseline";
import { useSheetImageNewTags } from "./useSheetImageNewTags";

const signedInUser = vi.hoisted(() => ({
  current: { id: "user" } as { id: string } | undefined
}));
vi.mock("@platform/identity", () => ({
  useUser: () => ({ user: signedInUser.current })
}));

type RenderedSheetImage = Pick<SheetImage, "asset_id" | "source" | "status">;

const succeededRender = (assetId: string): RenderedSheetImage => ({
  asset_id: assetId,
  source: "render",
  status: "success"
});

const renderAssetsTabVisit = (images: RenderedSheetImage[]) =>
  renderHook(
    ({ visibleImages }) => {
      useRecordSheetImageBaseline("project", [{ images: visibleImages }]);
      return useSheetImageNewTags("project");
    },
    {
      initialProps: {
        visibleImages: images as SheetImage[]
      }
    }
  );

beforeEach(() => {
  window.localStorage.clear();
  signedInUser.current = { id: "user" };
});

describe("useSheetImageNewTags", () => {
  it("tags no version that already exists on the first visit", async () => {
    const oldVersion = succeededRender("hero-v1");
    const visit = renderAssetsTabVisit([oldVersion]);

    await waitFor(() =>
      expect(
        visit.result.current.isNewTagShownOnSheetImage(
          succeededRender("anything-rendered-later")
        )
      ).toBe(true)
    );
    expect(visit.result.current.isNewTagShownOnSheetImage(oldVersion)).toBe(
      false
    );
  });

  it("tags a version rendered after the first visit until it is viewed", async () => {
    const firstVisit = renderAssetsTabVisit([succeededRender("hero-v1")]);
    await waitFor(() =>
      expect(
        firstVisit.result.current.isNewTagShownOnSheetImage(
          succeededRender("hero-v2")
        )
      ).toBe(true)
    );
    firstVisit.unmount();

    const freshVersion = succeededRender("hero-v2");
    const laterVisit = renderAssetsTabVisit([
      succeededRender("hero-v1"),
      freshVersion
    ]);
    expect(
      laterVisit.result.current.isNewTagShownOnSheetImage(freshVersion)
    ).toBe(true);

    act(() => laterVisit.result.current.markSheetImageViewed("hero-v2"));

    expect(
      laterVisit.result.current.isNewTagShownOnSheetImage(freshVersion)
    ).toBe(false);
  });

  it("keeps a version rendered while away tagged when the signed-in user loads late", async () => {
    const firstVisit = renderAssetsTabVisit([succeededRender("hero-v1")]);
    await waitFor(() =>
      expect(
        firstVisit.result.current.isNewTagShownOnSheetImage(
          succeededRender("hero-v2")
        )
      ).toBe(true)
    );
    firstVisit.unmount();

    signedInUser.current = undefined;
    const versionRenderedWhileAway = succeededRender("hero-v2");
    const visibleImages = [
      succeededRender("hero-v1"),
      versionRenderedWhileAway
    ] as SheetImage[];
    const returnVisit = renderAssetsTabVisit(visibleImages);

    signedInUser.current = { id: "user" };
    returnVisit.rerender({ visibleImages });

    await waitFor(() =>
      expect(
        returnVisit.result.current.isNewTagShownOnSheetImage(
          versionRenderedWhileAway
        )
      ).toBe(true)
    );
  });

  it("tags nothing until the signed-in user loads and the baseline is recorded", async () => {
    signedInUser.current = undefined;
    const oldVersion = succeededRender("hero-v1");
    const visit = renderAssetsTabVisit([oldVersion]);
    expect(visit.result.current.isNewTagShownOnSheetImage(oldVersion)).toBe(
      false
    );

    signedInUser.current = { id: "user" };
    visit.rerender({ visibleImages: [oldVersion] as SheetImage[] });

    await waitFor(() =>
      expect(
        visit.result.current.isNewTagShownOnSheetImage(
          succeededRender("hero-v2")
        )
      ).toBe(true)
    );
    expect(visit.result.current.isNewTagShownOnSheetImage(oldVersion)).toBe(
      false
    );
  });
});
