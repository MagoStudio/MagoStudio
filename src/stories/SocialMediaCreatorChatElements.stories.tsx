import { Text } from "@components/Text";
import { i18n } from "@config/i18n";
import {
  DEFAULT_SHORT_LENGTH_OPTION_KEY,
  SHORT_LENGTH_OPTION_KEYS,
  ShortLengthOptionKey
} from "@domains/socialMediaCreator/constants";
import { buildShortImageJobChange } from "@domains/socialMediaCreator/utils/buildShortImageJobChange";
import { ShortSceneTile } from "@domains/socialMediaCreator/utils/buildShortSceneTiles";
import { buildShortStorySummaryFromArc } from "@domains/socialMediaCreator/utils/buildShortStorySummaryFromArc";
import { buildShortStorySummaryFromStory } from "@domains/socialMediaCreator/utils/buildShortStorySummaryFromStory";
import { ShownAgentActivity } from "@domains/socialMediaCreator/utils/recordAgentActivityInHistory";
import { ShortChatCardView } from "@domains/socialMediaCreator/utils/resolveShortChatCardView";
import { SocialMediaCreatorAgentActivity } from "@home/social-media-creator/components/SocialMediaCreatorAgentActivity";
import { SocialMediaCreatorAgentStepPrompt } from "@home/social-media-creator/components/SocialMediaCreatorAgentStepPrompt";
import { SocialMediaCreatorBatchChatInput } from "@home/social-media-creator/components/SocialMediaCreatorBatchChatInput";
import { SocialMediaCreatorChatActivityHistory } from "@home/social-media-creator/components/SocialMediaCreatorChatActivityHistory";
import { SocialMediaCreatorChatAgentQuestion } from "@home/social-media-creator/components/SocialMediaCreatorChatAgentQuestion";
import { SocialMediaCreatorChatChangeCard } from "@home/social-media-creator/components/SocialMediaCreatorChatChangeCard";
import { SocialMediaCreatorChatChoiceCard } from "@home/social-media-creator/components/SocialMediaCreatorChatChoiceCard";
import { SocialMediaCreatorChatGateAnswers } from "@home/social-media-creator/components/SocialMediaCreatorChatGateAnswers";
import { SocialMediaCreatorChatGreeting } from "@home/social-media-creator/components/SocialMediaCreatorChatGreeting";
import { SocialMediaCreatorChatImageJobs } from "@home/social-media-creator/components/SocialMediaCreatorChatImageJobs";
import { ChatImage } from "@home/social-media-creator/components/SocialMediaCreatorChatImageThumbnails";
import { SocialMediaCreatorChatMarkdown } from "@home/social-media-creator/components/SocialMediaCreatorChatMarkdown";
import { SocialMediaCreatorChatSceneTileGrid } from "@home/social-media-creator/components/SocialMediaCreatorChatSceneTileGrid";
import { SocialMediaCreatorChatScriptCard } from "@home/social-media-creator/components/SocialMediaCreatorChatScriptCard";
import { SocialMediaCreatorChatStoryCard } from "@home/social-media-creator/components/SocialMediaCreatorChatStoryCard";
import { SocialMediaCreatorChatUserBubble } from "@home/social-media-creator/components/SocialMediaCreatorChatUserBubble";
import { SocialMediaCreatorChatVideoPlayer } from "@home/social-media-creator/components/SocialMediaCreatorChatVideoPlayer";
import { SocialMediaCreatorChatVideoProgress } from "@home/social-media-creator/components/SocialMediaCreatorChatVideoProgress";
import { SocialMediaCreatorGateQuestion } from "@home/social-media-creator/components/SocialMediaCreatorGateQuestion";
import { SocialMediaCreatorLastKnownAgentActivity } from "@home/social-media-creator/components/SocialMediaCreatorLastKnownAgentActivity";
import { SocialMediaCreatorOnboardingBackground } from "@home/social-media-creator/components/SocialMediaCreatorOnboardingBackground";
import { SocialMediaCreatorScriptReaderDialog } from "@home/social-media-creator/components/SocialMediaCreatorScriptReaderDialog";
import { SocialMediaCreatorShortCastCard } from "@home/social-media-creator/components/SocialMediaCreatorShortCastCard";
import { SocialMediaCreatorShortCastCardBeingDrawn } from "@home/social-media-creator/components/SocialMediaCreatorShortCastCardBeingDrawn";
import { SocialMediaCreatorShortCastCardWithoutPicture } from "@home/social-media-creator/components/SocialMediaCreatorShortCastCardWithoutPicture";
import { SocialMediaCreatorShortLengthDropdown } from "@home/social-media-creator/components/SocialMediaCreatorShortLengthDropdown";
import { SocialMediaCreatorShortModeSwitcher } from "@home/social-media-creator/components/SocialMediaCreatorShortModeSwitcher";
import { SocialMediaCreatorTimedAgentActivity } from "@home/social-media-creator/components/SocialMediaCreatorTimedAgentActivity";
import { SocialMediaCreatorTrendCards } from "@home/social-media-creator/components/SocialMediaCreatorTrendCards";
import { SocialMediaCreatorTrendFriendsQuestion } from "@home/social-media-creator/components/SocialMediaCreatorTrendFriendsQuestion";
import { useShortImageQuestions } from "@home/social-media-creator/useShortImageQuestions";
import { ShortArc, ShortImage, ShortMode, ShortStory } from "@schemas/short";
import { Meta, StoryObj } from "@storybook/react-vite";
import React, { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

const SAMPLE_PICTURE_SRCS = {
  captain: "/social-media-creator/genres/historical-epic.png",
  cabin: "/social-media-creator/genres/whimsical-animation.png",
  atrium: "/social-media-creator/genres/ink-legend.png"
};
const SAMPLE_CLIP_SRCS = {
  first: "/social-media-creator/trends/trend-historical-influencers.mp4",
  second: "/social-media-creator/trends/trend-hp-ep2.mp4",
  third: "/social-media-creator/trends/trend-corn-and-tomato.mp4"
};
const SAMPLE_CAST_NAME = "Captain Mara";
const TWO_MINUTES_MS = 2 * 60 * 1000;
const doNothing = () => {};

const SAMPLE_STORY: ShortStory = {
  title: "The Empty Ship",
  logline: "A captain wakes up alone on a huge cruise ship.",
  characters: ["Captain Mara, a tall woman in a white uniform"],
  places: ["Grand Atrium"],
  genre: "Mystery",
  length_s: 30,
  beats: [
    "Mara wakes up as a breakfast tray rolls into her bunk.",
    "A voice on the intercom breaks off in the middle of a word.",
    "She finds every deck empty and coffee still pouring.",
    "Someone waves from across the atrium. It is her own reflection."
  ]
};

const SAMPLE_STORY_ARC: ShortArc = {
  hook: "At 0–3s, Captain Mara wakes up as a breakfast tray rolls into her bunk.",
  inciting_incident:
    "At 3–8s, a voice on the intercom breaks off, and nobody answers her call.",
  rising_action:
    "At 8–24s, Mara finds every deck empty and coffee still pouring from a cup.",
  climax:
    "At 24–30s, someone waves from across the atrium. It is her own reflection."
};

const SAMPLE_SCRIPT = `The Empty Ship

Specs: 30 s, 3 shots

Logline: A captain wakes up alone on a huge cruise ship.

Environments:
- Grand Atrium: five decks of glass balconies around a marble floor.

Characters:
- Captain Mara: a tall woman in a white uniform with gold stripes.

Style:
Cold morning light with long shadows.
Slow, quiet camera moves.

INT. GRAND ATRIUM — MORNING

[Shot 1] (0-8s) Wide shot, camera on the upper deck, high angle. @Captain Mara walks into the empty atrium. Slow push-in.
[Shot 2] (8-20s) Medium shot, camera at the bar, eye level. @Captain Mara stops beside a cup of hot coffee. Static.
CAPTAIN MARA (quiet, unsure): "Is anybody here?"
[Shot 3] (20-30s) Close-up, camera behind the glass, eye level. @Captain Mara sees her reflection wave first. Static.
`;

const SAMPLE_AGENT_MESSAGE = `I can change that for you. Here is what I will do:

- **Captain Mara** gets a red scarf in every scene.
- The **Grand Atrium** stays as it is.

Only scenes 1 and 3 need a new video.`;

const SAMPLE_USER_IMAGES: ChatImage[] = [
  {
    imageId: "captain",
    imageUrl: SAMPLE_PICTURE_SRCS.captain,
    fileName: "captain.png"
  },
  {
    imageId: "atrium",
    imageUrl: SAMPLE_PICTURE_SRCS.atrium,
    fileName: "atrium.png"
  }
];

const VIDEO_STATUS_LINES = [
  "fineTuningPrompts",
  "checkingConsistency",
  "checkingLighting",
  "generatingVideo",
  "stillGeneratingVideo"
];

const SAMPLE_FINISHED_ACTIVITIES: ShownAgentActivity[] = [
  "writingStory",
  "writingScript",
  "castingScript",
  "creatingAssets",
  "generatingNewAssets",
  "lostServerConnection",
  "preparingScenes",
  "generatingVideo",
  "combiningScenes",
  "upscalingVideo"
];

const SAMPLE_SHORT_IMAGES: ShortImage[] = [
  {
    asset_id: "captain",
    caption: "A captain",
    job: "draw_from",
    subject: SAMPLE_CAST_NAME,
    by_user: false
  },
  {
    asset_id: "atrium",
    caption: "An atrium",
    job: "style",
    subject: "",
    by_user: false
  }
];
const SAMPLE_CHAT_IMAGE_BY_ASSET_ID = new Map(
  SAMPLE_USER_IMAGES.map((image) => [image.imageId, image])
);

const buildCastChange = (
  change: Partial<Extract<ShortChatCardView, { kind: "asset" }>>
): Extract<ShortChatCardView, { kind: "asset" }> => ({
  kind: "asset",
  name: SAMPLE_CAST_NAME,
  beforeImageUrl: SAMPLE_PICTURE_SRCS.cabin,
  afterImageUrl: null,
  beforeFullSizeImageUrl: null,
  afterFullSizeImageUrl: null,
  changeState: "drawing",
  isKeptAsUploaded: false,
  ...change
});

const buildSceneTile = (
  sceneNumber: number,
  sceneTile: Partial<ShortSceneTile>
): ShortSceneTile => ({
  sceneNumber,
  sceneRenderStatus: "waiting",
  sceneVideoUrl: null,
  posterUrl: null,
  renderProgressPercent: null,
  ...sceneTile
});

const SCENE_TILES_IN_PROGRESS = [
  buildSceneTile(1, {
    sceneRenderStatus: "ready",
    sceneVideoUrl: SAMPLE_CLIP_SRCS.first
  }),
  buildSceneTile(2, {
    sceneRenderStatus: "rendering",
    renderProgressPercent: 60
  }),
  buildSceneTile(3, { sceneRenderStatus: "failed" }),
  buildSceneTile(4, {})
];
const SCENE_TILES_READY = [
  buildSceneTile(1, {
    sceneRenderStatus: "ready",
    sceneVideoUrl: SAMPLE_CLIP_SRCS.first
  }),
  buildSceneTile(2, {
    sceneRenderStatus: "ready",
    sceneVideoUrl: SAMPLE_CLIP_SRCS.second
  }),
  buildSceneTile(3, {
    sceneRenderStatus: "ready",
    sceneVideoUrl: SAMPLE_CLIP_SRCS.third
  })
];

const ScriptFileExample: React.FC = () => {
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  return (
    <>
      <SocialMediaCreatorChatScriptCard
        title={SAMPLE_STORY.title}
        script={SAMPLE_SCRIPT}
        durationS={SAMPLE_STORY.length_s}
        onOpen={() => setIsReaderOpen(true)}
      />
      <SocialMediaCreatorScriptReaderDialog
        script={SAMPLE_SCRIPT}
        isOpen={isReaderOpen}
        onOpenChange={setIsReaderOpen}
      />
    </>
  );
};

const ImageJobsExample: React.FC<{ areImageJobsEditable: boolean }> = ({
  areImageJobsEditable
}) => {
  const [shortImages, setShortImages] = useState(SAMPLE_SHORT_IMAGES);
  const shortImageQuestions = useShortImageQuestions({
    shortId: "storybook-image-jobs-short",
    shortImages,
    areImageJobsEditable,
    changeImageJob: (changedImage, chosenJob) =>
      setShortImages((images) =>
        images.map((image) =>
          image.asset_id === changedImage.asset_id
            ? {
                ...image,
                ...buildShortImageJobChange({
                  image,
                  chosenJob,
                  rememberedSubject: SAMPLE_CAST_NAME
                })
              }
            : image
        )
      )
  });
  return (
    <SocialMediaCreatorChatImageJobs
      images={shortImages}
      chatImageByAssetId={SAMPLE_CHAT_IMAGE_BY_ASSET_ID}
      imageBeingAskedAbout={shortImageQuestions.imageBeingAskedAbout}
      imageQuestionNumber={shortImageQuestions.imageQuestionNumber}
      imageQuestionCount={shortImageQuestions.imageQuestionCount}
      isDisabled={false}
      onAnswer={shortImageQuestions.answerImageQuestion}
      onWriteInstructions={shortImageQuestions.skipImageQuestions}
      onAskAgain={shortImageQuestions.askAboutImageAgain}
    />
  );
};

const ChatInputExample: React.FC<{
  initialText?: string;
  initialImages?: ChatImage[];
  isBeforeFirstIdea?: boolean;
  isListening?: boolean;
  isSending?: boolean;
  isWaitingAtStop?: boolean;
}> = ({
  initialText = "",
  initialImages = [],
  isBeforeFirstIdea = false,
  isListening = false,
  isSending = false,
  isWaitingAtStop = false
}) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(initialText);
  const [attachedImages, setAttachedImages] = useState(initialImages);
  const [shortMode, setShortMode] = useState<ShortMode>("manual");
  const [shortLengthKey, setShortLengthKey] = useState<ShortLengthOptionKey>(
    DEFAULT_SHORT_LENGTH_OPTION_KEY
  );
  return (
    <div className="flex flex-col gap-2">
      <SocialMediaCreatorBatchChatInput
        value={draft}
        isSending={isSending}
        isInputWaitingForUser={isWaitingAtStop}
        placeholder={t(
          isWaitingAtStop
            ? "social_media_creator.manual.changePlaceholder"
            : "social_media_creator.batch.inputPlaceholder.label"
        )}
        attachedImages={attachedImages}
        controlsBesideAttachButton={
          isBeforeFirstIdea && (
            <SocialMediaCreatorShortLengthDropdown
              shortLengthOptions={SHORT_LENGTH_OPTION_KEYS.map((key) => ({
                key,
                label: t(`social_media_creator.lengthQuestion.options.${key}`)
              }))}
              chosenShortLengthKey={shortLengthKey}
              onChooseShortLength={setShortLengthKey}
            />
          )
        }
        microphone={{ isListening, onToggle: doNothing }}
        onChange={setDraft}
        onAttachImages={doNothing}
        onRemoveImage={(removedImageId) =>
          setAttachedImages((images) =>
            images.filter((image) => image.imageId !== removedImageId)
          )
        }
        onRemoveAllImages={() => setAttachedImages([])}
        onSubmit={doNothing}
      />
      {isBeforeFirstIdea && (
        <SocialMediaCreatorShortModeSwitcher
          shortMode={shortMode}
          onChooseShortMode={setShortMode}
        />
      )}
    </div>
  );
};

