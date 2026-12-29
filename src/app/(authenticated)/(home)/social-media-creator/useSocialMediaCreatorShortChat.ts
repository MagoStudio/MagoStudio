import { useTextModelRoute } from "@domains/prompt/useTextModelRoute";
import { useLocalImageSetup } from "@domains/scriptProject/useLocalImageModelAvailability";
import {
  FREE_STORY_IMAGE_MODEL,
  resolveStoryImages
} from "@domains/shorts/localStories";
import { useSearchParams } from "next/navigation";

import { isCloudAccountActive } from "@/platform/cloudAccount";
import { getLocalDesktopApi, isLocalApp } from "@/platform/localDesktop";
const STORY_TITLE_LIMIT = 80;
import { ROUTES } from "@config/constants";
import { useBalance } from "@domains/payment/useBalance";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { buildCutExportFileName } from "@domains/scriptProject/utils/buildCutExportFileName";
import { pickVideoModelLabelKey } from "@domains/scriptProject/utils/pickVideoModelLabelKey";
import { DEFAULT_SHORT_RENDER_SETTINGS } from "@domains/shorts/constants";
import { startLocalStory } from "@domains/shorts/startLocalStory";
import { useApproveShortRender } from "@domains/shorts/useApproveShortRender";
import { useContinueShort } from "@domains/shorts/useContinueShort";
import { useCreateShort } from "@domains/shorts/useCreateShort";
import { usePostShortChatMessage } from "@domains/shorts/usePostShortChatMessage";
import { useSetShortImageJob } from "@domains/shorts/useSetShortImageJob";
import { useShort } from "@domains/shorts/useShort";
import { useShortChat } from "@domains/shorts/useShortChat";
import { useShortPromptDefaults } from "@domains/shorts/useShortPromptDefaults";
import { useShortSoundtrack } from "@domains/shorts/useShortSoundtrack";
import { useUpscaleShortVideo } from "@domains/shorts/useUpscaleShortVideo";
import { isShortRunInProgress } from "@domains/shorts/utils/isShortRunInProgress";
import { listChangedShortPrompts } from "@domains/shorts/utils/listChangedShortPrompts";
import { listKnownReportedShortRenderSettings } from "@domains/shorts/utils/listKnownReportedShortRenderSettings";
import { listShortRenderSettingsToSend } from "@domains/shorts/utils/listShortRenderSettingsToSend";
import { buildNewShortIdeaFromPreviousChat } from "@domains/socialMediaCreator/utils/buildNewShortIdeaFromPreviousChat";
import { buildShortImageJobChange } from "@domains/socialMediaCreator/utils/buildShortImageJobChange";
import { countShortChangesSentAfterFirstVideo } from "@domains/socialMediaCreator/utils/countShortChangesSentAfterFirstVideo";
import { didLatestShortChangeAskForNewAssets } from "@domains/socialMediaCreator/utils/didLatestShortChangeAskForNewAssets";
import { hasShortRunFailedOnScriptRecast } from "@domains/socialMediaCreator/utils/hasShortRunFailedOnScriptRecast";
import { hasShortRunPausedForInsufficientCredits } from "@domains/socialMediaCreator/utils/hasShortRunPausedForInsufficientCredits";
import { isShortCastMemberPictureBeingDrawn } from "@domains/socialMediaCreator/utils/isShortCastMemberPictureBeingDrawn";
import { isShortChangeSizeCheckChatMessage } from "@domains/socialMediaCreator/utils/isShortChangeSizeCheckChatMessage";
import { isShortScriptSource } from "@domains/socialMediaCreator/utils/isShortScriptSource";
import { listShortExports } from "@domains/socialMediaCreator/utils/listShortExports";
import { listShortStories } from "@domains/socialMediaCreator/utils/listShortStories";
import { listShortStoryArcEntries } from "@domains/socialMediaCreator/utils/listShortStoryArcEntries";
import { placeShortCastMembersInChat } from "@domains/socialMediaCreator/utils/placeShortCastMembersInChat";
import { ShortChatMessageInOrder } from "@domains/socialMediaCreator/utils/placeShortResultsInChat";
import {
  readShortAgentQuestion,
  ShortAgentQuestion
} from "@domains/socialMediaCreator/utils/readShortAgentQuestion";
import { resolveShortAgentActivity } from "@domains/socialMediaCreator/utils/resolveShortAgentActivity";
import { resolveShortStepPrompt } from "@domains/socialMediaCreator/utils/resolveShortStepPrompt";
import { SocialMediaCreatorAgentStepPromptContent } from "@home/social-media-creator/components/SocialMediaCreatorAgentStepPrompt";
import { ChatImage } from "@home/social-media-creator/components/SocialMediaCreatorChatImageThumbnails";
import { useSaveShortVideoThroughShareSheetOrDownload } from "@home/social-media-creator/useSaveShortVideoThroughShareSheetOrDownload";
import { trackingUtils } from "@hooks/tracking/trackingUtils";
import { useIsTeamMember } from "@hooks/userLocalStorage/useIsTeamMember";
import { useShallowRouter } from "@hooks/useShallowRouter";
import {
  ShortChatCard,
  ShortImage,
  ShortImageJob,
  ShortMode,
  ShortPromptOverrides,
  ShortRenderSettings
} from "@schemas/short";
import { newStoryDraftAtom } from "@store/atoms/newStoryDraftAtom";
import { useAtomValue } from "jotai";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocalStorage } from "usehooks-ts";

