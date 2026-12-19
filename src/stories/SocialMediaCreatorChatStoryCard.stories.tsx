import { GhostButton } from "@components/GhostButton";
import { Text } from "@components/Text";
import { ShortStorySummary } from "@domains/socialMediaCreator/utils/shortStorySummary";
import { SocialMediaCreatorChatStoryCard } from "@home/social-media-creator/components/SocialMediaCreatorChatStoryCard";
import { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";

const SAMPLE_STORY_SUMMARY: ShortStorySummary = {
  logline: "A night taxi takes Mika back to the life she left.",
  characters: ["Mika", "The driver"],
  places: ["Empty Tokyo street"],
  genre: "Mystery",
  lengthS: 30,
  beats: [
    "A night taxi stops for Mika, though she never called one.",
    "The driver knows her name and her old address.",
    "Every turn takes them closer, and the radio plays her mother's voice.",
    "At the door, the driver's reflection is Mika herself, older."
  ]
};

const StoryExample: React.FC<{
  heading: string;
  storySummary: ShortStorySummary;
  isStoryWrittenLive?: boolean;
}> = ({ heading, storySummary, isStoryWrittenLive = false }) => {
  const [writingRound, setWritingRound] = useState(0);
  return (
    <div className="flex w-90 flex-col gap-3 rounded-lg bg-surface-background p-3">
      <div className="flex items-center justify-between gap-2">
        <Text variant="sm" color="glyph-secondary">
          {heading}
        </Text>
        {isStoryWrittenLive && (
          <GhostButton onPress={() => setWritingRound((round) => round + 1)}>
            Write again
          </GhostButton>
        )}
      </div>
      <SocialMediaCreatorChatStoryCard
        key={writingRound}
        storySummary={storySummary}
        isStoryWrittenLive={isStoryWrittenLive}
      />
    </div>
  );
};

const meta: Meta = {
  title: "Mago Stories/Story",
  parameters: { layout: "fullscreen" }
};

export default meta;

type Story = StoryObj;

export const WrittenLiveAndAlreadyWritten: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-6 p-6">
      <StoryExample
        heading="Arrives while the user waits: typed line by line"
        storySummary={SAMPLE_STORY_SUMMARY}
        isStoryWrittenLive
      />
      <StoryExample
        heading="Already written"
        storySummary={SAMPLE_STORY_SUMMARY}
      />
      <StoryExample
        heading="Auto-approve: no genre"
        storySummary={{ ...SAMPLE_STORY_SUMMARY, genre: "" }}
      />
      <StoryExample
        heading="Auto-approve: an earlier story whose script was replaced"
        storySummary={{
          ...SAMPLE_STORY_SUMMARY,
          logline: "",
          characters: [],
          places: [],
          genre: "",
          lengthS: null
        }}
      />
    </div>
  )
};