const ChatSection: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children
}) => (
  <section className="flex flex-col gap-8 border-t border-element-primary-on-pic/22 pt-6">
    <Text component="h2" variant="lg" weight="bold" color="glyph-primary">
      {title}
    </Text>
    {children}
  </section>
);

const ChatElement: React.FC<{ name: string; children: React.ReactNode }> = ({
  name,
  children
}) => (
  <div className="grid grid-cols-1 gap-3 md:grid-cols-[160px_minmax(0,600px)] md:gap-6">
    <Text component="span" variant="sm" color="glyph-secondary">
      {name}
    </Text>
    <div className="flex w-full max-w-84 min-w-0 flex-col gap-5 md:max-w-150">
      {children}
    </div>
  </div>
);

const UserReplies: React.FC = () => (
  <ChatSection title="User replies">
    <ChatElement name="Message">
      <SocialMediaCreatorChatUserBubble
        text="Give the captain a red scarf"
        images={[]}
      />
    </ChatElement>
    <ChatElement name="First idea, with its length">
      <SocialMediaCreatorChatUserBubble
        text={
          "After a night of sleep, a ship captain finds herself alone on a huge cruise ship. Everyone has disappeared.\n\nLength: 30 seconds"
        }
        images={[]}
      />
    </ChatElement>
    <ChatElement name="Message with images">
      <SocialMediaCreatorChatUserBubble
        text="Use these for the captain and the atrium"
        images={SAMPLE_USER_IMAGES}
      />
    </ChatElement>
    <ChatElement name="Image that can't be shown">
      <SocialMediaCreatorChatUserBubble
        text="Here is my photo"
        images={[{ imageId: "missing", imageUrl: "", fileName: "photo.png" }]}
      />
    </ChatElement>
    <ChatElement name="Go-ahead after each stop">
      <SocialMediaCreatorChatGateAnswers
        gate="story"
        gateAnswers={[
          { gate: "story", credits: 0, afterDisplayedMessageCount: 2 }
        ]}
      />
      <SocialMediaCreatorChatGateAnswers
        gate="script"
        gateAnswers={[
          { gate: "script", credits: 0, afterDisplayedMessageCount: 2 }
        ]}
      />
      <SocialMediaCreatorChatGateAnswers
        gate="assets"
        gateAnswers={[
          { gate: "assets", credits: 2100, afterDisplayedMessageCount: 2 }
        ]}
      />
    </ChatElement>
  </ChatSection>
);

