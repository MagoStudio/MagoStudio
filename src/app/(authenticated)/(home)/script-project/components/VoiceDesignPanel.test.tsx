import { QueryClient } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

import { backendApiClient } from "@/lib/backend-api-client";
import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { VoiceDesignPanel } from "./VoiceDesignPanel";

afterEach(() => vi.restoreAllMocks());

const DESCRIPTION =
  "A warm, raspy old fisherman with a slow Irish lilt and a smile in his voice";

const readyVoice = (overrides = {}) => ({
  asset_id: "voice-1",
  name: "Old Tom",
  voice_id: null,
  source: "designed",
  status: "draft",
  design: {
    pinned: null,
    versions: [
      {
        asset_id: "version-1",
        number: 1,
        description: DESCRIPTION,
        text: null,
        enhance: false,
        status: "ready",
        previews: ["g1", "g2", "g3"].map((id) => ({
          generated_voice_id: id,
          url: `https://signed/${id}.mp3`,
          kept: false,
          pinned: false
        }))
      }
    ]
  },
  ...overrides
});

const renderPanelWithUnmount = (props = {}) => {
  const onChooseVoice = vi.fn();
  const { unmount } = renderWithProviders(
    <VoiceDesignPanel
      characterName="Old Tom"
      characterLayerId="layer-tom"
      defaultDescription=""
      savedLibraryVoiceAssetId={null}
      selectedVoiceId={null}
      isDisabled={false}
      onChooseVoice={onChooseVoice}
      {...props}
    />,
    { queryClient: new QueryClient() }
  );
  return { onChooseVoice, unmount };
};

const renderPanel = (props = {}) => {
  const onChooseVoice = vi.fn();
  renderWithProviders(
    <VoiceDesignPanel
      characterName="Old Tom"
      characterLayerId="layer-tom"
      defaultDescription=""
      savedLibraryVoiceAssetId={null}
      selectedVoiceId={null}
      isDisabled={false}
      onChooseVoice={onChooseVoice}
      {...props}
    />,
    { queryClient: new QueryClient() }
  );
  return { onChooseVoice };
};

test("generates a designed voice, lists its previews, and uses the one picked", async () => {
  const user = userEvent.setup();
  const post = vi.spyOn(backendApiClient, "post").mockResolvedValue({
    data: {
      voice: { asset_id: "voice-1", name: "Old Tom", status: "draft" },
      version: {
        asset_id: "version-1",
        number: 1,
        description: DESCRIPTION,
        status: "pending"
      },
      reused: false
    }
  });
  vi.spyOn(backendApiClient, "get").mockResolvedValue({ data: readyVoice() });
  const put = vi.spyOn(backendApiClient, "put").mockResolvedValue({
    data: readyVoice({ voice_id: "eleven-g2", status: "ready" })
  });
  const { onChooseVoice } = renderPanel();

  await user.type(screen.getByTestId("voice-design-description"), DESCRIPTION);
  await user.click(screen.getByTestId("voice-design-generate"));

  expect(post).toHaveBeenCalledWith("/voices", {
    mode: "design",
    name: "Old Tom",
    character_layer_id: "layer-tom",
    description: DESCRIPTION,
    text: null,
    enhance: false
  });
  await screen.findByTestId("voice-design-preview-1-3");
  await user.click(screen.getByTestId("voice-design-preview-1-2"));

  expect(put).toHaveBeenCalledWith("/voices/voice-1/design/pin", {
    version_asset_id: "version-1",
    generated_voice_id: "g2"
  });
  await waitFor(() =>
    expect(onChooseVoice).toHaveBeenCalledWith({
      provider: "elevenlabs",
      voice_id: "eleven-g2",
      library_voice_asset_id: "voice-1",
      name: "Old Tom",
      preview_url: null
    })
  );
});

test("a description shorter than the provider allows cannot be generated", async () => {
  const user = userEvent.setup();
  renderPanel();
  await user.type(screen.getByTestId("voice-design-description"), "too short");
  expect(screen.getByTestId("voice-design-generate")).toBeDisabled();
});

