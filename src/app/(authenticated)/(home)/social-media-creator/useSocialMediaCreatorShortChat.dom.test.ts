import "@config/i18n";
import { FREE_STORY_IMAGE_MODEL } from "@domains/shorts/localStories";
import { Short, ShortChatMessage, ShortSchema } from "@schemas/short";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSocialMediaCreatorShortChat } from "./useSocialMediaCreatorShortChat";

const mocks = vi.hoisted(() => ({
  track: vi.fn(),
  useShortSoundtrack: vi.fn(() => ({})),
  createShort: vi.fn(),
  postShortChatMessage: vi.fn(),
  approveSceneRender: vi.fn(),
  origin: "cloud",
  shortId: undefined as string | undefined,
  short: undefined as unknown,
  shortChatMessages: [] as unknown[]
}));

vi.mock("@amplitude/analytics-browser", () => ({ track: mocks.track }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams({ origin: mocks.origin })
}));
vi.mock("@/platform/localDesktop", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/platform/localDesktop")>()),
  isLocalApp: true
}));
vi.mock("@domains/prompt/useTextModelRoute", () => ({
  useTextModelRoute: () => ({ isRoutePending: false, route: "cloud" })
}));
vi.mock("@domains/scriptProject/useLocalImageModelAvailability", () => ({
  useLocalImageSetup: () => ({ installed: [], checking: false })
}));
vi.mock("./useCreateStoryProject", () => ({
  useCreateStoryProject: () => vi.fn()
}));
vi.mock("@domains/payment/useBalance", () => ({
  useBalance: () => ({ data: { amount: 5000 } })
}));
vi.mock("@domains/project/useSelectedProjectId", () => ({
  useSelectedProjectId: () => mocks.shortId
}));
vi.mock("@domains/shorts/useApproveShortRender", () => ({
  useApproveShortRender: () => ({
    mutate: mocks.approveSceneRender,
    isPending: false
  })
}));
vi.mock("@domains/shorts/useContinueShort", () => ({
  useContinueShort: () => ({ mutate: vi.fn(), isPending: false })
}));
vi.mock("@domains/shorts/useCreateShort", () => ({
  useCreateShort: () => ({ mutateAsync: mocks.createShort, isPending: false })
}));
vi.mock("@domains/shorts/usePostShortChatMessage", () => ({
  usePostShortChatMessage: () => ({
    mutateAsync: mocks.postShortChatMessage,
    isPending: false
  })
}));
vi.mock("@domains/shorts/useSetShortImageJob", () => ({
  useSetShortImageJob: () => ({ mutate: vi.fn() })
}));
vi.mock("@domains/shorts/useShortSoundtrack", () => ({
  useShortSoundtrack: mocks.useShortSoundtrack
}));
vi.mock("@domains/shorts/useShort", () => ({
  useShort: () => ({
    data: mocks.short,
    dataUpdatedAt: 1,
    refetch: vi.fn(),
    isError: false,
    isFetching: false
  })
}));
vi.mock("@domains/shorts/useShortChat", () => ({
  useShortChat: () => ({ data: mocks.shortChatMessages, refetch: vi.fn() })
}));
vi.mock("@domains/shorts/useShortPromptDefaults", () => ({
  useShortPromptDefaults: () => ({ data: undefined, isError: false })
}));
vi.mock("@domains/shorts/useUpscaleShortVideo", () => ({
  useUpscaleShortVideo: () => ({ mutate: vi.fn(), isPending: false })
}));
vi.mock("@hooks/userLocalStorage/useIsTeamMember", () => ({
  useIsTeamMember: () => false
}));
vi.mock("./useSaveShortVideoThroughShareSheetOrDownload", () => ({
  useSaveShortVideoThroughShareSheetOrDownload: () => vi.fn()
}));
vi.mock("./useShortCastSheetGroups", () => ({
  useShortCastSheetGroups: () => []
}));
vi.mock("./useUploadShortChatImages", () => ({
  useUploadShortChatImages: () => ({ uploadShortChatImages: async () => [] })
}));

const FINISHED_VIDEO = {
  asset_id: "video-1",
  plan_id: null,
  variant: null,
  url: "https://cdn.example/video.mp4",
  thumbnail_url: null,
  message_id: null,
  created_at: null
};

const buildShort = (changes: Partial<Short>): Short => ({
  ...ShortSchema.parse({
    project_id: "short-a",
    name: "Pip",
    prompt: "A cat",
    source: "idea",
    target_duration_s: 30,
    warnings: [],
    pipeline: { plan_id: null, stage: null, status: "idle", error: null },
    cast: [],
    scenes: [],
    script: null,
    final: null,
    approval: null
  }),
  ...changes
});