const AgentReplies: React.FC = () => (
  <ChatSection title="Agent replies">
    <ChatElement name="Greeting">
      <SocialMediaCreatorChatGreeting />
    </ChatElement>
    <ChatElement name="Message">
      <div>
        <SocialMediaCreatorChatMarkdown markdown={SAMPLE_AGENT_MESSAGE} />
      </div>
    </ChatElement>
    <ChatElement name="Story (Manually)">
      <SocialMediaCreatorChatStoryCard
        storySummary={buildShortStorySummaryFromStory(SAMPLE_STORY)}
        isStoryWrittenLive={false}
      />
    </ChatElement>
    <ChatElement name="Story (Auto-approve)">
      <SocialMediaCreatorChatStoryCard
        storySummary={buildShortStorySummaryFromArc({
          arc: SAMPLE_STORY_ARC,
          scriptWrittenFromArc: SAMPLE_SCRIPT,
          lengthS: SAMPLE_STORY.length_s
        })}
        isStoryWrittenLive={false}
      />
    </ChatElement>
    <ChatElement name="Script file. Press it to open the reader.">
      <ScriptFileExample />
    </ChatElement>
    <ChatElement name="Question about each image, at the story stop. A press is the answer.">
      <ImageJobsExample areImageJobsEditable />
    </ChatElement>
    <ChatElement name="How I'll use your images, after the story stop">
      <ImageJobsExample areImageJobsEditable={false} />
    </ChatElement>
    <ChatElement name="Question from the Agent. A press is the answer.">
      <SocialMediaCreatorChatAgentQuestion
        agentQuestion={{
          messageBeforeQuestion: "",
          questionText: "Which scenes should have the scarf?",
          answerOptions: ["Only scene 1", "Every scene with the captain"]
        }}
        isAwaitingAnswer
        isDisabled={false}
        onAnswer={doNothing}
        onWriteOwnAnswer={doNothing}
      />
    </ChatElement>
    <ChatElement name="Answers from the Agent with no question. The whole message stays, with no heading.">
      <SocialMediaCreatorChatAgentQuestion
        agentQuestion={{
          messageBeforeQuestion:
            "Here are two directions:\n\n1. *Noir* chase\n2. Comedy heist",
          questionText: null,
          answerOptions: ["Noir chase", "Comedy heist"]
        }}
        isAwaitingAnswer
        isDisabled={false}
        onAnswer={doNothing}
        onWriteOwnAnswer={doNothing}
      />
    </ChatElement>
    <ChatElement name="Not used in the chat: question with answers to press. The last row is a text field.">
      <SocialMediaCreatorChatChoiceCard
        answerOptions={["Only scene 1", "Every scene with the captain"]}
        customAnswerLabel="Something else"
        isDisabled={false}
        onAnswer={doNothing}
      />
    </ChatElement>
  </ChatSection>
);

