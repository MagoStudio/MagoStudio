import { SoundtrackDialog } from "@app/(authenticated)/(home)/script-project/components/Soundtrack/SoundtrackDialog";
import { ProjectSoundtrack } from "@schemas/scriptProject";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { backendApiClient } from "@/lib/backend-api-client";
import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { useShortSoundtrack } from "./useShortSoundtrack";

vi.mock("@/lib/backend-api-client", () => ({
  backendApiClient: { get: vi.fn() }
}));

const SOUNDTRACK_BEFORE_THE_SHORT_HAS_SCENES: ProjectSoundtrack = {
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

const ShortWithSoundtrackDialog: React.FC = () => {
  const shortSoundtrack = useShortSoundtrack({ projectId: "short-1" });
  if (!shortSoundtrack.soundtrack) return null;
  return (
    <>
      <button onClick={shortSoundtrack.openSoundtrackDialog}>
        open soundtrack dialog
      </button>
      <SoundtrackDialog
        projectId="short-1"
        soundtrack={shortSoundtrack.soundtrack}
        isOpen={shortSoundtrack.isSoundtrackDialogOpen}
        draftSoundtrackPrompt={shortSoundtrack.draftSoundtrackPrompt}
        isSoundtrackComposeSubmitting={false}
        pinnedSoundtrackVersionId={null}
        chosenSoundtrackGainDb={null}
        onDraftSoundtrackPromptChange={shortSoundtrack.setDraftSoundtrackPrompt}
        onGenerateSoundtrack={shortSoundtrack.generateSoundtrack}
        onPinSoundtrackVersion={shortSoundtrack.pinSoundtrackVersion}
        onDownloadSoundtrackVersion={shortSoundtrack.downloadSoundtrackVersion}
        onClose={shortSoundtrack.closeSoundtrackDialog}
      />
    </>
  );
};

describe("useShortSoundtrack", () => {
  beforeEach(() => vi.mocked(backendApiClient.get).mockReset());

  it("lets the user generate a soundtrack when the short was first read before it had scenes", async () => {
    const user = userEvent.setup();
    vi.mocked(backendApiClient.get).mockResolvedValueOnce({
      data: SOUNDTRACK_BEFORE_THE_SHORT_HAS_SCENES
    });
    renderWithProviders(<ShortWithSoundtrackDialog />);
    const openButton = await screen.findByText("open soundtrack dialog");

    vi.mocked(backendApiClient.get).mockResolvedValue({
      data: {
        ...SOUNDTRACK_BEFORE_THE_SHORT_HAS_SCENES,
        default_duration_s: 42
      }
    });
    await user.click(openButton);
    await user.type(
      screen.getByTestId("script-project-soundtrack-prompt"),
      "Warm piano"
    );

    await waitFor(() =>
      expect(
        screen.getByTestId("script-project-generate-soundtrack-submit")
      ).toBeEnabled()
    );
  });
});
