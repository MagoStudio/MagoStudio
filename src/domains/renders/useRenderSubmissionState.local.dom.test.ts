import { minimaxH3MaxVideoToVideoModel } from "@models/video/minimaxH3MaxVideoToVideoModel";
import { renderHook } from "@testing-library/react";
import { atom } from "jotai";
import { describe, expect, it, vi } from "vitest";

const { renderSettingsAtoms } = vi.hoisted(() => ({
  renderSettingsAtoms: { value: {} as Record<string, unknown> }
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}));
vi.mock("@context/IsReferenceImageUploading", () => ({
  useIsReferenceImageUploading: () => ({ isReferenceImageUploading: false })
}));
vi.mock("@domains/onboarding/useIsOnboardingActive", () => ({
  useIsOnboardingActive: () => false
}));
vi.mock("@domains/payment/useBalance", () => ({
  useBalance: () => ({ data: { amount: 100_000 } })
}));
vi.mock("@domains/payment/useCurrentSubscription", () => ({
  useCurrentSubscription: () => ({
    subscription: undefined,
    doesSubscriptionGrantAccess: true,
    isLoading: false
  })
}));
vi.mock("@hooks/payment/useRelaxedAllowedModels", () => ({
  useRelaxedAllowedModels: () => []
}));
vi.mock("@domains/project/useSelectedProjectId", () => ({
  useSelectedProjectId: () => "project-1"
}));
vi.mock("@domains/renders/useRendersInProgress", () => ({
  useRendersInProgress: () => ({ data: undefined })
}));
vi.mock("@domains/shot/useSelectedShotId", () => ({
  useSelectedShotId: () => ({ selectedShotId: "shot-1" })
}));
vi.mock("@domains/shot/useShotMaxFrames", () => ({
  useShotMaxFrames: () => 120
}));
vi.mock("@domains/track/useFilteredAndSortedTracks", () => ({
  useFilteredAndSortedTracks: () => ({
    data: { videoTrack: undefined, tracks: [] }
  })
}));
vi.mock("@/domains/track/useGetTrackById", () => ({
  useGetTrackById: () => ({ data: undefined })
}));
vi.mock("@domains/videoPlayer/useFpsForShot", () => ({
  useFpsForShot: () => ({ fps: 24 })
}));
vi.mock("@store/atoms", async () => {
  const { atom: createAtom } = await import("jotai");
  const inputTrackIdAtom = createAtom<string | undefined>(undefined);
  return { useInputTrackIdAtom: () => inputTrackIdAtom };
});
vi.mock("@store/cropStore", () => ({
  useShotCrop: () => ({ crop: undefined })
}));
vi.mock("@store/renderSettingsStore", () => ({
  useRenderSettingsAtoms: () => renderSettingsAtoms.value
}));
vi.mock("./useAdjustedFrameRange", () => ({
  useAdjustedFrameRange: () => [0, 119]
}));
vi.mock("./useRenderDurationLimits", () => ({
  useRenderDurationLimits: () => ({ minFrames: 1, maxFrames: 360 })
}));
vi.mock("./useRenderImageDimensions", () => ({
  useRenderImageDimensions: () => []
}));
vi.mock("@domains/asset/useImageAssets", () => ({
  useImageAssets: ({ assetIds }: { assetIds: string[] }) => ({
    data: assetIds.map((id) => ({
      asset: { id, data: { size: [1024, 1024] } }
    }))
  })
}));

import { useRenderSubmissionState } from "./useRenderSubmissionState.local";

const readCreditsWithReferenceImages = (referenceImageCount: number) => {
  renderSettingsAtoms.value = {
    renderSettingsValuesAtom: atom({ resolution: "480P", prompt: "A cat" }),
    selectedModelAtom: atom(minimaxH3MaxVideoToVideoModel),
    sourceImagesAtom: atom(
      Array.from({ length: referenceImageCount }, (_, index) => ({
        type: "reference_frame",
        asset_id: `reference-${index}`
      }))
    )
  };
  const { result } = renderHook(() => useRenderSubmissionState());
  return result.current.range.estimate.credits;
};

describe("useRenderSubmissionState on the desktop", () => {
  it("counts every reference image in the MiniMax H3 Max price", () => {
    const creditsByReferenceImageCount = [0, 3, 9].map(
      readCreditsWithReferenceImages
    );

    expect(creditsByReferenceImageCount).toEqual([852, 978, 1228]);
  });
});