const AgentStatusLines: React.FC = () => {
  const { t } = useTranslation();
  const [storyMountedAt] = useState(() => Date.now());
  return (
    <ChatSection title="Agent status lines">
      <ChatElement name="Working now">
        <SocialMediaCreatorTimedAgentActivity
          activity="thinking"
          activityStartedAt={null}
          runStartedAt={null}
        />
      </ChatElement>
      <ChatElement name="Working now, with a timer">
        <SocialMediaCreatorTimedAgentActivity
          activity="generatingVideo"
          activityStartedAt={storyMountedAt - TWO_MINUTES_MS}
          runStartedAt={storyMountedAt - TWO_MINUTES_MS}
        />
      </ChatElement>
      <ChatElement name="Lines that take turns while the video is made, 10 seconds each">
        {VIDEO_STATUS_LINES.map((statusLine) => (
          <SocialMediaCreatorAgentActivity
            key={statusLine}
            label={t(
              `social_media_creator.timedStatusLines.generatingVideo.${statusLine}`
            )}
            runStartedAt={null}
          />
        ))}
      </ChatElement>
      <ChatElement name="Last known step, while the server is unreachable">
        <SocialMediaCreatorLastKnownAgentActivity
          activity="generatingVideo"
          activityStartedAt={storyMountedAt - TWO_MINUTES_MS}
          serverUnreachableSince={storyMountedAt}
        />
      </ChatElement>
      <ChatElement name="Finished steps, kept in the chat">
        <SocialMediaCreatorChatActivityHistory
          finishedActivities={SAMPLE_FINISHED_ACTIVITIES.map((activity) => ({
            activity,
            afterDisplayedMessageCount: 2,
            activityStartedAt: 0,
            activityFinishedAt: 0
          }))}
        />
      </ChatElement>
    </ChatSection>
  );
};