const APPROVAL: Short["approval"] = {
  scenes: [1, 2, 3],
  seconds: 30,
  estimated_usd: 1,
  estimated_credits: 1512,
  reason: null
};

const buildMessage = (
  changes: Partial<ShortChatMessage>
): ShortChatMessage => ({
  id: "m1",
  role: "assistant",
  status: "COMPLETED",
  content: "Done",
  attachments: [],
  created_at: null,
  ...changes
});

const openShort = (
  short: Short,
  shortChatMessages: ShortChatMessage[] = []
) => {
  mocks.shortId = short.project_id;
  mocks.short = short;
  mocks.shortChatMessages = shortChatMessages;
};

const renderShortChat = () =>
  renderHook(() => useSocialMediaCreatorShortChat()).result;

const typeAndSend = async (
  shortChat: ReturnType<typeof renderShortChat>,
  typedText: string
) => {
  act(() => shortChat.current.setDraft(typedText));
  await act(async () => shortChat.current.sendDraft());
};

describe("Mago Stories events sent by the chat", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mocks.origin = "cloud";
    mocks.shortId = undefined;
    mocks.short = undefined;
    mocks.shortChatMessages = [];
    mocks.createShort.mockResolvedValue({ project_id: "short-new" });
    mocks.postShortChatMessage.mockResolvedValue({ id: "m9", status: "OK" });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("records the trend card an idea started from", async () => {
    const shortChat = renderShortChat();

    await act(async () =>
      shortChat.current.startWithTrendAsIdea({
        trendTitle: "Fruit and vegetable soap opera",
        trendPrompt: "Make a soap opera",
        isTrendAboutFriends: false
      })
    );

    expect(mocks.track.mock.calls).toEqual([
      [
        "stories_idea_sent",
        {
          project_id: "short-new",
          is_guest: false,
          idea_source: "trend_card",
          trend_title: "Fruit and vegetable soap opera",
          length_seconds: 30,
          mode: "manual",
          attached_image_count: 0
        }
      ]
    ]);
    expect(mocks.createShort).toHaveBeenCalledWith(
      expect.objectContaining({
        analytics: {
          idea_source: "trend_card",
          trend_title: "Fruit and vegetable soap opera",
          length_seconds: 30
        }
      })
    );
  });

  it("records a typed idea as the user's own, without its text", async () => {
    const shortChat = renderShortChat();

    await typeAndSend(shortChat, "A secret plot about Mika");

    expect(mocks.track).toHaveBeenCalledOnce();
    expect(mocks.track).toHaveBeenCalledWith(
      "stories_idea_sent",
      expect.objectContaining({ idea_source: "own_idea", trend_title: null })
    );
    expect(JSON.stringify(mocks.track.mock.calls)).not.toContain("Mika");
  });

  it("records an idea only once its short exists", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.createShort.mockRejectedValueOnce(new Error("backend down"));
    const shortChat = renderShortChat();

    await typeAndSend(shortChat, "A cat");
    expect(mocks.track).not.toHaveBeenCalled();

    await act(async () => shortChat.current.stepPrompt?.actions[0].onPress());
    expect(mocks.track).toHaveBeenCalledOnce();
  });

  it("records Generate in auto mode", () => {
    openShort(
      buildShort({
        mode: "auto",
        approval: APPROVAL,
        pipeline: {
          plan_id: null,
          stage: "scenes",
          status: "awaiting_approval",
          error: null
        }
      })
    );
    const shortChat = renderShortChat();

    act(() => shortChat.current.stepPrompt?.actions[0].onPress());

    expect(mocks.approveSceneRender).toHaveBeenCalledOnce();
    expect(mocks.track.mock.calls).toEqual([
      [
        "stories_generate_click",
        {
          project_id: "short-a",
          is_guest: false,
          credits: 1512,
          scene_count: 3,
          is_first_video: true
        }
      ]
    ]);
  });

  it("records Generate at the assets stop in manual mode, and not the earlier stops", () => {
    const atStop = (gate: "story" | "assets") =>
      buildShort({
        mode: "manual",
        approval: APPROVAL,
        exports: [FINISHED_VIDEO],
        next_step: {
          gate,
          label: gate,
          action: gate === "assets" ? "approve" : "continue",
          estimated_credits: gate === "assets" ? 1512 : 10,
          examples: []
        }
      });
    openShort(atStop("story"));
    const chatAtStoryStop = renderShortChat();
    act(() => chatAtStoryStop.current.gateQuestion?.goAhead());
    expect(mocks.track).not.toHaveBeenCalled();

    openShort(atStop("assets"));
    const chatAtAssetsStop = renderShortChat();
    act(() => chatAtAssetsStop.current.gateQuestion?.goAhead());

    expect(mocks.approveSceneRender).toHaveBeenCalledOnce();
    expect(mocks.track).toHaveBeenCalledOnce();
    expect(mocks.track).toHaveBeenCalledWith(
      "stories_generate_click",
      expect.objectContaining({ credits: 1512, is_first_video: false })
    );
  });

  it("numbers the changes sent after the first video, without their text", async () => {
    openShort(buildShort({ exports: [FINISHED_VIDEO] }), [
      buildMessage({ id: "m1", role: "user", content: "Add rain" }),
      buildMessage({ id: "m2" })
    ]);
    const shortChat = renderShortChat();

    await typeAndSend(shortChat, "Make the cat grey");

    expect(mocks.track.mock.calls).toEqual([
      [
        "stories_change_sent",
        { project_id: "short-a", is_guest: false, change_number: 2 }
      ]
    ]);
  });

  it("records nothing for a Story made on this computer", async () => {
    openShort(
      buildShort({ engine_id: "minimax_h3_local", exports: [FINISHED_VIDEO] })
    );
    const shortChat = renderShortChat();

    await typeAndSend(shortChat, "Make the cat grey");

    expect(mocks.postShortChatMessage).toHaveBeenCalledOnce();
    expect(mocks.track).not.toHaveBeenCalled();
  });

  it("records no change for a message sent before the first video", async () => {
    openShort(buildShort({}));
    const shortChat = renderShortChat();

    await typeAndSend(shortChat, "Make the cat grey");

    expect(mocks.postShortChatMessage).toHaveBeenCalledOnce();
    expect(mocks.track).not.toHaveBeenCalled();
  });

  it("records no change for a typed or pressed answer to the Agent's question", async () => {
    openShort(buildShort({ exports: [FINISHED_VIDEO] }), [
      buildMessage({ content: "Which cat?", options: ["Grey", "Black"] })
    ]);
    const shortChat = renderShortChat();

    await typeAndSend(shortChat, "The small one");
    await act(async () => shortChat.current.answerAgentQuestion("Grey"));

    expect(mocks.postShortChatMessage).toHaveBeenCalledTimes(2);
    expect(mocks.track).not.toHaveBeenCalled();
  });

  it("records no change when the message could not be sent", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.postShortChatMessage.mockRejectedValue(new Error("offline"));
    openShort(buildShort({ exports: [FINISHED_VIDEO] }));
    const shortChat = renderShortChat();

    await typeAndSend(shortChat, "Make the cat grey");

    expect(mocks.track).not.toHaveBeenCalled();
    expect(shortChat.current.draft).toBe("Make the cat grey");
  });
});