test("another version of a designed voice is added to it", async () => {
  const user = userEvent.setup();
  vi.spyOn(backendApiClient, "get").mockResolvedValue({ data: readyVoice() });
  const post = vi.spyOn(backendApiClient, "post").mockResolvedValue({
    data: {
      voice: { asset_id: "voice-1", name: "Old Tom" },
      version: {
        asset_id: "version-2",
        number: 2,
        description: DESCRIPTION,
        status: "pending"
      }
    }
  });
  renderPanel({ savedLibraryVoiceAssetId: "voice-1" });
  await screen.findByTestId("voice-design-version-1");
  await user.type(screen.getByTestId("voice-design-description"), " Gruffer.");
  await user.click(screen.getByTestId("voice-design-generate"));
  expect(post.mock.calls[0][0]).toBe("/voices/voice-1/design/versions");
});

test("a saved cloned voice is not given versions: generating designs a new voice", async () => {
  const user = userEvent.setup();
  vi.spyOn(backendApiClient, "get").mockResolvedValue({
    data: {
      asset_id: "cloned-1",
      name: "Recorded",
      voice_id: "v",
      source: "cloned",
      status: "ready"
    }
  });
  const post = vi.spyOn(backendApiClient, "post").mockResolvedValue({
    data: {
      voice: { asset_id: "voice-2", name: "Old Tom" },
      version: {
        asset_id: "version-1",
        number: 1,
        description: DESCRIPTION,
        status: "pending"
      }
    }
  });
  renderPanel({ savedLibraryVoiceAssetId: "cloned-1" });
  await user.type(screen.getByTestId("voice-design-description"), DESCRIPTION);
  await user.click(screen.getByTestId("voice-design-generate"));
  expect(post.mock.calls[0][0]).toBe("/voices");
});

const libraryWith = (mine: object[]) =>
  vi
    .spyOn(backendApiClient, "get")
    .mockImplementation(async (url) =>
      url === "/voices"
        ? { data: { mine, library: [] } }
        : { data: readyVoice() }
    );

test("a design never used on the character is found again when the dialog reopens", async () => {
  libraryWith([
    {
      asset_id: "voice-1",
      name: "Old Tom",
      source: "designed",
      status: "draft",
      character_layer_id: "layer-tom"
    }
  ]);
  renderPanel();
  expect(await screen.findByTestId("voice-design-version-1")).toBeVisible();
});

test("a design made for another character with the same name is not shown", async () => {
  libraryWith([
    {
      asset_id: "voice-9",
      name: "Old Tom",
      source: "designed",
      status: "draft",
      character_layer_id: "layer-of-another-project"
    }
  ]);
  renderPanel({ defaultDescription: DESCRIPTION });
  await waitFor(() =>
    expect(screen.getByTestId("voice-design-generate")).not.toBeDisabled()
  );
  expect(
    screen.queryByTestId("voice-design-version-1")
  ).not.toBeInTheDocument();
});

test("generate waits for the character's saved design to load", async () => {
  vi.spyOn(backendApiClient, "get").mockReturnValue(new Promise(() => {}));
  renderPanel({
    savedLibraryVoiceAssetId: "voice-1",
    defaultDescription: DESCRIPTION
  });
  expect(screen.getByTestId("voice-design-generate")).toBeDisabled();
});

test("a failure the backend gave no reason for still says it failed", async () => {
  const user = userEvent.setup();
  libraryWith([]);
  vi.spyOn(backendApiClient, "post").mockRejectedValue(
    new Error("Network Error")
  );
  renderPanel({ defaultDescription: DESCRIPTION });
  await waitFor(() =>
    expect(screen.getByTestId("voice-design-generate")).not.toBeDisabled()
  );
  await user.click(screen.getByTestId("voice-design-generate"));
  expect(
    await screen.findByText("The request failed. Try again.")
  ).toBeVisible();
});

test("a voice used just before the dialog closes is still saved on the character", async () => {
  const user = userEvent.setup();
  libraryWith([]);
  let finishPin: (value: unknown) => void = () => {};
  vi.spyOn(backendApiClient, "put").mockReturnValue(
    new Promise((resolve) => {
      finishPin = resolve;
    })
  );
  const { onChooseVoice, unmount } = renderPanelWithUnmount({
    savedLibraryVoiceAssetId: "voice-1"
  });
  await user.click(await screen.findByTestId("voice-design-preview-1-1"));
  unmount();
  finishPin({ data: readyVoice({ voice_id: "eleven-g1", status: "ready" }) });
  await waitFor(() =>
    expect(onChooseVoice).toHaveBeenCalledWith(
      expect.objectContaining({ voice_id: "eleven-g1" })
    )
  );
});