const Stops: React.FC = () => {
  const { t } = useTranslation();
  const listExamples = (gate: "story" | "script" | "assets") =>
    t(`social_media_creator.manual.examples.${gate}`, {
      returnObjects: true,
      character: SAMPLE_CAST_NAME
    }) as unknown as string[];
  return (
    <ChatSection title="Stops (Manually)">
      <ChatElement name="After the story">
        <SocialMediaCreatorGateQuestion
          gate="story"
          estimatedCredits={0}
          examples={listExamples("story")}
          isDisabled={false}
          isGoingAhead={false}
          onGoAhead={doNothing}
          onPickExample={doNothing}
        />
      </ChatElement>
      <ChatElement name="After the script">
        <SocialMediaCreatorGateQuestion
          gate="script"
          estimatedCredits={0}
          examples={listExamples("script")}
          isDisabled={false}
          isGoingAhead={false}
          onGoAhead={doNothing}
          onPickExample={doNothing}
        />
      </ChatElement>
      <ChatElement name="After the pictures, with a price">
        <SocialMediaCreatorGateQuestion
          gate="assets"
          estimatedCredits={2100}
          examples={listExamples("assets")}
          isDisabled={false}
          isGoingAhead={false}
          onGoAhead={doNothing}
          onPickExample={doNothing}
        />
      </ChatElement>
      <ChatElement name="Going ahead">
        <SocialMediaCreatorGateQuestion
          gate="assets"
          estimatedCredits={2100}
          examples={listExamples("assets")}
          isDisabled
          isGoingAhead
          onGoAhead={doNothing}
          onPickExample={doNothing}
        />
      </ChatElement>
    </ChatSection>
  );
};

