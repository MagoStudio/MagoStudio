import { ProjectSoundtrack } from "@schemas/scriptProject";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { backendApiClient } from "@/lib/backend-api-client";
import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { useTimelineSoundtrack } from "./useTimelineSoundtrack";

vi.mock("@/lib/backend-api-client", () => ({
  backendApiClient: { get: vi.fn() }
}));
vi.mock("@domains/project/useProject", () => ({
  useProject: () => ({ data: undefined })
}));
vi.mock("@domains/scriptProject/useProjectCut", () => ({
  useProjectCut: () => ({ data: undefined })
}));

const SOUNDTRACK_OF_EMPTY_CUT: ProjectSoundtrack = {
  pinned_asset_id: null,
  gain_db: -14,
  gain_db_min: -30,
  gain_db_max: 0,
  default_duration_s: 0,
  min_duration_s: 3,
  max_duration_s: 600,
  max_prompt_chars: 2000,
  credits: 1,
  versions: []
};

const TimelineSoundtrackLength: React.FC = () => {
  const timelineSoundtrack = useTimelineSoundtrack({
    projectId: "project-1",
    visibleShotCount: 1,
    totalDurationFrames: 0
  });
  return (
    <>
      <button onClick={timelineSoundtrack.openSoundtrackDialog}>open</button>
      <button
        onClick={timelineSoundtrack.openSoundtrackDialogWithPinnedVersionPrompt}
      >
        open with pinned prompt
      </button>
      <output>
        {timelineSoundtrack.soundtrack?.default_duration_s ?? "loading"}
      </output>
    </>
  );
};

describe("useTimelineSoundtrack", () => {
  beforeEach(() => vi.mocked(backendApiClient.get).mockReset());

  it.each(["open", "open with pinned prompt"])(
    "reads the video's current length again on '%s'",
    async (openButtonName) => {
      const user = userEvent.setup();
      vi.mocked(backendApiClient.get).mockResolvedValueOnce({
        data: SOUNDTRACK_OF_EMPTY_CUT
      });
      renderWithProviders(<TimelineSoundtrackLength />);
      expect(await screen.findByText("0")).toBeInTheDocument();

      vi.mocked(backendApiClient.get).mockResolvedValue({
        data: { ...SOUNDTRACK_OF_EMPTY_CUT, default_duration_s: 42 }
      });
      await user.click(screen.getByRole("button", { name: openButtonName }));

      expect(await screen.findByText("42")).toBeInTheDocument();
    }
  );
});
