import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { CutDownloadMenu } from "./CutDownloadMenu";

const renderCutDownloadMenu = (
  overrides: Partial<React.ComponentProps<typeof CutDownloadMenu>> = {}
) => {
  const onDownloadCombinedVideo = vi.fn();
  const onDownloadSeparateFiles = vi.fn();
  const screen = renderWithProviders(
    <CutDownloadMenu
      canCutBeCombinedIntoOneVideo
      isCutDownloadDisabled={false}
      isCutDownloading={false}
      onDownloadCombinedVideo={onDownloadCombinedVideo}
      onDownloadSeparateFiles={onDownloadSeparateFiles}
      {...overrides}
    />
  );
  return { screen, onDownloadCombinedVideo, onDownloadSeparateFiles };
};

describe("cut download menu", () => {
  it("opens from the Download button with Combined video first, then Separate files", async () => {
    const user = userEvent.setup();
    const { screen } = renderCutDownloadMenu();

    await user.click(screen.getByTestId("script-project-download-cut"));

    expect(
      screen.getAllByRole("menuitem").map((item) => item.dataset.testid)
    ).toEqual([
      "script-project-download-combined-video",
      "script-project-download-separate-files"
    ]);
  });

  it("downloads the combined video", async () => {
    const user = userEvent.setup();
    const { screen, onDownloadCombinedVideo } = renderCutDownloadMenu();

    await user.click(screen.getByTestId("script-project-download-cut"));
    await user.click(
      screen.getByTestId("script-project-download-combined-video")
    );

    expect(onDownloadCombinedVideo).toHaveBeenCalledOnce();
  });

  it("downloads every file separately, in one zip", async () => {
    const user = userEvent.setup();
    const { screen, onDownloadSeparateFiles } = renderCutDownloadMenu();

    await user.click(screen.getByTestId("script-project-download-cut"));
    await user.click(
      screen.getByTestId("script-project-download-separate-files")
    );

    expect(onDownloadSeparateFiles).toHaveBeenCalledOnce();
  });

  it("disables Combined video when the cut cannot be combined", async () => {
    const user = userEvent.setup();
    const { screen } = renderCutDownloadMenu({
      canCutBeCombinedIntoOneVideo: false
    });

    await user.click(screen.getByTestId("script-project-download-cut"));

    expect(
      screen.getByTestId("script-project-download-combined-video")
    ).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByTestId("script-project-download-separate-files")
    ).not.toHaveAttribute("aria-disabled");
  });
});