const Pictures: React.FC = () => (
  <ChatSection title="Pictures">
    <ChatElement name="Characters, places and objects: ready, being drawn or in the queue, run stopped before it, failed">
      <div className="grid grid-cols-4 gap-2">
        <SocialMediaCreatorShortCastCard
          castMemberName={SAMPLE_CAST_NAME}
          castMemberImageUrl={SAMPLE_PICTURE_SRCS.captain}
          onOpenInFullWindow={doNothing}
        />
        <SocialMediaCreatorShortCastCardBeingDrawn castMemberName="Grand Atrium" />
        <SocialMediaCreatorShortCastCardWithoutPicture
          castMemberName="Coffee Cup"
          hasPictureFailed={false}
        />
        <SocialMediaCreatorShortCastCardWithoutPicture
          castMemberName="Breakfast Trolley"
          hasPictureFailed
        />
      </div>
    </ChatElement>
    <ChatElement name="Changed picture: being drawn">
      <SocialMediaCreatorChatChangeCard view={buildCastChange({})} />
    </ChatElement>
    <ChatElement name="Changed picture: updated">
      <SocialMediaCreatorChatChangeCard
        view={buildCastChange({
          afterImageUrl: SAMPLE_PICTURE_SRCS.captain,
          changeState: "updated"
        })}
      />
    </ChatElement>
    <ChatElement name="Changed picture: waits for the current version">
      <SocialMediaCreatorChatChangeCard
        view={buildCastChange({ changeState: "queued" })}
      />
    </ChatElement>
    <ChatElement name="Changed picture: no run is going yet">
      <SocialMediaCreatorChatChangeCard
        view={buildCastChange({ changeState: "waitingForRun" })}
      />
    </ChatElement>
    <ChatElement name="Changed picture: failed">
      <SocialMediaCreatorChatChangeCard
        view={buildCastChange({ changeState: "failed" })}
      />
    </ChatElement>
    <ChatElement name="The user's own picture, kept as it is">
      <SocialMediaCreatorChatChangeCard
        view={buildCastChange({
          beforeImageUrl: null,
          afterImageUrl: SAMPLE_PICTURE_SRCS.atrium,
          changeState: "updated",
          isKeptAsUploaded: true
        })}
      />
    </ChatElement>
  </ChatSection>
);

