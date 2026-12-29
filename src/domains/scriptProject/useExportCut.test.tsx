import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import { useExportCut } from "./useExportCut";

const mocks = vi.hoisted(() => ({
  signedIn: false,
  origin: "cloud",
  dryRun: vi.fn(),
  zip: vi.fn(),
  post: vi.fn()
}));

vi.mock("@/platform/cloudAccount", () => ({
  isCloudAccountActive: () => mocks.signedIn
}));
vi.mock("@domains/project/useProject", () => ({
  useProject: () => ({ data: { origin: mocks.origin } })
}));
vi.mock("./data/useProjectCutExportDryRun", () => ({
  useProjectCutExportDryRun: mocks.dryRun
}));
vi.mock("./api/postProjectCutExport", () => ({
  postProjectCutExport: mocks.post
}));
vi.mock("./useDownloadCut", () => ({
  useDownloadCut: () => ({ downloadCut: mocks.zip, downloadableShotCount: 1 })
}));

const renderExport = () => {
  const client = new QueryClient();
  return renderHook(() => useExportCut("project", [], null), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
  });
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.dryRun.mockReturnValue({});
  mocks.origin = "cloud";
  mocks.signedIn = false;
});

it("offers only separate files for an offline cached cloud cut", async () => {
  const { result } = renderExport();
  expect(mocks.dryRun).toHaveBeenCalledWith(null);
  expect(result.current.canDownloadCombinedVideo).toBe(false);
  await act(() => result.current.downloadCutAsZipAndDismiss());
  expect(mocks.zip).toHaveBeenCalledOnce();
  expect(mocks.post).not.toHaveBeenCalled();
});

it.each([
  ["local", false],
  ["cloud", true]
] as const)(
  "offers a combined video for a %s Project when stitching is available",
  (origin, signedIn) => {
    mocks.signedIn = signedIn;
    mocks.origin = origin;
    const { result } = renderExport();
    expect(mocks.dryRun).toHaveBeenCalledWith("project");
    expect(result.current.canDownloadCombinedVideo).toBe(true);
  }
);

it("honors a dry run refusal even when signed in", () => {
  mocks.signedIn = true;
  mocks.dryRun.mockReturnValue({
    data: { refused: [{ reason: "missing_pinned_video", sequence_ids: [1] }] }
  });
  expect(renderExport().result.current.canDownloadCombinedVideo).toBe(false);
});