describe("soundtrack of a Story", () => {
  it.each([
    ["cloud", null, "short-a"],
    ["local", "minimax_h3_local", null]
  ] as const)(
    "is read for a %s Story only when the backend makes it",
    (_origin, engineId, expectedProjectId) => {
      openShort(buildShort({ engine_id: engineId }));

      renderShortChat();

      expect(mocks.useShortSoundtrack).toHaveBeenLastCalledWith({
        projectId: expectedProjectId
      });
    }
  );
});

describe("Mago Stories chat warnings and attachments", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mocks.origin = "cloud";
    mocks.shortId = undefined;
    mocks.short = undefined;
    mocks.shortChatMessages = [];
    mocks.createShort.mockResolvedValue({ project_id: "short-new" });
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  const attachTwoImagesOverLimit = (
    shortChat: ReturnType<typeof renderShortChat>
  ) =>
    act(() =>
      shortChat.current.attachImages(
        Array.from(
          { length: 22 },
          (_, index) => new File(["x"], `${index}.png`, { type: "image/png" })
        )
      )
    );

  it("warns about images over the limit until the user closes it", () => {
    const shortChat = renderShortChat();
    expect(shortChat.current.chatWarningMessage).toBeNull();

    attachTwoImagesOverLimit(shortChat);
    expect(shortChat.current.chatWarningMessage).toBe(
      "You can attach up to 20 images. 2 were not added."
    );

    act(() => shortChat.current.closeChatWarning());
    expect(shortChat.current.chatWarningMessage).toBeNull();
  });

  it("explains the image limit when the user tries to add more at 20 images", () => {
    const shortChat = renderShortChat();
    attachTwoImagesOverLimit(shortChat);
    act(() => shortChat.current.closeChatWarning());

    act(() => shortChat.current.warnThatImageLimitIsReached?.());

    expect(shortChat.current.chatWarningMessage).toBe(
      "You can attach up to 20 images. Remove one to add another."
    );
    expect(shortChat.current.attachedImages).toHaveLength(20);
  });

  it("closes the image limit warning once the user removes an image", () => {
    const shortChat = renderShortChat();
    attachTwoImagesOverLimit(shortChat);

    act(() =>
      shortChat.current.removeAttachedImage(
        shortChat.current.attachedImages[0].imageId
      )
    );

    expect(shortChat.current.chatWarningMessage).toBeNull();
    expect(shortChat.current.attachedImages).toHaveLength(19);
  });

  it("removes every image and closes the warning with one press", () => {
    const shortChat = renderShortChat();
    attachTwoImagesOverLimit(shortChat);

    act(() => shortChat.current.removeAllAttachedImages());

    expect(shortChat.current.chatWarningMessage).toBeNull();
    expect(shortChat.current.attachedImages).toHaveLength(0);
  });

  it("does not mention the 20 images while asking for the two friends' pictures", () => {
    const shortChat = renderShortChat();

    act(() =>
      shortChat.current.startWithTrendAsIdea({
        trendTitle: "Christmas",
        trendPrompt: "Make a movie",
        isTrendAboutFriends: true
      })
    );

    expect(shortChat.current.warnThatImageLimitIsReached).toBeUndefined();
  });

  it("keeps the Friends question open while choosing a local Story's image model", async () => {
    mocks.origin = "local";
    const shortChat = renderShortChat();
    expect(shortChat.current.imageChoice.disabled).toBe(true);
    act(() =>
      shortChat.current.startWithTrendAsIdea({
        trendTitle: "Christmas",
        trendPrompt: "Make a movie",
        isTrendAboutFriends: true
      })
    );
    expect(shortChat.current.draft).toBe("");
    act(() => shortChat.current.setDraft("Mia and Lily"));
    await act(async () =>
      shortChat.current.imageChoice.chooseImages(FREE_STORY_IMAGE_MODEL)
    );
    expect(shortChat.current.imageChoice.disabled).toBe(false);
    expect(shortChat.current.trendFriendsQuestion.trendAwaitingFriends).toEqual(
      {
        trendTitle: "Christmas",
        trendPrompt: "Make a movie"
      }
    );
    expect(shortChat.current.isFriendsAnswerIncomplete).toBe(true);
    act(() => shortChat.current.sendDraft());
    expect(shortChat.current.draft).toBe("Mia and Lily");
    expect(mocks.createShort).not.toHaveBeenCalled();
  });

  it("clears the names and pictures when choosing another trend", () => {
    const shortChat = renderShortChat();
    act(() =>
      shortChat.current.startWithTrendAsIdea({
        trendTitle: "Christmas",
        trendPrompt: "Make a movie",
        isTrendAboutFriends: true
      })
    );
    act(() => {
      shortChat.current.setDraft("Mia and Lily");
      shortChat.current.attachImages([
        new File(["mia"], "mia.png", { type: "image/png" }),
        new File(["lily"], "lily.png", { type: "image/png" })
      ]);
    });
    expect(shortChat.current.attachedImages).toHaveLength(2);
    expect(shortChat.current.isFriendsAnswerIncomplete).toBe(false);

    act(() => shortChat.current.chooseAnotherTrend());

    expect(
      shortChat.current.trendFriendsQuestion.trendAwaitingFriends
    ).toBeNull();
    expect(shortChat.current.draft).toBe("");
    expect(shortChat.current.attachedImages).toHaveLength(0);
  });

  it("shows only the newest warning", () => {
    const shortChat = renderShortChat();

    attachTwoImagesOverLimit(shortChat);
    act(() => shortChat.current.showChatWarning("The microphone stopped."));

    expect(shortChat.current.chatWarningMessage).toBe(
      "The microphone stopped."
    );
  });

  it("closes the warning when the user sends a message", async () => {
    const shortChat = renderShortChat();

    act(() => shortChat.current.showChatWarning("The microphone stopped."));
    await typeAndSend(shortChat, "A cat");

    expect(shortChat.current.chatWarningMessage).toBeNull();
  });
});
