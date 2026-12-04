import {
  CutExportDispatchSchema,
  ProjectCutSchema
} from "@schemas/scriptProject";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useExportCutWithSoundtrack } from "./useExportCutWithSoundtrack";

const mocks = vi.hoisted(() => ({
  postProjectCutExport: vi.fn(),
  getProjectCut: vi.fn(),
  waitForCutExportUrl: vi.fn(),
  downloadFile: vi.fn(),
  showErrorToast: vi.fn()
}));

vi.mock("./api/postProjectCutExport", () => ({
  postProjectCutExport: mocks.postProjectCutExport
}));
vi.mock("./api/getProjectCut", () => ({ getProjectCut: mocks.getProjectCut }));
vi.mock("./utils/waitForCutExportUrl", () => ({
  waitForCutExportUrl: mocks.waitForCutExportUrl
}));
vi.mock("@hooks/files/utils", () => ({ downloadFile: mocks.downloadFile }));
vi.mock("@store/useToast", () => ({
  useToast: () => ({ showErrorToast: mocks.showErrorToast })
}));
vi.mock("@domains/project/useProject", () => ({
  useProject: () => ({ data: { name: "The Duel" } })
}));

const PROJECT_ID = "project-1";
const MIXED_URL = "https://cdn.example.com/mixed.mp4";

const dispatch = (fields: Record<string, unknown>) =>
  CutExportDispatchSchema.parse(fields);

const renderExportHook = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useExportCutWithSoundtrack(PROJECT_ID), { wrapper });
};

describe("useExportCutWithSoundtrack", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((mock) => mock.mockReset());
  });

  it("asks for the soundtrack mix at the chosen volume and downloads it", async () => {
    mocks.postProjectCutExport.mockResolvedValue(
      dispatch({ plan_id: "plan-2" })
    );
    mocks.waitForCutExportUrl.mockResolvedValue(MIXED_URL);
    const { result } = renderExportHook();

    await act(() => result.current.downloadCutWithSoundtrack(-12));

    expect(mocks.postProjectCutExport).toHaveBeenCalledWith({
      projectId: PROJECT_ID,
      isDryRun: false,
      soundtrack: { gainDb: -12 }
    });
    expect(mocks.waitForCutExportUrl).toHaveBeenCalledWith({
      projectId: PROJECT_ID,
      planId: "plan-2",
      variant: "with_soundtrack"
    });
    expect(mocks.downloadFile).toHaveBeenCalledWith(
      MIXED_URL,
      "The Duel - with soundtrack.mp4"
    );
  });

  it("downloads the existing mix straight away when nothing changed", async () => {
    mocks.postProjectCutExport.mockResolvedValue(
      dispatch({ reused: true, asset_id: "asset-2" })
    );
    mocks.getProjectCut.mockResolvedValue(
      ProjectCutSchema.parse({
        project_id: PROJECT_ID,
        export: {
          url: "https://cdn.example.com/cut.mp4",
          with_soundtrack: { url: MIXED_URL, gain_db: -14 }
        }
      })
    );
    const { result } = renderExportHook();

    await act(() => result.current.downloadCutWithSoundtrack(-14));

    expect(mocks.waitForCutExportUrl).not.toHaveBeenCalled();
    expect(mocks.downloadFile).toHaveBeenCalledWith(
      MIXED_URL,
      "The Duel - with soundtrack.mp4"
    );
  });

  it("shows the backend's reason when no soundtrack is ready to mix", async () => {
    mocks.postProjectCutExport.mockResolvedValue(
      dispatch({ message: "No soundtrack is pinned" })
    );
    const { result } = renderExportHook();

    await act(() => result.current.downloadCutWithSoundtrack(-14));

    expect(mocks.showErrorToast).toHaveBeenCalledWith({
      message: "No soundtrack is pinned"
    });
    expect(mocks.downloadFile).not.toHaveBeenCalled();
  });

  it("remixes on Apply without downloading", async () => {
    mocks.postProjectCutExport.mockResolvedValue(
      dispatch({ plan_id: "plan-3" })
    );
    mocks.waitForCutExportUrl.mockResolvedValue(MIXED_URL);
    const { result } = renderExportHook();

    await act(() => result.current.applySoundtrackGain(-8));

    expect(mocks.postProjectCutExport).toHaveBeenCalledWith(
      expect.objectContaining({ soundtrack: { gainDb: -8 } })
    );
    expect(mocks.downloadFile).not.toHaveBeenCalled();
    expect(result.current.isApplyingSoundtrackGain).toBe(false);
  });
});