const Video: React.FC = () => {
  const { t } = useTranslation();
  return (
    <ChatSection title="Video">
      <ChatElement name="Scenes being made: ready, rendering, failed, waiting">
        <SocialMediaCreatorChatVideoProgress
          sceneTiles={SCENE_TILES_IN_PROGRESS}
          areScenesBeingPutTogether={false}
          shortVideoTimeLeft={{ timeLeftKind: "minutesLeft", minutesLeft: 6 }}
        />
      </ChatElement>
      <ChatElement name="Scenes being put together">
        <SocialMediaCreatorChatVideoProgress
          sceneTiles={SCENE_TILES_READY}
          areScenesBeingPutTogether
          shortVideoTimeLeft={{ timeLeftKind: "underAMinute" }}
        />
      </ChatElement>
      <ChatElement name="Finished video, with its scenes">
        <SocialMediaCreatorChatSceneTileGrid
          sceneTiles={SCENE_TILES_READY}
          isVideoRunInProgress={false}
        />
        <SocialMediaCreatorChatVideoPlayer
          isShortLocal={false}
          shortId="storybook-short"
          assetId="storybook-video"
          videoUrl={SAMPLE_CLIP_SRCS.third}
          thumbnailUrl={null}
          videoModelName="HappyWan"
          makingTimeLabel={null}
          downloadFileName="the-empty-ship.mp4"
          onVideoLinkExpired={doNothing}
        />
        <SocialMediaCreatorAgentStepPrompt
          isDisabled={false}
          prompt={{
            promptId: "videoReady",
            text: t("social_media_creator.agentSteps.download.label"),
            actions: [
              {
                label: t("social_media_creator.agentSteps.actions.download"),
                testId: "storybook-download",
                onPress: doNothing
              },
              {
                label: t("social_media_creator.agentSteps.download.editLabel"),
                testId: "storybook-change-something",
                onPress: doNothing
              },
              {
                label: t("social_media_creator.agentSteps.actions.upscale", {
                  resolution: "720p"
                }),
                testId: "storybook-upscale",
                credits: 694,
                onPress: doNothing
              }
            ]
          }}
        />
      </ChatElement>
    </ChatSection>
  );
};

