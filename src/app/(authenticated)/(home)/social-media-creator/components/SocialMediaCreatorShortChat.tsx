import { useProjectCut } from "@domains/scriptProject/useProjectCut";
import { buildShortExportSceneTiles } from "@domains/socialMediaCreator/utils/buildShortExportSceneTiles";
import { buildShortSceneTiles } from "@domains/socialMediaCreator/utils/buildShortSceneTiles";
import { buildShortStageHistoryFromPipeline } from "@domains/socialMediaCreator/utils/buildShortStageHistoryFromPipeline";
import { buildShortStorySummaryFromArc } from "@domains/socialMediaCreator/utils/buildShortStorySummaryFromArc";
import { buildShortStorySummaryFromStory } from "@domains/socialMediaCreator/utils/buildShortStorySummaryFromStory";
import { pickShortVideoTimeLeft } from "@domains/socialMediaCreator/utils/pickShortVideoTimeLeft";
import { placeShortResultsInChat } from "@domains/socialMediaCreator/utils/placeShortResultsInChat";
import {
  EMPTY_AGENT_ACTIVITY_HISTORY,
  recordAgentActivityInHistory
} from "@domains/socialMediaCreator/utils/recordAgentActivityInHistory";
import { recordLostServerConnectionInHistory } from "@domains/socialMediaCreator/utils/recordLostServerConnectionInHistory";
import { resolveShortChatCardView } from "@domains/socialMediaCreator/utils/resolveShortChatCardView";
import { useQueue } from "@hooks/queue/useQueue";
import { useToast } from "@store/useToast";
import { cn } from "@utils";
import { Fragment, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { useCurrentTimeTickingEverySecond } from "../useCurrentTimeTickingEverySecond";
import { useShortVideoFilesLoadedForShareSheet } from "../useShortVideoFilesLoadedForShareSheet";
import { useShortVideoMakingTimePrediction } from "../useShortVideoMakingTimePrediction";
import { useShortVideoReadyAnnouncement } from "../useShortVideoReadyAnnouncement";
import {
  ShortChatTurn,
  useSocialMediaCreatorShortChat
} from "../useSocialMediaCreatorShortChat";
import { useSpeechToText } from "../useSpeechToText";
import { useStoryCountWhenShortOpened } from "../useStoryCountWhenShortOpened";

import { ShortRenderSettingsPopover } from "./ShortRenderSettingsPopover";
import { SocialMediaCreatorAgentStepPrompt } from "./SocialMediaCreatorAgentStepPrompt";
import { SocialMediaCreatorBatchChatInput } from "./SocialMediaCreatorBatchChatInput";
import { SocialMediaCreatorChatActivityHistory } from "./SocialMediaCreatorChatActivityHistory";
import { SocialMediaCreatorChatAgentQuestion } from "./SocialMediaCreatorChatAgentQuestion";
import { SocialMediaCreatorChatChangeCard } from "./SocialMediaCreatorChatChangeCard";
import { SocialMediaCreatorChatGreeting } from "./SocialMediaCreatorChatGreeting";
import { SocialMediaCreatorChatImageJobs } from "./SocialMediaCreatorChatImageJobs";
import { SocialMediaCreatorChatMarkdown } from "./SocialMediaCreatorChatMarkdown";
import { SocialMediaCreatorChatSceneTileGrid } from "./SocialMediaCreatorChatSceneTileGrid";
import { SocialMediaCreatorChatScriptCard } from "./SocialMediaCreatorChatScriptCard";
import { SocialMediaCreatorChatStoryCard } from "./SocialMediaCreatorChatStoryCard";
import { SocialMediaCreatorChatUserBubble } from "./SocialMediaCreatorChatUserBubble";
import { SocialMediaCreatorChatVideoPlayer } from "./SocialMediaCreatorChatVideoPlayer";
import { SocialMediaCreatorChatVideoProgress } from "./SocialMediaCreatorChatVideoProgress";
import { SocialMediaCreatorFirstIdeaQuestions } from "./SocialMediaCreatorFirstIdeaQuestions";
import { SocialMediaCreatorGateQuestion } from "./SocialMediaCreatorGateQuestion";
import { SocialMediaCreatorLastKnownAgentActivity } from "./SocialMediaCreatorLastKnownAgentActivity";
import { SocialMediaCreatorManualShortSteps } from "./SocialMediaCreatorManualShortSteps";
import { SocialMediaCreatorPicturesFullWindowViewer } from "./SocialMediaCreatorPicturesFullWindowViewer";
import { SocialMediaCreatorScriptReaderDialog } from "./SocialMediaCreatorScriptReaderDialog";
import { SocialMediaCreatorShortCastCard } from "./SocialMediaCreatorShortCastCard";
import { SocialMediaCreatorShortCastCardBeingDrawn } from "./SocialMediaCreatorShortCastCardBeingDrawn";
import { SocialMediaCreatorShortCastCardWithoutPicture } from "./SocialMediaCreatorShortCastCardWithoutPicture";
import { SocialMediaCreatorShortLengthDropdown } from "./SocialMediaCreatorShortLengthDropdown";
import { SocialMediaCreatorShortModeSwitcher } from "./SocialMediaCreatorShortModeSwitcher";
import { SocialMediaCreatorTimedAgentActivity } from "./SocialMediaCreatorTimedAgentActivity";
import { SocialMediaCreatorTrendCards } from "./SocialMediaCreatorTrendCards";
import { StoryImageAccess } from "./StoryImageAccess";

type Props = {
  shortChat: ReturnType<typeof useSocialMediaCreatorShortChat>;
};

const GREETING_TURN_COUNT = 1;
const DISPLAYED_TURN_COUNT_AFTER_FIRST_IDEA = GREETING_TURN_COUNT + 1;

export const SocialMediaCreatorShortChat: React.FC<Props> = ({ shortChat }) => {
  const { t } = useTranslation();
  const {
    hasShortStarted,
    isShortRenderSettingsIconShown,
    isShortLengthDropdownShown,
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
    startWithTrendAsIdea,
    firstIdeaQuestions,
    attachedImages,
    attachImages,
    removeAttachedImage,
    isWaitingForReply,
    isAgentAnsweringUserMessage,
    turnAwaitingAnswer,
    answerAgentQuestion,
    agentActivity,
    stepPrompt,
    isServerUnreachableWhileShortRuns,
    serverUnreachablePrompt,
    castMembersInChat,
    finalVideo,
    videoUpscale,
    upscaleVideo,
    isVideoUpscaleStarting,
    shortId,
    hasShortLoaded,
    shortStoryArcEntries,
    shortExports,
    chatMessagesInOrder,
    videoDownloadFileName,
    refreshFinishedVideoLink,
    shortPipeline,
    videoUrlBeingDownloaded,
    downloadVideoTry,
    askForChange,
    changeQuestionMessageCounts,
    shortSceneCount,
    shortScenes,
    isShortVideoBeingRendered,
    isNewShortVideoBeingMade,
    shortStories,
    isManualShort,
    shortScript,
    shortTargetDurationS,
    shortName,
    short,
    shortCastSheetGroups,
    gateQuestion,
    gateAnswers,
    shortImages,
    chatImageByAssetId,
    shortImageQuestions,
    shortMode,
    chooseShortMode
  } = shortChat;
  const [isScriptReaderOpen, setIsScriptReaderOpen] = useState(false);
  const { showErrorToast } = useToast();
  const speechToText = useSpeechToText({
    onTranscript: setDraft,
    onProblem: (problem) =>
      showErrorToast({
        message: t(`social_media_creator.manual.microphone.problem.${problem}`)
      })
  });
  const shortScriptTitle = shortScript?.split("\n")[0]?.trim() || shortName;
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);

  const displayedMessageRoles: ("user" | "assistant")[] = [
    "assistant",
    ...chatTurns.map((turn) => turn.role)
  ];
  const currentTime = useCurrentTimeTickingEverySecond();
  const [activityHistory, setActivityHistory] = useState(
    EMPTY_AGENT_ACTIVITY_HISTORY
  );
  const [serverUnreachableSince, setServerUnreachableSince] = useState<
    number | null
  >(null);
  const [fullWindowCastMemberToken, setFullWindowCastMemberToken] = useState<
    string | null
  >(null);
  const castMembersWithPictureInChatOrder = castMembersInChat
    .filter(
      ({ castMember, castMemberPictureState }) =>
        castMemberPictureState === "drawn" && castMember.url !== null
    )
    .sort((a, b) => a.afterDisplayedMessageCount - b.afterDisplayedMessageCount)
    .map(({ castMember }) => castMember);
  const isFullWindowCastMemberPictureGone =
    fullWindowCastMemberToken !== null &&
    !castMembersWithPictureInChatOrder.some(
      (castMember) => castMember.token === fullWindowCastMemberToken
    );
  if (isFullWindowCastMemberPictureGone) setFullWindowCastMemberToken(null);
  const isOpeningShortThatAlreadyRan =
    activityHistory.entries.length === 0 && shortPipeline !== undefined;
  const activityHistoryToRecordInto = isOpeningShortThatAlreadyRan
    ? buildShortStageHistoryFromPipeline({
        shortPipeline,
        afterDisplayedMessageCount: GREETING_TURN_COUNT + 1,
        hasStory: shortStories.length > 0
      })
    : activityHistory;
  const hasServerAnsweredAgainAfterConnectionLoss =
    serverUnreachableSince !== null && !isServerUnreachableWhileShortRuns;
  const activityHistoryWithLostConnection =
    hasServerAnsweredAgainAfterConnectionLoss
      ? recordLostServerConnectionInHistory({
          activityHistory: activityHistoryToRecordInto,
          connectionLostAt: serverUnreachableSince,
          connectionBackAt: currentTime,
          displayedMessageCount: displayedMessageRoles.length
        })
      : activityHistoryToRecordInto;
  const recordedActivityHistory = recordAgentActivityInHistory({
    activityHistory: activityHistoryWithLostConnection,
    shownActivity: agentActivity,
    displayedMessageRoles,
    now: currentTime
  });
  if (recordedActivityHistory !== activityHistory)
    setActivityHistory(recordedActivityHistory);
  if (isServerUnreachableWhileShortRuns && serverUnreachableSince === null)
    setServerUnreachableSince(currentTime);
  if (hasServerAnsweredAgainAfterConnectionLoss)
    setServerUnreachableSince(null);
  const isLatestActivityInHistoryShownLive =
    recordedActivityHistory.isLatestEntryOngoing &&
    recordedActivityHistory.entries.at(-1)?.activity === agentActivity;
  const liveActivityStartedAt = isLatestActivityInHistoryShownLive
    ? (recordedActivityHistory.entries.at(-1)?.activityStartedAt ?? null)
    : null;
  const finishedActivities = isLatestActivityInHistoryShownLive
    ? recordedActivityHistory.entries.slice(0, -1)
    : recordedActivityHistory.entries;
  const listFinishedActivitiesAfterTurn = (displayedTurnCount: number) =>
    finishedActivities.filter(
      (finishedActivity) =>
        finishedActivity.afterDisplayedMessageCount === displayedTurnCount
    );
  const storyCountWhenShortOpened = useStoryCountWhenShortOpened({
    shortId,
    hasShortLoaded,
    storyCount: isManualShort
      ? shortStories.length
      : shortStoryArcEntries.length
  });
  const isStoryWrittenSinceShortOpened = (storyIndex: number) =>
    storyCountWhenShortOpened !== null &&
    storyIndex >= storyCountWhenShortOpened;
  const storyArcsInChat = placeShortResultsInChat({
    shortResults: shortStoryArcEntries,
    chatMessagesInOrder,
    afterFirstIdeaDisplayedMessageCount: DISPLAYED_TURN_COUNT_AFTER_FIRST_IDEA
  }).map((storyArcInChat, storyArcIndex) => ({
    ...storyArcInChat,
    storySummary: buildShortStorySummaryFromArc({
      arc: storyArcInChat.shortResult.arc,
      scriptWrittenFromArc:
        storyArcIndex === shortStoryArcEntries.length - 1 ? shortScript : null,
      lengthS: shortTargetDurationS
    }),
    isStoryWrittenLive: isStoryWrittenSinceShortOpened(storyArcIndex)
  }));
  const renderScriptCardAfterTurn = (displayedTurnCount: number) =>
    shortScript &&
    storyArcsInChat.at(-1)?.afterDisplayedMessageCount ===
      displayedTurnCount && (
      <SocialMediaCreatorChatScriptCard
        title={shortScriptTitle}
        script={shortScript}
        durationS={shortTargetDurationS}
        onOpen={() => setIsScriptReaderOpen(true)}
      />
    );
  const renderActivityHistoryAfterTurn = (displayedTurnCount: number) => {
    const finishedActivitiesAfterTurn =
      listFinishedActivitiesAfterTurn(displayedTurnCount);
    const storyArcsAfterTurn = storyArcsInChat.filter(
      (storyArcInChat) =>
        storyArcInChat.afterDisplayedMessageCount === displayedTurnCount
    );
    if (storyArcsAfterTurn.length === 0)
      return (
        <SocialMediaCreatorChatActivityHistory
          finishedActivities={finishedActivitiesAfterTurn}
        />
      );
    const storyArcPositionAfterScriptWriting =
      finishedActivitiesAfterTurn.findLastIndex(
        (finishedActivity) => finishedActivity.activity === "writingScript"
      ) + 1;
    return (
      <>
        <SocialMediaCreatorChatActivityHistory
          finishedActivities={finishedActivitiesAfterTurn.slice(
            0,
            storyArcPositionAfterScriptWriting
          )}
        />
        {storyArcsAfterTurn.map((storyArcInChat, storyArcIndex) => (
          <SocialMediaCreatorChatStoryCard
            key={`story-arc-${displayedTurnCount}-${storyArcIndex}`}
            storySummary={storyArcInChat.storySummary}
            isStoryWrittenLive={storyArcInChat.isStoryWrittenLive}
          />
        ))}
        {renderScriptCardAfterTurn(displayedTurnCount)}
        <SocialMediaCreatorChatActivityHistory
          finishedActivities={finishedActivitiesAfterTurn.slice(
            storyArcPositionAfterScriptWriting
          )}
        />
      </>
    );
  };

  const storiesInChat = placeShortResultsInChat({
    shortResults: shortStories,
    chatMessagesInOrder,
    afterFirstIdeaDisplayedMessageCount: DISPLAYED_TURN_COUNT_AFTER_FIRST_IDEA
  });
  const renderStoriesAfterTurn = (displayedTurnCount: number) =>
    storiesInChat
      .filter(
        (storyInChat) =>
          storyInChat.afterDisplayedMessageCount === displayedTurnCount
      )
      .map((storyInChat, storyIndex) => (
        <Fragment key={`story-${displayedTurnCount}-${storyIndex}`}>
          <SocialMediaCreatorChatStoryCard
            storySummary={buildShortStorySummaryFromStory(
              storyInChat.shortResult.story
            )}
            isStoryWrittenLive={isStoryWrittenSinceShortOpened(
              storiesInChat.indexOf(storyInChat)
            )}
          />
          {storyInChat === storiesInChat.at(-1) && shortImages.length > 0 && (
            <SocialMediaCreatorChatImageJobs
              images={shortImages}
              chatImageByAssetId={chatImageByAssetId}
              imageBeingAskedAbout={shortImageQuestions.imageBeingAskedAbout}
              imageQuestionNumber={shortImageQuestions.imageQuestionNumber}
              imageQuestionCount={shortImageQuestions.imageQuestionCount}
              isDisabled={isWaitingForReply}
              onAnswer={shortImageQuestions.answerImageQuestion}
              onWriteInstructions={() => {
                shortImageQuestions.skipImageQuestions();
                chatInputRef.current?.focus();
              }}
              onAskAgain={shortImageQuestions.askAboutImageAgain}
            />
          )}
        </Fragment>
      ));
  const renderChangeCardsOfTurn = (turn: ShortChatTurn) => {
    if (turn.role !== "assistant" || turn.cards.length === 0) return null;
    return (
      <div className="flex flex-col gap-2">
        {turn.cards.map((card, cardIndex) => {
          const view = resolveShortChatCardView({
            card,
            short,
            sheetGroups: shortCastSheetGroups
          });
          const key = `${card.type}-${card.token ?? card.timeline_id ?? ""}-${cardIndex}`;
          if (view === null) return null;
          const isShownOnRequest = card.change === "show";
          if (view.kind === "story") {
            const storySummary = short?.story
              ? buildShortStorySummaryFromStory(short.story)
              : storyArcsInChat.at(-1)?.storySummary;
            return isShownOnRequest && storySummary ? (
              <SocialMediaCreatorChatStoryCard
                key={key}
                storySummary={storySummary}
                isStoryWrittenLive={false}
              />
            ) : null;
          }
          if (view.kind === "script")
            return isShownOnRequest && shortScript ? (
              <SocialMediaCreatorChatScriptCard
                key={key}
                title={shortScriptTitle}
                script={shortScript}
                durationS={shortTargetDurationS}
                onOpen={() => setIsScriptReaderOpen(true)}
              />
            ) : null;
          return <SocialMediaCreatorChatChangeCard key={key} view={view} />;
        })}
      </div>
    );
  };

  const { data: allQueueItems } = useQueue({
    areRendersExpectedToAppear: isShortVideoBeingRendered
  });
  const shortSceneRenderQueueItems = (allQueueItems ?? []).filter(
    (queueItem) => queueItem.project_id === shortId
  );
  const { predictedVideoMakingTimeMinutes, videoMakingStartedAt } =
    useShortVideoMakingTimePrediction({
      shortId,
      hasShortLoaded,
      isShortVideoBeingRendered,
      shortPipelineStatus: shortPipeline?.status,
      sceneCount: shortSceneCount,
      shortSceneRenderQueueItems,
      currentTime
    });
  useShortVideoReadyAnnouncement({
    shortId,
    hasShortLoaded,
    isShortVideoBeingRendered,
    shortPipelineStatus: shortPipeline?.status
  });
  const isScriptBeingWritten = agentActivity === "writingScript";
  const liveStatusLineTimerStartedAt =
    videoMakingStartedAt ??
    (isScriptBeingWritten ? liveActivityStartedAt : null);
  const shortVideoTimeLeft = pickShortVideoTimeLeft({
    predictedVideoMakingTimeMinutes,
    videoMakingElapsedMs:
      videoMakingStartedAt === null ? 0 : currentTime - videoMakingStartedAt
  });

  const { data: shortCut } = useProjectCut(shortId, {
    isAnyShotRendering: isShortVideoBeingRendered
  });
  const shortCutShots = shortCut?.shots ?? [];
  const shortSceneTiles = buildShortSceneTiles({
    shortScenes,
    cutShots: shortCutShots,
    sceneRenderQueueItems: shortSceneRenderQueueItems
  });
  const hasVideoRunStoppedEarly =
    (shortPipeline?.status === "failed" ||
      shortPipeline?.status === "paused") &&
    (shortPipeline.stage === "scenes" || shortPipeline.stage === "export");
  const areScenesOfStoppedFirstVideoShown =
    hasVideoRunStoppedEarly &&
    !isShortVideoBeingRendered &&
    shortExports.length === 0 &&
    shortSceneTiles.some(
      (sceneTile) => sceneTile.sceneRenderStatus === "ready"
    );
  const combinedVideosInChat = placeShortResultsInChat({
    shortResults: shortExports,
    chatMessagesInOrder,
    afterFirstIdeaDisplayedMessageCount: DISPLAYED_TURN_COUNT_AFTER_FIRST_IDEA
  });
  const isShortVideoFileLoadedForShareSheet =
    useShortVideoFilesLoadedForShareSheet(
      shortExports.map((shortExport) => shortExport.url)
    );
  const renderCombinedVideosAfterTurn = (displayedTurnCount: number) =>
    combinedVideosInChat
      .filter(
        (combinedVideoInChat) =>
          combinedVideoInChat.afterDisplayedMessageCount === displayedTurnCount
      )
      .map(({ shortResult: combinedVideo }) => {
        const isCombinedVideoTheCurrentVideo =
          combinedVideo.asset_id === finalVideo?.asset_id;
        const isVideoUpscaleRunning =
          isVideoUpscaleStarting || videoUpscale?.status === "running";
        const isChangeSomethingOfferedOnCombinedVideo =
          isCombinedVideoTheCurrentVideo &&
          !isNewShortVideoBeingMade &&
          !isVideoUpscaleRunning;
        const isUpscaleOfferedOnCombinedVideo =
          isCombinedVideoTheCurrentVideo &&
          videoUpscale !== null &&
          ((videoUpscale.status === "available" && !isNewShortVideoBeingMade) ||
            isVideoUpscaleRunning);
        const upscaleOfferedOnCombinedVideo = isUpscaleOfferedOnCombinedVideo
          ? videoUpscale
          : null;
        const combinedVideoSceneTiles = buildShortExportSceneTiles({
          exportCreatedAt: combinedVideo.created_at,
          shortScenes,
          cutShots: shortCutShots
        });
        return (
          <Fragment key={combinedVideo.asset_id}>
            {combinedVideoSceneTiles.length > 0 && (
              <SocialMediaCreatorChatSceneTileGrid
                sceneTiles={combinedVideoSceneTiles}
              />
            )}
            <SocialMediaCreatorChatVideoPlayer
              assetId={combinedVideo.asset_id}
              videoUrl={combinedVideo.url}
              thumbnailUrl={combinedVideo.thumbnail_url}
              downloadFileName={videoDownloadFileName}
              onVideoLinkExpired={refreshFinishedVideoLink}
              makingTimeLabel={null}
            />
            <SocialMediaCreatorAgentStepPrompt
              prompt={{
                promptId: `videoReady-${combinedVideo.asset_id}`,
                text: t("social_media_creator.agentSteps.download.label"),
                actions: [
                  {
                    label: isShortVideoFileLoadedForShareSheet(
                      combinedVideo.url
                    )
                      ? t("social_media_creator.agentSteps.actions.saveVideo")
                      : t("social_media_creator.agentSteps.actions.download"),
                    testId: "short-chat-download-video",
                    isActionPending:
                      videoUrlBeingDownloaded === combinedVideo.url,
                    onPress: () => downloadVideoTry(combinedVideo.url)
                  },
                  ...(isChangeSomethingOfferedOnCombinedVideo
                    ? [
                        {
                          label: t(
                            "social_media_creator.agentSteps.download.editLabel"
                          ),
                          testId: "short-chat-change-something",
                          onPress: () => {
                            askForChange();
                            chatInputRef.current?.focus();
                          }
                        }
                      ]
                    : []),
                  ...(upscaleOfferedOnCombinedVideo
                    ? [
                        {
                          label: t(
                            "social_media_creator.agentSteps.actions.upscale",
                            {
                              resolution:
                                upscaleOfferedOnCombinedVideo.final_resolution
                            }
                          ),
                          testId: "short-chat-upscale-video",
                          credits:
                            upscaleOfferedOnCombinedVideo.estimated_credits,
                          isActionPending: isVideoUpscaleRunning,
                          isActionDisabled: isWaitingForReply,
                          onPress: upscaleVideo
                        }
                      ]
                    : [])
                ]
              }}
              isDisabled={false}
            />
          </Fragment>
        );
      });

  const renderChangeQuestionAfterTurn = (displayedTurnCount: number) =>
    changeQuestionMessageCounts.includes(displayedTurnCount) && (
      <>
        <div className="flex justify-end">
          <SocialMediaCreatorChatUserBubble
            text={t("social_media_creator.agentSteps.download.editLabel")}
            images={[]}
          />
        </div>
        <SocialMediaCreatorChatMarkdown
          markdown={t(
            "social_media_creator.agentSteps.download.changeQuestion"
          )}
        />
      </>
    );

  const renderCastMembersAfterTurn = (displayedTurnCount: number) => {
    const castMembersAfterTurn = castMembersInChat.filter(
      (castMemberInChat) =>
        castMemberInChat.afterDisplayedMessageCount === displayedTurnCount
    );
    if (castMembersAfterTurn.length === 0) return null;
    return (
      <div
        data-testid="batch-chat-asset-cards"
        className="grid grid-cols-4 gap-2"
      >
        {castMembersAfterTurn.map(({ castMember, castMemberPictureState }) => {
          if (castMemberPictureState === "beingDrawn")
            return (
              <SocialMediaCreatorShortCastCardBeingDrawn
                key={castMember.token}
                castMemberName={castMember.name}
              />
            );
          if (castMemberPictureState === "drawn" && castMember.url !== null)
            return (
              <SocialMediaCreatorShortCastCard
                key={castMember.token}
                castMemberName={castMember.name}
                castMemberImageUrl={castMember.url}
                onOpenInFullWindow={() =>
                  setFullWindowCastMemberToken(castMember.token)
                }
              />
            );
          return (
            <SocialMediaCreatorShortCastCardWithoutPicture
              key={castMember.token}
              castMemberName={castMember.name}
              hasPictureFailed={castMemberPictureState === "failed"}
            />
          );
        })}
      </div>
    );
  };
  const renderStepsAfterTurn = (displayedTurnCount: number) =>
    isManualShort ? (
      <SocialMediaCreatorManualShortSteps
        finishedActivities={listFinishedActivitiesAfterTurn(displayedTurnCount)}
        gateAnswers={gateAnswers.filter(
          (gateAnswer) =>
            gateAnswer.afterDisplayedMessageCount === displayedTurnCount
        )}
        storyCards={renderStoriesAfterTurn(displayedTurnCount)}
        scriptCard={renderScriptCardAfterTurn(displayedTurnCount)}
        castCards={renderCastMembersAfterTurn(displayedTurnCount)}
      />
    ) : (
      <>
        {renderActivityHistoryAfterTurn(displayedTurnCount)}
        {renderStoriesAfterTurn(displayedTurnCount)}
        {renderCastMembersAfterTurn(displayedTurnCount)}
      </>
    );
  const castMembersInChatScrollSignature = castMembersInChat
    .map(
      ({ castMember, afterDisplayedMessageCount, castMemberPictureState }) =>
        `${castMember.token}:${afterDisplayedMessageCount}:${castMemberPictureState}`
    )
    .join(",");

  const hasUserPostedFirstIdea =
    hasShortStarted ||
    chatTurns.length > 0 ||
    firstIdeaQuestions.ideaAwaitingGenre !== null;

  const isShowingTrendCards =
    !hasShortStarted &&
    chatTurns.length === 0 &&
    firstIdeaQuestions.ideaAwaitingGenre === null;

  const isAgentQuestionOpen = turnAwaitingAnswer !== null;
  const isImageQuestionOpen = shortImageQuestions.imageBeingAskedAbout !== null;
  const isAnyChatQuestionOpen = isAgentQuestionOpen || isImageQuestionOpen;
  const isWaitingAtGate = gateQuestion !== null && !isAnyChatQuestionOpen;
  const isGateQuestionShown = isWaitingAtGate && !isAgentAnsweringUserMessage;
  const chatInputPlaceholder = firstIdeaQuestions.isAwaitingGenre
    ? t("social_media_creator.genreQuestion.ownGenrePlaceholder")
    : isAnyChatQuestionOpen
      ? t("social_media_creator.shorts.choiceCard.typedAnswerPlaceholder")
      : isWaitingAtGate
        ? t("social_media_creator.manual.changePlaceholder")
        : t("social_media_creator.batch.inputPlaceholder.label");
  const addExampleToDraft = (example: string) => {
    speechToText.cancelListening();
    setDraft(draft.trim() ? `${draft.trimEnd()}\n${example}` : example);
    chatInputRef.current?.focus();
  };

  // oxlint-disable-next-line custom-react/no-use-effect -- external sync: the newest message only exists in the DOM after it renders, so the scroll position has to be set afterwards
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [
    chatTurns.length,
    agentActivity,
    stepPrompt?.promptId,
    serverUnreachablePrompt?.promptId,
    castMembersInChatScrollSignature,
    combinedVideosInChat.length,
    storyArcsInChat.length,
    storiesInChat.length,
    gateQuestion?.gate,
    isGateQuestionShown,
    gateAnswers.length,
    changeQuestionMessageCounts.length,
    isShortVideoBeingRendered,
    firstIdeaQuestions.ideaAwaitingGenre
  ]);

  return (
    <div
      data-testid="social-media-creator-batch-chat"
      className="flex min-h-0 w-full flex-1 flex-col gap-2"
    >
      <div
        data-testid="social-media-creator-page-scroll"
        className="min-h-0 flex-1 overflow-y-auto scrollbar-custom [container-type:size]"
      >
        <div className="mx-auto flex min-h-full w-full max-w-90 flex-col p-3 md:max-w-156">
          <div className="mt-auto flex flex-col gap-5">
            {!hasUserPostedFirstIdea && <SocialMediaCreatorChatGreeting />}
            <SocialMediaCreatorChatActivityHistory
              finishedActivities={listFinishedActivitiesAfterTurn(
                GREETING_TURN_COUNT
              )}
            />
            {renderCombinedVideosAfterTurn(GREETING_TURN_COUNT)}
            {renderChangeQuestionAfterTurn(GREETING_TURN_COUNT)}

            {isShowingTrendCards && (
              <SocialMediaCreatorTrendCards
                onChooseTrend={startWithTrendAsIdea}
              />
            )}

            <SocialMediaCreatorFirstIdeaQuestions
              firstIdeaQuestions={firstIdeaQuestions}
            />

            {chatTurns.map((turn, turnIndex) => (
              <Fragment key={`${turn.role}-${turnIndex}`}>
                <div
                  data-testid={`batch-chat-message-${turnIndex + GREETING_TURN_COUNT}`}
                  className={cn(turn.role === "user" && "flex justify-end")}
                >
                  {turn.role === "user" ? (
                    <SocialMediaCreatorChatUserBubble
                      text={turn.content}
                      images={turn.images}
                    />
                  ) : turn.agentQuestion ? (
                    <SocialMediaCreatorChatAgentQuestion
                      agentQuestion={turn.agentQuestion}
                      isAwaitingAnswer={turn === turnAwaitingAnswer}
                      isDisabled={isWaitingForReply}
                      onAnswer={answerAgentQuestion}
                      onWriteOwnAnswer={() => chatInputRef.current?.focus()}
                    />
                  ) : (
                    <SocialMediaCreatorChatMarkdown markdown={turn.content} />
                  )}
                </div>
                {renderChangeCardsOfTurn(turn)}
                {renderStepsAfterTurn(turnIndex + GREETING_TURN_COUNT + 1)}
                {renderCombinedVideosAfterTurn(
                  turnIndex + GREETING_TURN_COUNT + 1
                )}
                {renderChangeQuestionAfterTurn(
                  turnIndex + GREETING_TURN_COUNT + 1
                )}
              </Fragment>
            ))}

            {hasVideoRunStoppedEarly &&
              shortScenes.map((scene) =>
                scene.status === "failed" && scene.error ? (
                  <p
                    key={scene.timeline_id}
                    className="text-sm break-words"
                    role="alert"
                  >
                    <strong>
                      {t("social_media_creator.videoWait.sceneLabel", {
                        sceneNumber: scene.number
                      })}
                    </strong>{" "}
                    {scene.error}
                  </p>
                ) : null
              )}
            {areScenesOfStoppedFirstVideoShown && (
              <SocialMediaCreatorChatSceneTileGrid
                sceneTiles={shortSceneTiles}
              />
            )}

            {stepPrompt && (
              <SocialMediaCreatorAgentStepPrompt
                key={stepPrompt.promptId}
                prompt={stepPrompt}
                isDisabled={isWaitingForReply}
              />
            )}

            {gateQuestion && isGateQuestionShown && (
              <SocialMediaCreatorGateQuestion
                key={`gate-${gateQuestion.gate}`}
                gate={gateQuestion.gate}
                estimatedCredits={gateQuestion.estimatedCredits}
                examples={gateQuestion.examples}
                isDisabled={isWaitingForReply}
                isGoingAhead={gateQuestion.isGoingAhead}
                onGoAhead={gateQuestion.goAhead}
                onPickExample={addExampleToDraft}
              />
            )}

            {isShortVideoBeingRendered && (
              <SocialMediaCreatorChatVideoProgress
                sceneTiles={shortSceneTiles}
                areScenesBeingPutTogether={
                  shortPipeline?.status === "running" &&
                  shortPipeline.stage === "export"
                }
                shortVideoTimeLeft={shortVideoTimeLeft}
              />
            )}
            {agentActivity && !isServerUnreachableWhileShortRuns && (
              <SocialMediaCreatorTimedAgentActivity
                key={agentActivity}
                activity={agentActivity}
                activityStartedAt={liveActivityStartedAt}
                runStartedAt={liveStatusLineTimerStartedAt}
              />
            )}
            {agentActivity && isServerUnreachableWhileShortRuns && (
              <SocialMediaCreatorLastKnownAgentActivity
                activity={agentActivity}
                activityStartedAt={liveActivityStartedAt}
                serverUnreachableSince={serverUnreachableSince ?? currentTime}
              />
            )}
            {serverUnreachablePrompt && (
              <SocialMediaCreatorAgentStepPrompt
                key={serverUnreachablePrompt.promptId}
                prompt={serverUnreachablePrompt}
                isDisabled={false}
              />
            )}
            <div ref={chatBottomRef} />
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-90 shrink-0 flex-col gap-2 px-3 pb-3 md:max-w-156">
        {shortChat.local ? (
          <StoryImageAccess
            choice={shortChat.imageChoice}
            model={shortChat.localImageModel}
            textModel={shortChat.textModel}
          />
        ) : (
          !hasShortStarted && (
            <div className="text-center text-xs text-glyph-secondary">
              {t("social_media_creator.cloudModels")}
            </div>
          )
        )}
        {shortChat.local &&
          (shortChat.queuedEdits > 0 || shortChat.rememberedEdits > 0) && (
            <div
              role="status"
              className="text-center text-xs text-glyph-secondary"
            >
              {t(
                short?.before_video_approval && shortChat.queuedEdits > 0
                  ? "social_media_creator.localEditsBeforeVideo"
                  : "social_media_creator.localEdits",
                {
                  queued: shortChat.queuedEdits,
                  remembered: shortChat.rememberedEdits
                }
              )}
            </div>
          )}
        <SocialMediaCreatorBatchChatInput
          textareaRef={chatInputRef}
          isSubmitDisabled={shortChat.imageChoice.disabled}
          value={draft}
          isSending={isWaitingForReply}
          isInputWaitingForUser={
            (isGateQuestionShown || isAnyChatQuestionOpen) && !isWaitingForReply
          }
          placeholder={chatInputPlaceholder}
          attachedImages={attachedImages}
          controlsBesideAttachButton={
            <>
              {isShortLengthDropdownShown && (
                <SocialMediaCreatorShortLengthDropdown
                  shortLengthOptions={firstIdeaQuestions.shortLengthOptions}
                  chosenShortLengthKey={firstIdeaQuestions.chosenShortLengthKey}
                  onChooseShortLength={firstIdeaQuestions.chooseShortLength}
                />
              )}
              {isShortRenderSettingsIconShown && (
                <ShortRenderSettingsPopover
                  chosenShortRenderSettings={chosenShortRenderSettings}
                  onChange={setChosenShortRenderSettings}
                  shortPromptDefaults={shortPromptDefaults}
                  haveShortPromptDefaultsFailedToLoad={
                    haveShortPromptDefaultsFailedToLoad
                  }
                  editedShortPrompts={editedShortPrompts}
                  onEditedShortPromptsChange={setEditedShortPrompts}
                />
              )}
            </>
          }
          microphone={
            speechToText.isSpeechRecognitionSupported
              ? {
                  isListening: speechToText.isListening,
                  onToggle: () =>
                    speechToText.isListening
                      ? speechToText.stopListening()
                      : void speechToText.startListening(draft)
                }
              : undefined
          }
          onChange={(typedDraft) => {
            speechToText.cancelListening();
            setDraft(typedDraft);
          }}
          onAttachImages={attachImages}
          onRemoveImage={removeAttachedImage}
          onSubmit={() => {
            speechToText.cancelListening();
            sendDraft();
          }}
        />
        {isShortLengthDropdownShown && (
          <SocialMediaCreatorShortModeSwitcher
            shortMode={shortMode}
            onChooseShortMode={chooseShortMode}
          />
        )}
      </div>

      {shortScript && (
        <SocialMediaCreatorScriptReaderDialog
          script={shortScript}
          isOpen={isScriptReaderOpen}
          onOpenChange={setIsScriptReaderOpen}
        />
      )}

      {fullWindowCastMemberToken !== null && (
        <SocialMediaCreatorPicturesFullWindowViewer
          pictures={castMembersWithPictureInChatOrder.map((castMember) => ({
            pictureId: castMember.token,
            name: castMember.name,
            url: castMember.url ?? ""
          }))}
          shownPictureId={fullWindowCastMemberToken}
          onShowPicture={setFullWindowCastMemberToken}
          onClose={() => setFullWindowCastMemberToken(null)}
        />
      )}
    </div>
  );
};