import { useIdeaKeptUntilShortLoads } from "./hooks/useIdeaKeptUntilShortLoads";
import { useSocialMediaCreatorChatWarning } from "./hooks/useSocialMediaCreatorChatWarning";
import { useSocialMediaCreatorTrendFriendsQuestion } from "./hooks/useSocialMediaCreatorTrendFriendsQuestion";
import { useCreateStoryProject } from "./useCreateStoryProject";
import { useIsAgentAnsweringUserMessage } from "./useIsAgentAnsweringUserMessage";
import { useIsShortVideoBeingMade } from "./useIsShortVideoBeingMade";
import { useSceneNumbersApprovedForVideo } from "./useSceneNumbersApprovedForVideo";
import { useShortCastSheetGroups } from "./useShortCastSheetGroups";
import { useShortChangeQuestions } from "./useShortChangeQuestions";
import { useShortGateAnswers } from "./useShortGateAnswers";
import { useShortImageQuestions } from "./useShortImageQuestions";
import {
  AttachedChatImage,
  useSocialMediaCreatorChatImageAttachments
} from "./useSocialMediaCreatorChatImageAttachments";
import {
  SocialMediaCreatorFirstIdea,
  useSocialMediaCreatorFirstIdeaQuestions
} from "./useSocialMediaCreatorFirstIdeaQuestions";
import { useUploadShortChatImages } from "./useUploadShortChatImages";
import { buildSocialMediaCreatorProjectHref } from "./utils/buildSocialMediaCreatorProjectHref";

export type ShortChatTurn = {
  role: "user" | "assistant";
  content: string;
  images: ChatImage[];
  agentQuestion: ShortAgentQuestion | null;
  cards: ShortChatCard[];
};

type ShortChatMessageBeingSent = {
  messageText: string;
  images: ChatImage[];
};

const GREETING_MESSAGE_COUNT = 1;

const SHORT_MODE_STORAGE_KEY = "mago:shorts:mode";