const PriceAndProblems: React.FC = () => {
  const { t } = useTranslation();
  const generateAction = {
    label: t("social_media_creator.agentSteps.actions.generate"),
    testId: "storybook-generate",
    credits: 2100,
    onPress: doNothing
  };
  const addCreditsAction = {
    label: t("social_media_creator.shorts.addCredits"),
    testId: "storybook-add-credits",
    onPress: doNothing
  };
  const tryAgainAction = {
    label: t("social_media_creator.agentSteps.actions.tryAgain"),
    testId: "storybook-try-again",
    onPress: doNothing
  };
  const examples = [
    {
      name: "Price before the video (Auto-approve)",
      text: t("social_media_creator.shorts.approveSceneRender.label", {
        count: 2
      }),
      actions: [generateAction]
    },
    {
      name: "Generate pressed",
      text: t("social_media_creator.shorts.approveSceneRender.label", {
        count: 2
      }),
      actions: [{ ...generateAction, isActionPending: true }]
    },
    {
      name: "Not enough credits",
      text: t("social_media_creator.shorts.notEnoughCreditsToGenerate.label", {
        count: 2
      }),
      actions: [{ ...generateAction, isActionDisabled: true }, addCreditsAction]
    },
    {
      name: "Video paused, out of credits",
      text: t("social_media_creator.shorts.runPaused.label", {
        reason: t("social_media_creator.shorts.zeroCredits")
      }),
      actions: [addCreditsAction, tryAgainAction]
    },
    {
      name: "Video failed",
      text: t("social_media_creator.shorts.runFailed.label", {
        reason: "Scene 2 could not be rendered."
      }),
      actions: [tryAgainAction]
    },
    {
      name: "First idea could not start",
      text: t("social_media_creator.shorts.startFailed.label"),
      actions: [tryAgainAction]
    },
    {
      name: "Change too big for this project",
      text: t("social_media_creator.shorts.changeTooBig.label"),
      actions: [
        {
          label: t("social_media_creator.shorts.changeTooBig.newProject"),
          testId: "storybook-new-project",
          onPress: doNothing
        }
      ]
    },
    {
      name: "Server unreachable",
      text: t("social_media_creator.shorts.serverUnreachable.label"),
      actions: [
        {
          label: t("social_media_creator.shorts.serverUnreachable.reconnect"),
          testId: "storybook-reconnect",
          onPress: doNothing
        }
      ]
    }
  ];
  return (
    <ChatSection title="Price and problems">
      {examples.map(({ name, text, actions }) => (
        <ChatElement key={name} name={name}>
          <SocialMediaCreatorAgentStepPrompt
            prompt={{ promptId: name, text, actions }}
            isDisabled={false}
          />
        </ChatElement>
      ))}
    </ChatSection>
  );
};

const StartScreenAndInput: React.FC = () => (
  <ChatSection title="Start screen and chat input">
    <ChatElement name="Trend cards">
      <SocialMediaCreatorTrendCards onChooseTrend={doNothing} />
    </ChatElement>
    <ChatElement name="Trend about two friends: asks for both pictures and names">
      <SocialMediaCreatorTrendFriendsQuestion
        trendTitle={i18n.t(
          "social_media_creator.trends.titles.friendsInAChristmasMovie"
        )}
        friendsWithPicture={["me"]}
        onAddPictureOfFriend={doNothing}
        onWriteNames={doNothing}
        onChooseAnotherTrend={doNothing}
      />
    </ChatElement>
    <ChatElement name="Input before the first idea, with the mode switcher">
      <ChatInputExample isBeforeFirstIdea />
    </ChatElement>
    <ChatElement name="Input at a stop. It glows three times when the Agent starts to wait.">
      <ChatInputExample isWaitingAtStop />
    </ChatElement>
    <ChatElement name="Input with text and images">
      <ChatInputExample
        initialText="Use these for the captain and the atrium"
        initialImages={SAMPLE_USER_IMAGES}
      />
    </ChatElement>
    <ChatElement name="Input while the microphone listens">
      <ChatInputExample isListening />
    </ChatElement>
    <ChatElement name="Input while a message is being sent">
      <ChatInputExample isSending />
    </ChatElement>
  </ChatSection>
);

const meta: Meta = {
  title: "Mago Stories/Chat elements",
  parameters: { layout: "fullscreen" }
};

export default meta;

type Story = StoryObj;

const AllChatElements: React.FC = () => {
  const chatAreaRef = useRef<HTMLDivElement>(null);
  return (
    <div className="relative isolate h-dvh overflow-hidden">
      <SocialMediaCreatorOnboardingBackground
        isShown
        chatAreaRef={chatAreaRef}
      />
      <div className="h-full overflow-y-auto scrollbar-custom">
        <div
          ref={chatAreaRef}
          className="mx-auto flex w-full max-w-208 flex-col gap-12 p-6"
        >
          <UserReplies />
          <AgentReplies />
          <AgentStatusLines />
          <Stops />
          <Pictures />
          <Video />
          <PriceAndProblems />
          <StartScreenAndInput />
        </div>
      </div>
    </div>
  );
};

export const AllElements: Story = {
  render: () => <AllChatElements />
};
