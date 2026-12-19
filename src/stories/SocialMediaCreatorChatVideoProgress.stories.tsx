import { Text } from "@components/Text";
import { buildShortSceneTiles } from "@domains/socialMediaCreator/utils/buildShortSceneTiles";
import { SceneRenderQueueItem } from "@domains/socialMediaCreator/utils/pickSceneRenderProgressPercent";
import { pickShortVideoTimeLeft } from "@domains/socialMediaCreator/utils/pickShortVideoTimeLeft";
import { SocialMediaCreatorAgentActivity } from "@home/social-media-creator/components/SocialMediaCreatorAgentActivity";
import { SocialMediaCreatorChatVideoProgress } from "@home/social-media-creator/components/SocialMediaCreatorChatVideoProgress";
import { AssetStatus } from "@schemas/asset";
import { ShortRenderStatus, ShortScene } from "@schemas/short";
import { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";

const PREDICTED_VIDEO_MAKING_TIME_MINUTES = 10;
const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const SAMPLE_SCENE_CLIP_SRCS = [
  "/social-media-creator/trends/trend-historical-influencers.mp4",
  "/social-media-creator/trends/trend-hp-ep2.mp4",
  "/social-media-creator/trends/trend-corn-and-tomato.mp4"
];

type SceneSample = {
  sceneRenderStatus: ShortRenderStatus;
  hasClip?: boolean;
};

type VideoWaitExample = {
  heading: string;
  sceneSamples: SceneSample[];
  videoMakingElapsedMs: number;
  areScenesBeingPutTogether?: boolean;
};

const buildShortScenes = (sceneSamples: SceneSample[]): ShortScene[] =>
  sceneSamples.map(({ sceneRenderStatus, hasClip = true }, index) => {
    const sceneNumber = index + 1;
    const isSceneReadyWithClip = sceneRenderStatus === "ready" && hasClip;
    return {
      number: sceneNumber,
      timeline_id: `storybook-scene-${sceneNumber}`,
      sequence_id: sceneNumber,
      heading: null,
      url: isSceneReadyWithClip
        ? SAMPLE_SCENE_CLIP_SRCS[index % SAMPLE_SCENE_CLIP_SRCS.length]
        : null,
      poster_url: null,
      status: sceneRenderStatus,
      error: null,
      duration_s: null
    };
  });

const SAMPLE_RENDER_PROGRESS_PERCENTS = [35, 68, 12, 84];
const SAMPLE_RENDER_STARTED_AT = "2026-12-10T12:00:00Z";

const buildSceneRenderQueueItems = (
  sceneSamples: SceneSample[]
): SceneRenderQueueItem[] =>
  sceneSamples.flatMap(({ sceneRenderStatus }, index) =>
    sceneRenderStatus === "rendering"
      ? [
          {
            timeline_id: `storybook-scene-${index + 1}`,
            status: AssetStatus.INPROGRESS,
            progress:
              SAMPLE_RENDER_PROGRESS_PERCENTS[
                index % SAMPLE_RENDER_PROGRESS_PERCENTS.length
              ],
            created_at: SAMPLE_RENDER_STARTED_AT
          }
        ]
      : []
  );

const READY: SceneSample = { sceneRenderStatus: "ready" };
const READY_WITHOUT_CLIP: SceneSample = {
  sceneRenderStatus: "ready",
  hasClip: false
};
const RENDERING: SceneSample = { sceneRenderStatus: "rendering" };
const WAITING: SceneSample = { sceneRenderStatus: "waiting" };
const FAILED: SceneSample = { sceneRenderStatus: "failed" };

const VIDEO_WAIT_EXAMPLES: VideoWaitExample[] = [
  {
    heading: "Just started: every scene waiting",
    videoMakingElapsedMs: 0,
    sceneSamples: [WAITING, WAITING, WAITING, WAITING, WAITING]
  },
  {
    heading: "Under way: 2 ready, 1 rendering, 2 waiting",
    videoMakingElapsedMs: 4 * MINUTE_MS + 12 * SECOND_MS,
    sceneSamples: [READY, READY, RENDERING, WAITING, WAITING]
  },
  {
    heading: "Several scenes rendering at once",
    videoMakingElapsedMs: 6 * MINUTE_MS,
    sceneSamples: [READY, RENDERING, RENDERING, RENDERING, WAITING]
  },
  {
    heading: "A scene failed",
    videoMakingElapsedMs: 11 * MINUTE_MS + 30 * SECOND_MS,
    sceneSamples: [READY, READY, FAILED, READY, RENDERING]
  },
  {
    heading: "A ready scene without a clip",
    videoMakingElapsedMs: 9 * MINUTE_MS + 30 * SECOND_MS,
    sceneSamples: [READY, READY_WITHOUT_CLIP, RENDERING, WAITING]
  },
  {
    heading: "Every scene ready: putting them together",
    videoMakingElapsedMs: 9 * MINUTE_MS,
    sceneSamples: [READY, READY, READY, READY, READY],
    areScenesBeingPutTogether: true
  },
  {
    heading: "A one-scene short",
    videoMakingElapsedMs: MINUTE_MS + 20 * SECOND_MS,
    sceneSamples: [RENDERING]
  },
  {
    heading: "A one-scene short, putting it together",
    videoMakingElapsedMs: 2 * MINUTE_MS,
    sceneSamples: [READY],
    areScenesBeingPutTogether: true
  },
  {
    heading: "A 60-second short: 9 scenes",
    videoMakingElapsedMs: 3 * MINUTE_MS,
    sceneSamples: [
      READY,
      READY,
      READY,
      RENDERING,
      RENDERING,
      WAITING,
      WAITING,
      WAITING,
      WAITING
    ]
  }
];

const VideoWaitExampleCard: React.FC<{ example: VideoWaitExample }> = ({
  example
}) => {
  const { t } = useTranslation();
  const [storyMountedAt] = useState(() => Date.now());
  return (
    <div className="flex w-90 flex-col gap-3 rounded-lg bg-surface-background p-3">
      <Text variant="sm" color="glyph-secondary">
        {example.heading}
      </Text>
      <SocialMediaCreatorChatVideoProgress
        sceneTiles={buildShortSceneTiles({
          shortScenes: buildShortScenes(example.sceneSamples),
          cutShots: [],
          sceneRenderQueueItems: buildSceneRenderQueueItems(
            example.sceneSamples
          )
        })}
        areScenesBeingPutTogether={example.areScenesBeingPutTogether ?? false}
        shortVideoTimeLeft={pickShortVideoTimeLeft({
          predictedVideoMakingTimeMinutes: PREDICTED_VIDEO_MAKING_TIME_MINUTES,
          videoMakingElapsedMs: example.videoMakingElapsedMs
        })}
      />
      <SocialMediaCreatorAgentActivity
        label={t(
          example.areScenesBeingPutTogether
            ? "social_media_creator.agentActivity.combiningScenes"
            : "social_media_creator.agentActivity.generatingVideo"
        )}
        runStartedAt={storyMountedAt - example.videoMakingElapsedMs}
      />
    </div>
  );
};

const meta: Meta = {
  title: "Mago Stories/Video wait",
  parameters: { layout: "fullscreen" }
};

export default meta;

type Story = StoryObj;

export const EveryState: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-6 p-6">
      {VIDEO_WAIT_EXAMPLES.map((example) => (
        <VideoWaitExampleCard key={example.heading} example={example} />
      ))}
    </div>
  )
};