export const useSocialMediaCreatorShortChat = () => {
  const { t } = useTranslation();
  const { replace } = useShallowRouter();
  const router = useRouter();
  const shortId = useSelectedProjectId();
  const search = useSearchParams();
  const createStoryProject = useCreateStoryProject();
  const pendingDraft = useAtomValue(newStoryDraftAtom);
  const initialDraft =
    !shortId && pendingDraft?.id === search?.get("draftId")
      ? pendingDraft
      : null;
  const localRoute =
    isLocalApp &&
    (!isCloudAccountActive() || search?.get("origin") !== "cloud");

  const isTeamMember = useIsTeamMember();
  const {
    data: short,
    dataUpdatedAt: shortUpdatedAt,
    refetch: refetchShort,
    isError: hasLatestShortCheckFailed,
    isFetching: isShortBeingChecked
  } = useShort(shortId, { isPolledWhileBrowserTabHidden: true });
  const local = short ? short.engine_id === "minimax_h3_local" : localRoute;
  const textModel = useTextModelRoute();
  const { installed, checking } = useLocalImageSetup(local);
  const [pickedImages, setPickedImages] = useState<string>();
  const [switchingImages, setSwitchingImages] = useState(false);
  const [imageAccessError, setImageAccessError] = useState(false);
  const signedIn = isCloudAccountActive();
  const imageAccess = resolveStoryImages(
    installed,
    signedIn,
    shortId ? short?.local_image_model : pickedImages
  );
  const isImageStepBlocked =
    local &&
    short?.pipeline.status !== "running" &&
    !imageAccess.model &&
    (!shortId || short?.gate === "story" || short?.pipeline.stage === "images");
  const chooseImages = async (model: string) => {
    if (switchingImages) return;
    setSwitchingImages(true);
    setImageAccessError(false);
    try {
      if (model === FREE_STORY_IMAGE_MODEL && !signedIn) {
        await getLocalDesktopApi().account.chooseMode("cloud");
      } else if (shortId) {
        await getLocalDesktopApi().scriptProjects.story({
          action: "image-model",
          projectId: shortId,
          imageModel: model
        });
        await refetchShort();
      } else setPickedImages(model);
    } catch {
      setImageAccessError(true);
    } finally {
      setSwitchingImages(false);
    }
  };
  const { data: rawChatMessages, refetch: refetchShortChat } = useShortChat(
    shortId,
    {
      isShortPipelineRunning: short?.pipeline.status === "running"
    }
  );
  const shortChatMessagesWithChangeSizeChecks = rawChatMessages?.map(
    (message) => {
      const feedback = message.local_feedback;
      return feedback && message.role === "assistant"
        ? {
            ...message,
            content: t(`social_media_creator.localFeedback.${feedback.code}`, {
              ...feedback
            })
          }
        : message;
    }
  );
  const shortChatMessages = shortChatMessagesWithChangeSizeChecks?.filter(
    (message) =>
      !message.content || !isShortChangeSizeCheckChatMessage(message.content)
  );
  const { mutateAsync: createShort, isPending: isShortPostBeingSent } =
    useCreateShort();
  const { mutateAsync: postShortChatMessage, isPending: isChatMessageSending } =
    usePostShortChatMessage(shortId ?? "");
  const { uploadShortChatImages } = useUploadShortChatImages(local);
  const { mutate: approveSceneRender, isPending: isSceneRenderApproving } =
    useApproveShortRender(shortId ?? "");
  const { mutate: upscaleVideo, isPending: isVideoUpscaleStarting } =
    useUpscaleShortVideo(shortId ?? "");
  const { mutate: continueShort, isPending: isShortContinuing } =
    useContinueShort(shortId ?? "");
  const { gateAnswers, recordGateAnswer } = useShortGateAnswers(shortId);
  const { mutate: setShortImageJob } = useSetShortImageJob(shortId ?? "");
  const shortSoundtrack = useShortSoundtrack({
    projectId: short && !local ? short.project_id : null
  });
  const [shortMode, setShortMode] = useLocalStorage<ShortMode>(
    SHORT_MODE_STORAGE_KEY,
    "manual"
  );
  const [imageJobsSetHere, setImageJobsSetHere] = useState<
    Record<string, Pick<ShortImage, "job" | "subject">>
  >({});
  const [rememberedImageSubjects, setRememberedImageSubjects] = useState<
    Record<string, string>
  >({});
  const [draft, setDraft] = useState(initialDraft?.messageText ?? "");
  const [chosenShortRenderSettings, setChosenShortRenderSettings] =
    useState<ShortRenderSettings>({
      ...DEFAULT_SHORT_RENDER_SETTINGS,
      ...initialDraft?.renderSettings
    });
  const [
    renderSettingsOfIdeaThatFailedToStart,
    setRenderSettingsOfIdeaThatFailedToStart
  ] = useState<Partial<ShortRenderSettings>>({});
  const [editedShortPrompts, setEditedShortPrompts] =
    useState<ShortPromptOverrides>(initialDraft?.promptOverrides ?? {});
  const [
    promptOverridesOfIdeaThatFailedToStart,
    setPromptOverridesOfIdeaThatFailedToStart
  ] = useState<ShortPromptOverrides>({});
  const {
    ideaBeingCreated,
    startCreatingIdea,
    keepIdeaUntilShortLoads,
    stopCreatingIdea
  } = useIdeaKeptUntilShortLoads({
    shortId,
    hasShortLoaded: short !== undefined,
    hasShortFailedToLoad: hasLatestShortCheckFailed
  });
  const [ideaThatFailedToStart, setIdeaThatFailedToStart] =
    useState<SocialMediaCreatorFirstIdea | null>(null);
  const [videoUrlBeingDownloaded, setVideoUrlBeingDownloaded] = useState<
    string | null
  >(null);
  const saveShortVideo = useSaveShortVideoThroughShareSheetOrDownload();
  const [messageBeingSent, setMessageBeingSent] =
    useState<ShortChatMessageBeingSent | null>(null);
  const { changeQuestionMessageCounts, recordChangeQuestion } =
    useShortChangeQuestions(shortId);
  const { chatWarningMessage, showChatWarning, closeChatWarning } =
    useSocialMediaCreatorChatWarning();
  const imageAttachments = useSocialMediaCreatorChatImageAttachments({
    onImageLimitWarning: showChatWarning
  });
  const removeAttachedImageAndCloseWarning = (imageId: string) => {
    imageAttachments.removeAttachedImage(imageId);
    closeChatWarning();
  };
  const removeAllAttachedImagesAndCloseWarning = () => {
    imageAttachments.removeAllAttachedImages();
    closeChatWarning();
  };
  const trendFriendsQuestion = useSocialMediaCreatorTrendFriendsQuestion();
  const sceneRenderCredits = short?.approval?.estimated_credits ?? null;
  const { data: balance } = useBalance();
  const userHasZeroCredits = balance?.amount === 0;
  const userHasTooFewCreditsToGenerate =
    typeof balance?.amount === "number" &&
    typeof sceneRenderCredits === "number" &&
    balance.amount < sceneRenderCredits;
  const isGenerateGatedOnBalance = !local;
  const isGenerateLockedForCredits =
    isGenerateGatedOnBalance && userHasTooFewCreditsToGenerate;
  const isZeroCreditsNoteShown = isGenerateGatedOnBalance && userHasZeroCredits;

  const hasShortStarted = !!shortId;
  const isShortBeingCreated = isShortPostBeingSent || ideaBeingCreated !== null;
  const isAgentReplyPending = shortChatMessages?.at(-1)?.status === "PENDING";
  const isChatReplyPending = isChatMessageSending || isAgentReplyPending;
  const isChatMessageBeingSent = messageBeingSent !== null;
  const isAgentAnsweringUserMessage = useIsAgentAnsweringUserMessage({
    isUserMessageBeingSent: isChatMessageSending || isChatMessageBeingSent,
    isAgentReplyPending,
    shortUpdatedAt,
    hasLatestShortCheckFailed
  });
  const isWaitingForReply =
    isShortBeingCreated ||
    isChatReplyPending ||
    isSceneRenderApproving ||
    isShortContinuing ||
    isChatMessageBeingSent;

  const [isSettingsPanelOpen, setIsSettingsPanelOpen] = useState(false);
  const isShortRenderSettingsIconShown =
    (local || isTeamMember) && !hasShortStarted && !isShortBeingCreated;
  const {
    data: shortPromptDefaults,
    isError: haveShortPromptDefaultsFailedToLoad
  } = useShortPromptDefaults({
    enabled: isShortRenderSettingsIconShown && (local || isSettingsPanelOpen),
    local
  });
  const changedShortPrompts = shortPromptDefaults
    ? listChangedShortPrompts({ editedShortPrompts, shortPromptDefaults })
    : {};

  const createShortFromIdea = async (
    firstIdea: SocialMediaCreatorFirstIdea,
    renderSettingsToSend: Partial<ShortRenderSettings> = listShortRenderSettingsToSend(
      chosenShortRenderSettings
    ),
    shortPromptOverrides: ShortPromptOverrides = changedShortPrompts
  ) => {
    if (local && !imageAccess.model) {
      setDraft(firstIdea.messageText);
      return;
    }
    setIdeaThatFailedToStart(null);
    startCreatingIdea(firstIdea);
    try {
      const localImageModel = imageAccess.model;
      const start = async (localProjectId?: string) => {
        const assetIds = await uploadShortChatImages({
          shortId: localProjectId,
          imageFiles: firstIdea.images.map((image) => image.file)
        });
        const createdShort = await createShort({
          localProjectId,
          localImageModel,
          prompt: firstIdea.messageText,
          mode: shortMode,
          assetIds,
          changedRenderSettings: local
            ? { ...chosenShortRenderSettings, ...renderSettingsToSend }
            : renderSettingsToSend,
          changedPromptOverrides: local
            ? { ...shortPromptDefaults, ...shortPromptOverrides }
            : shortPromptOverrides,
          analytics: {
            idea_source: firstIdea.ideaSource,
            trend_title: firstIdea.trendTitle,
            length_seconds: firstIdea.lengthSeconds
          }
        });
        return createdShort.project_id;
      };
      const projectId =
        local && localImageModel
          ? await startLocalStory(
              firstIdea.messageText
                .split("\n")[0]
                .slice(0, STORY_TITLE_LIMIT) ||
                t("social_media_creator.localStoryName"),
              localImageModel,
              start
            )
          : await start();
      keepIdeaUntilShortLoads(projectId);
      replace(buildSocialMediaCreatorProjectHref(projectId, local));
      if (!local)
        trackingUtils.storiesActions.ideaSent({
          project_id: projectId,
          is_guest: false,
          idea_source: firstIdea.ideaSource,
          trend_title: firstIdea.trendTitle,
          length_seconds: firstIdea.lengthSeconds,
          mode: shortMode,
          attached_image_count: firstIdea.images.length
        });
    } catch (error) {
      console.error("The short could not start:", error);
      stopCreatingIdea();
      setIdeaThatFailedToStart(firstIdea);
      setRenderSettingsOfIdeaThatFailedToStart(renderSettingsToSend);
      setPromptOverridesOfIdeaThatFailedToStart(shortPromptOverrides);
    }
  };

  const firstIdeaQuestions = useSocialMediaCreatorFirstIdeaQuestions({
    isTeamMember: local || isTeamMember,
    onIdeaReadyToSend: (firstIdea) => void createShortFromIdea(firstIdea)
  });

  const localFirstIdea = ideaBeingCreated ?? ideaThatFailedToStart;
  const firstIdeaText = short?.prompt ?? localFirstIdea?.messageText;
  const firstIdeaImages: ChatImage[] = short
    ? short.reference_images.map((referenceImage) => ({
        imageId: referenceImage.asset_id,
        imageUrl: referenceImage.thumbnail_url ?? referenceImage.url ?? "",
        fullSizeImageUrl: referenceImage.url ?? undefined,
        fileName: t("social_media_creator.batch.attachedImage.label")
      }))
    : (localFirstIdea?.images ?? []);
  const displayedShortChatMessages = (shortChatMessages ?? []).filter(
    (message) => message.content
  );
  const chatMessagesInOrder: ShortChatMessageInOrder[] = (
    shortChatMessagesWithChangeSizeChecks ?? []
  ).map((message) => ({
    messageId: message.id,
    isShownInChat: displayedShortChatMessages.includes(message)
  }));
  const shortStoryArcEntries = listShortStoryArcEntries(short);
  const shortExports = listShortExports(short);
  const isShortVideoBeingRendered = useIsShortVideoBeingMade({
    shortId,
    isSceneRenderApproving,
    shortPipeline: short?.pipeline,
    shortScenes: short?.scenes ?? []
  });
  const { sceneNumbersApprovedForVideo, rememberSceneNumbersApprovedForVideo } =
    useSceneNumbersApprovedForVideo({
      shortId,
      isShortVideoBeingMade: isShortVideoBeingRendered
    });
  const savedChatTurns: ShortChatTurn[] = [
    ...(firstIdeaText
      ? [
          {
            role: "user" as const,
            content: firstIdeaText,
            images: firstIdeaImages,
            agentQuestion: null,
            cards: []
          }
        ]
      : []),
    ...displayedShortChatMessages.map((message) => ({
      role: message.role,
      content: message.content ?? "",
      images: message.attachments.map((attachment) => ({
        imageId: attachment.asset_id,
        imageUrl: attachment.thumbnail_url ?? attachment.url ?? "",
        fullSizeImageUrl: attachment.url ?? undefined,
        fileName: t("social_media_creator.batch.attachedImage.label")
      })),
      agentQuestion:
        message.role === "assistant" ? readShortAgentQuestion(message) : null,
      cards: message.cards ?? []
    }))
  ];
  const chatTurns: ShortChatTurn[] = messageBeingSent
    ? [
        ...savedChatTurns,
        {
          role: "user",
          content: messageBeingSent.messageText,
          images: messageBeingSent.images,
          agentQuestion: null,
          cards: []
        }
      ]
    : savedChatTurns;
  const latestChatTurn = chatTurns.at(-1);
  const turnAwaitingAnswer = latestChatTurn?.agentQuestion
    ? latestChatTurn
    : null;

  const shortCast = short?.cast ?? [];
  const shortCastSheetGroups = useShortCastSheetGroups({
    shortId: shortCast.length ? shortId : undefined,
    isAnyShortCastPictureBeingDrawn: shortCast.some(
      isShortCastMemberPictureBeingDrawn
    )
  });
  const castMembersInChat = placeShortCastMembersInChat({
    shortCast,
    sheetGroups: shortCastSheetGroups,
    chatMessages: displayedShortChatMessages,
    afterIdeaDisplayedMessageCount: GREETING_MESSAGE_COUNT + 1,
    displayedMessageCountAtChatEnd: GREETING_MESSAGE_COUNT + chatTurns.length,
    isShortRunInProgress: isShortRunInProgress(short?.pipeline)
  });

  const sendChatMessage = async ({
    messageText,
    images = [],
    onMessageSent,
    restoreUnsentMessage
  }: {
    messageText: string;
    images?: AttachedChatImage[];
    onMessageSent?: () => void;
    restoreUnsentMessage?: () => void;
  }) => {
    if (!shortId || isWaitingForReply) return;
    setMessageBeingSent({ messageText, images });
    try {
      const assetIds = await uploadShortChatImages({
        shortId,
        imageFiles: images.map((image) => image.file)
      });
      const postedMessage = await postShortChatMessage({
        message: messageText,
        assetIds
      });
      const wasRefusedWhileReplyInFlight = postedMessage === null;
      if (wasRefusedWhileReplyInFlight) restoreUnsentMessage?.();
      else {
        onMessageSent?.();
        await refetchShortChat();
      }
    } catch (error) {
      console.error("The chat message could not be sent:", error);
      restoreUnsentMessage?.();
    } finally {
      setMessageBeingSent(null);
    }
  };

  const tryAgainMessageText = t("social_media_creator.shorts.tryAgainMessage");
  const hasShortAnyVideo = shortExports.length > 0;
  const trackChangeSent = () => {
    if (local) return;
    trackingUtils.storiesActions.changeSent({
      project_id: shortId,
      is_guest: false,
      change_number:
        countShortChangesSentAfterFirstVideo({
          shortChatMessages: shortChatMessagesWithChangeSizeChecks ?? [],
          shortExports,
          tryAgainMessageText
        }) + 1
    });
  };

  const { trendAwaitingFriends } = trendFriendsQuestion;
  const isFriendsAnswerIncomplete =
    trendAwaitingFriends !== null &&
    (!trendFriendsQuestion.doBothFriendsHavePicture || !draft.trim());
  const sendTrendWithFriends = (trend: {
    trendTitle: string;
    trendPrompt: string;
  }) => {
    if (isFriendsAnswerIncomplete) return;
    closeChatWarning();
    const whoIsWho = t("social_media_creator.trends.friendsQuestion.whoIsWho", {
      names: draft.trim()
    });
    firstIdeaQuestions.sendTrendAsFirstIdea({
      trendTitle: trend.trendTitle,
      trendPrompt: `${trend.trendPrompt}\n\n${whoIsWho}`,
      images: trendFriendsQuestion.friendsPicturesInOrder
    });
    trendFriendsQuestion.closeFriendsQuestionAfterSending();
    setDraft("");
  };

  const sendDraft = () => {
    if (isImageStepBlocked || switchingImages) return;
    if (trendAwaitingFriends) {
      sendTrendWithFriends(trendAwaitingFriends);
      return;
    }
    const isTypingOwnGenre =
      firstIdeaQuestions.isAwaitingGenre && draft.trim().length > 0;
    if (isTypingOwnGenre) {
      closeChatWarning();
      firstIdeaQuestions.chooseGenreForIdea(draft.trim());
      setDraft("");
      return;
    }
    const typedDraft = draft;
    const imagesAttachedToDraft = imageAttachments.attachedImages;
    if (!typedDraft.trim() && imagesAttachedToDraft.length === 0) return;
    closeChatWarning();
    const isDraftAChangeToTheVideo =
      hasShortAnyVideo && turnAwaitingAnswer === null;
    if (hasShortStarted) {
      void sendChatMessage({
        messageText:
          typedDraft.trim() ||
          t("social_media_creator.batch.imagesSentNote", {
            count: imagesAttachedToDraft.length
          }),
        images: imagesAttachedToDraft,
        onMessageSent: isDraftAChangeToTheVideo ? trackChangeSent : undefined,
        restoreUnsentMessage: () => {
          setDraft(typedDraft);
          imageAttachments.restoreAttachedImages(imagesAttachedToDraft);
        }
      });
    } else {
      firstIdeaQuestions.sendOrHoldFirstIdea({
        messageText:
          typedDraft.trim() ||
          t("social_media_creator.batch.imagesSentNote", {
            count: imagesAttachedToDraft.length
          }),
        images: imagesAttachedToDraft
      });
    }
    imageAttachments.clearAttachedImages();
    setDraft("");
  };

  const answerAgentQuestion = (answer: string) => {
    closeChatWarning();
    void sendChatMessage({ messageText: answer });
  };

  const startWithTrendAsIdea = ({
    isTrendAboutFriends,
    ...trend
  }: {
    trendTitle: string;
    trendPrompt: string;
    isTrendAboutFriends: boolean;
  }) => {
    if (hasShortStarted) return;
    if (isTrendAboutFriends) {
      closeChatWarning();
      setDraft("");
      imageAttachments.clearAttachedImages();
      trendFriendsQuestion.askWhoTheFriendsAre(trend);
      return;
    }
    if (isImageStepBlocked) {
      setDraft(trend.trendPrompt);
      return;
    }
    closeChatWarning();
    firstIdeaQuestions.sendTrendAsFirstIdea(trend);
  };

  const chooseAnotherTrend = () => {
    trendFriendsQuestion.closeFriendsQuestion();
    setDraft("");
  };

  const generateVideo = ({
    credits,
    sceneNumbersApprovedForVideo: sceneNumbersToRemember = [],
    onSuccess
  }: {
    credits: number | null;
    sceneNumbersApprovedForVideo?: number[];
    onSuccess?: () => void;
  }) => {
    if (!local)
      trackingUtils.storiesActions.generateClick({
        project_id: shortId,
        is_guest: false,
        credits,
        scene_count: short?.approval?.scenes.length ?? null,
        is_first_video: !hasShortAnyVideo
      });
    approveSceneRender(undefined, {
      onSuccess: () => {
        rememberSceneNumbersApprovedForVideo(sceneNumbersToRemember);
        onSuccess?.();
      }
    });
  };

  const downloadVideoTry = async ({
    assetId,
    videoUrl
  }: {
    assetId: string;
    videoUrl: string;
  }) => {
    setVideoUrlBeingDownloaded(videoUrl);
    try {
      await saveShortVideo({
        shortId,
        isShortLocal: local,
        assetId,
        videoUrl,
        filename: buildCutExportFileName(short?.name, "mp4")
      });
    } finally {
      setVideoUrlBeingDownloaded(null);
    }
  };

  const tryAgainAction = {
    label: t("social_media_creator.agentSteps.actions.tryAgain"),
    testId: "short-chat-try-again",
    isActionDisabled: isImageStepBlocked || switchingImages,
    onPress: () => {
      if (
        local &&
        shortId &&
        (short?.pipeline.status === "paused" ||
          short?.pipeline.status === "failed")
      ) {
        void getLocalDesktopApi()
          .scriptProjects.story({ action: "retry", projectId: shortId })
          .then(() => refetchShort())
          .catch((error) =>
            console.error("Could not resume local Story", error)
          );
        return;
      }
      void sendChatMessage({ messageText: tryAgainMessageText });
    }
  };

  const stepPromptKind = resolveShortStepPrompt(short);
  const startNewProjectForRefusedChange = (changeRequest: string) => {
    if (!short) return;
    const earlierChangeRequests = savedChatTurns
      .slice(1)
      .filter(
        (turn) => turn.role === "user" && turn.content !== tryAgainMessageText
      )
      .map((turn) => turn.content);
    const messageText = buildNewShortIdeaFromPreviousChat({
      previousShortIdea: short.prompt,
      earlierChangeRequests,
      refusedChangeRequest: changeRequest,
      earlierChangesHeading: t(
        "social_media_creator.shorts.changeTooBig.newProjectEarlierChangesHeading"
      ),
      buildRefusedChangeLine: (refusedChangeRequest) =>
        t("social_media_creator.shorts.changeTooBig.newProjectChangeLine", {
          change: refusedChangeRequest
        })
    });
    const renderSettings = listKnownReportedShortRenderSettings(
      short.render_settings
    );
    const promptOverrides = short.prompt_overrides ?? {};
    createStoryProject({
      origin: local ? "local" : "cloud",
      draft: { messageText, renderSettings, promptOverrides },
      restart: () =>
        void createShortFromIdea(
          {
            messageText,
            images: [],
            ideaSource: "refused_change",
            trendTitle: null,
            lengthSeconds: short.target_duration_s
          },
          renderSettings,
          promptOverrides
        )
    });
  };
  const latestChangeRefusedByBackend = hasShortRunFailedOnScriptRecast(
    short?.pipeline
  )
    ? savedChatTurns.findLast((turn) => turn.role === "user")?.content
    : undefined;

  const addCreditsAction = {
    label: t("social_media_creator.shorts.addCredits"),
    testId: "short-chat-add-credits",
    onPress: () => {
      trackingUtils.paymentActions.addCreditsButtonClicked();
      router.push(ROUTES.PAYMENT_CREDITS);
    }
  };

  const feedback = short?.pipeline.local_feedback;
  const pipelineError = feedback
    ? t(`social_media_creator.localFeedback.${feedback.code}`, { ...feedback })
    : (short?.pipeline.error ?? "");
  const stepPromptsByKind: Record<
    Exclude<NonNullable<typeof stepPromptKind>, "videoReady">,
    SocialMediaCreatorAgentStepPromptContent
  > = {
    approveSceneRender: {
      promptId: "approveSceneRender",
      text: [
        t(
          isGenerateLockedForCredits
            ? "social_media_creator.shorts.notEnoughCreditsToGenerate.label"
            : "social_media_creator.shorts.approveSceneRender.label",
          { count: short?.approval?.scenes.length ?? 0 }
        ),
        ...(isZeroCreditsNoteShown
          ? [t("social_media_creator.shorts.zeroCredits")]
          : [])
      ].join(" "),
      actions: [
        {
          label: t("social_media_creator.agentSteps.actions.generate"),
          testId: "short-chat-approve-scene-render",
          isActionDisabled: isGenerateLockedForCredits,
          isActionPending: isSceneRenderApproving,
          credits: sceneRenderCredits,
          onPress: () =>
            generateVideo({
              credits: sceneRenderCredits,
              sceneNumbersApprovedForVideo: short?.approval?.scenes ?? []
            })
        },
        ...(isGenerateLockedForCredits ? [addCreditsAction] : [])
      ]
    },
    runFailed: latestChangeRefusedByBackend
      ? {
          promptId: "runFailedOnScriptRecast",
          text: t("social_media_creator.shorts.changeTooBig.label"),
          actions: [
            {
              label: t("social_media_creator.shorts.changeTooBig.newProject"),
              testId: "short-chat-new-project-for-change",
              onPress: () =>
                startNewProjectForRefusedChange(latestChangeRefusedByBackend)
            }
          ]
        }
      : {
          promptId: "runFailed",
          text: t("social_media_creator.shorts.runFailed.label", {
            reason: pipelineError
          }),
          actions: [tryAgainAction]
        },
    runPaused: {
      promptId: "runPaused",
      text: t("social_media_creator.shorts.runPaused.label", {
        reason: pipelineError
      }),
      actions: hasShortRunPausedForInsufficientCredits(short?.pipeline)
        ? [addCreditsAction, tryAgainAction]
        : [tryAgainAction]
    }
  };
  const shortStartFailedPrompt: SocialMediaCreatorAgentStepPromptContent | null =
    ideaThatFailedToStart === null
      ? null
      : {
          promptId: "shortStartFailed",
          text: t("social_media_creator.shorts.startFailed.label"),
          actions: [
            {
              ...tryAgainAction,
              onPress: () =>
                void createShortFromIdea(
                  ideaThatFailedToStart,
                  renderSettingsOfIdeaThatFailedToStart,
                  promptOverridesOfIdeaThatFailedToStart
                )
            }
          ]
        };
  const nextStep = short?.next_step ?? null;
  const isAssetsStopLockedForCredits =
    nextStep?.gate === "assets" && isGenerateLockedForCredits;
  const gateQuestion =
    nextStep &&
    !isImageStepBlocked &&
    !switchingImages &&
    !isAssetsStopLockedForCredits &&
    shortStartFailedPrompt === null
      ? {
          estimatedCredits: nextStep.estimated_credits ?? 0,
          examples: t(`social_media_creator.manual.examples.${nextStep.gate}`, {
            returnObjects: true,
            character:
              nextStep.character ??
              t("social_media_creator.manual.examples.someone")
          }) as unknown as string[],
          gate: nextStep.gate,
          isGoingAhead: isShortContinuing || isSceneRenderApproving,
          goAhead: () => {
            const keepGoAheadInChat = {
              onSuccess: () =>
                recordGateAnswer({
                  gate: nextStep.gate,
                  credits: nextStep.estimated_credits ?? 0,
                  afterDisplayedMessageCount:
                    GREETING_MESSAGE_COUNT + savedChatTurns.length
                })
            };
            if (nextStep.gate === "assets")
              generateVideo({
                credits: nextStep.estimated_credits,
                ...keepGoAheadInChat
              });
            else continueShort(nextStep.gate, keepGoAheadInChat);
          }
        }
      : null;
  const isPricePromptHidden =
    stepPromptKind === "approveSceneRender" &&
    (gateQuestion !== null || isAgentAnsweringUserMessage);
  const stepPrompt =
    shortStartFailedPrompt ??
    (stepPromptKind && stepPromptKind !== "videoReady" && !isPricePromptHidden
      ? stepPromptsByKind[stepPromptKind]
      : null);
  const shortImages = (short?.images ?? []).map((image) => ({
    ...image,
    ...imageJobsSetHere[image.asset_id]
  }));
  const changeImageJob = (
    image: ShortImage,
    chosenJob: ShortImageJob,
    onSaveFailed: () => void
  ) => {
    const change = buildShortImageJobChange({
      image,
      chosenJob,
      rememberedSubject: rememberedImageSubjects[image.asset_id]
    });
    if (image.subject)
      setRememberedImageSubjects((subjects) => ({
        ...subjects,
        [image.asset_id]: image.subject
      }));
    setImageJobsSetHere((jobs) => ({ ...jobs, [image.asset_id]: change }));
    setShortImageJob(
      { assetId: image.asset_id, ...change },
      {
        onError: onSaveFailed,
        onSettled: () =>
          setImageJobsSetHere((jobs) => {
            if (jobs[image.asset_id] !== change) return jobs;
            const { [image.asset_id]: _settled, ...stillPending } = jobs;
            return stillPending;
          })
      }
    );
  };
  const chatImageByAssetId = new Map(
    firstIdeaImages.map((image) => [image.imageId, image])
  );
  const shortImageQuestions = useShortImageQuestions({
    shortId,
    shortImages,
    areImageJobsEditable: short?.gate === "story",
    changeImageJob
  });

  const agentActivity = resolveShortAgentActivity({
    isShortBeingCreated,
    isStoryWrittenFirst:
      ideaBeingCreated !== null &&
      !isShortScriptSource(ideaBeingCreated.messageText),
    isChatReplyPending: isChatReplyPending || isChatMessageBeingSent,
    isShortVideoBeingRendered,
    shortMode: short?.mode,
    areNewAssetsAskedFor: didLatestShortChangeAskForNewAssets({
      chatMessages: displayedShortChatMessages,
      castMembers: short?.cast ?? []
    }),
    shortPipeline: short?.pipeline
  });

  const isServerUnreachableWhileShortRuns =
    hasLatestShortCheckFailed && short?.pipeline.status === "running";
  const serverUnreachablePrompt: SocialMediaCreatorAgentStepPromptContent | null =
    isServerUnreachableWhileShortRuns
      ? {
          promptId: "serverUnreachable",
          text: t("social_media_creator.shorts.serverUnreachable.label"),
          actions: [
            {
              label: t(
                "social_media_creator.shorts.serverUnreachable.reconnect"
              ),
              testId: "short-chat-reconnect",
              isActionPending: isShortBeingChecked,
              onPress: () => {
                void refetchShort();
                void refetchShortChat();
              }
            }
          ]
        }
      : null;

  return {
    local,
    textModel,
    queuedEdits: short?.queued_edits ?? 0,
    rememberedEdits: short?.remembered_edits ?? 0,
    localImageModel: imageAccess.model,
    imageChoice: {
      show:
        local &&
        !checking &&
        !isShortBeingCreated &&
        (!shortId || (!!short && short.pipeline.status !== "running")) &&
        (imageAccess.offerSetup ||
          imageAccess.model === FREE_STORY_IMAGE_MODEL),
      signedIn,
      chooseImages,
      switchingImages,
      imageAccessError,
      local: imageAccess.local,
      disabled: isImageStepBlocked || switchingImages
    },
    hasShortStarted,
    isShortRenderSettingsIconShown,
    isSettingsPanelOpen,
    setIsSettingsPanelOpen,
    isShortLengthDropdownShown: !hasShortStarted && !isShortBeingCreated,
    chosenShortRenderSettings,
    setChosenShortRenderSettings,
    shortPromptDefaults,
    haveShortPromptDefaultsFailedToLoad,
    editedShortPrompts,
    setEditedShortPrompts,
    chatTurns,
    draft,
    setDraft,
    sendDraft,
    chatWarningMessage,
    showChatWarning,
    closeChatWarning,
    startWithTrendAsIdea,
    chooseAnotherTrend,
    firstIdeaQuestions,
    trendFriendsQuestion,
    isFriendsAnswerIncomplete,
    attachedImages: trendAwaitingFriends
      ? trendFriendsQuestion.friendsPicturesInOrder
      : imageAttachments.attachedImages,
    hasReachedAttachedImageLimit: trendAwaitingFriends
      ? trendFriendsQuestion.doBothFriendsHavePicture
      : imageAttachments.hasReachedAttachedImageLimit,
    warnThatImageLimitIsReached: trendAwaitingFriends
      ? undefined
      : imageAttachments.warnThatImageLimitIsReached,
    attachImages: trendAwaitingFriends
      ? trendFriendsQuestion.addPicturesOfFriendsWithoutPicture
      : imageAttachments.attachImages,
    removeAttachedImage: trendAwaitingFriends
      ? trendFriendsQuestion.removeFriendPicture
      : removeAttachedImageAndCloseWarning,
    removeAllAttachedImages: removeAllAttachedImagesAndCloseWarning,
    isWaitingForReply,
    isAgentAnsweringUserMessage,
    turnAwaitingAnswer,
    answerAgentQuestion,
    agentActivity,
    stepPrompt,
    isServerUnreachableWhileShortRuns,
    serverUnreachablePrompt,
    castMembersInChat,
    shortId,
    hasShortLoaded: short !== undefined,
    finalVideo: short?.final ?? null,
    videoModelLabelKey: pickVideoModelLabelKey(short?.engine_id ?? null),
    videoUpscale: short?.upscale ?? null,
    upscaleVideo: () => upscaleVideo(),
    isVideoUpscaleStarting,
    shortSoundtrack,
    shortStoryArcEntries,
    shortStories: listShortStories(short),
    isManualShort: short?.mode === "manual",
    shortScript: short?.script ?? null,
    shortTargetDurationS: short?.target_duration_s ?? null,
    shortName: short?.name ?? "",
    short,
    shortCastSheetGroups,
    gateQuestion,
    gateAnswers,
    shortImages,
    chatImageByAssetId,
    shortImageQuestions,
    shortMode,
    chooseShortMode: setShortMode,
    shortExports,
    chatMessagesInOrder,
    shortChatMessages: shortChatMessages ?? [],
    sceneNumbersApprovedForVideo,
    videoDownloadFileName: buildCutExportFileName(short?.name, "mp4"),
    refreshFinishedVideoLink: () => void refetchShort(),
    videoUrlBeingDownloaded,
    downloadVideoTry: (videoToDownload: {
      assetId: string;
      videoUrl: string;
    }) =>
      void downloadVideoTry(videoToDownload).catch((error: unknown) =>
        console.error("The video could not download:", error)
      ),
    askForChange: () =>
      recordChangeQuestion(GREETING_MESSAGE_COUNT + savedChatTurns.length),
    changeQuestionMessageCounts,
    shortSceneCount: short?.scenes.length ?? 0,
    shortScenes: short?.scenes ?? [],
    isShortVideoBeingRendered,
    isNewShortVideoBeingMade:
      isSceneRenderApproving ||
      (short?.pipeline.status === "running" &&
        !short.before_video_approval &&
        (short.pipeline.stage === "scenes" ||
          short.pipeline.stage === "export")),
    shortPipeline: short?.pipeline
  };
};
