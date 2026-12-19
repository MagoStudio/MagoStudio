import { overlayDialogPanelClassName } from "@components/OverlayDialog/overlayDialogPanelClassName";
import { Text } from "@components/Text";
import { useVoiceLibrary } from "@domains/voiceLibrary/useVoiceLibrary";
import {
  ALL_VOICE_AGES_FILTER_KEY,
  ALL_VOICE_GENDERS_FILTER_KEY,
  toVoiceLibraryFilterParams
} from "@domains/voiceLibrary/utils/toVoiceLibraryFilterParams";
import {
  CharacterVoiceDialogContent,
  VoiceSourceMode
} from "@home/script-project/components/CharacterVoiceDialogContent";
import { ElevenLabsVoiceLibrary } from "@home/script-project/components/ElevenLabsVoiceLibrary";
import { MyVoicesPanelView } from "@home/script-project/components/MyVoicesPanelView";
import { MY_VOICES_PANEL_PROTOTYPE_VIEW_STATES } from "@home/script-project/components/utils/myVoicesPanelPrototypeStates";
import { VOICE_DESIGN_PANEL_PROTOTYPE_VIEW_STATES } from "@home/script-project/components/utils/voiceDesignPanelPrototypeStates";
import { VOICE_SAMPLE_PANEL_PROTOTYPE_VIEW_STATES } from "@home/script-project/components/utils/voiceSamplePanelPrototypeStates";
import { VoiceDesignPanelView } from "@home/script-project/components/VoiceDesignPanelView";
import { VoiceSamplePanelView } from "@home/script-project/components/VoiceSamplePanelView";
import { StockVoice } from "@schemas/voiceLibrary";
import { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cn } from "@utils";
import React from "react";

import { queryKeys } from "@/queryKeys";

type VoiceLibrary = NonNullable<ReturnType<typeof useVoiceLibrary>["data"]>;

const CHARACTER_NAME = "Aomori";
const SHEET_GROUP_TOKEN = "storybook-character";
const LIBRARY_LANGUAGE_CODE = "en";

const doNothing = () => undefined;

const STOCK_VOICES: StockVoice[] = [
  {
    voice_id: "storybook-voice-1",
    name: "Hazel",
    tags: ["female", "young", "british", "calm"],
    description: null,
    language: "en",
    preview_url: null
  },
  {
    voice_id: "storybook-voice-2",
    name: "Bram",
    tags: ["male", "middle_aged", "american", "deep"],
    description: null,
    language: "en",
    preview_url: null
  },
  {
    voice_id: "storybook-voice-3",
    name: "Odile",
    tags: ["female", "old", "french", "warm"],
    description: null,
    language: "en",
    preview_url: null
  },
  {
    voice_id: "storybook-voice-4",
    name: "Kit",
    tags: ["non_binary", "young", "australian", "upbeat"],
    description: null,
    language: "en",
    preview_url: null
  },
  {
    voice_id: "storybook-voice-5",
    name: "Pip",
    tags: ["male", "child", "irish", "playful"],
    description: null,
    language: "en",
    preview_url: null
  }
];

const LIBRARY_WITH_VOICES: VoiceLibrary = {
  mine: [],
  library: STOCK_VOICES,
  library_error: null
};

const LIBRARY_WITHOUT_VOICES: VoiceLibrary = {
  mine: [],
  library: [],
  library_error: null
};

const LIBRARY_UNAVAILABLE: VoiceLibrary = {
  mine: [],
  library: [],
  library_error: "The voice library is not available"
};

const buildLibraryQueryClient = (voiceLibrary: VoiceLibrary | null) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { enabled: false, retry: false } }
  });
  if (voiceLibrary)
    queryClient.setQueryData(
      queryKeys.voiceLibrary.byFilters(
        LIBRARY_LANGUAGE_CODE,
        toVoiceLibraryFilterParams({
          genderFilterKey: ALL_VOICE_GENDERS_FILTER_KEY,
          ageFilterKey: ALL_VOICE_AGES_FILTER_KEY
        })
      ),
      voiceLibrary
    );
  return queryClient;
};

type DialogExample = {
  title: string;
  note?: string;
  voiceSourceMode: VoiceSourceMode;
  isSaveVoiceButtonDisabled: boolean;
  voiceSourcePanel: React.ReactNode;
};

const ExampleLabel = ({ example }: { example: DialogExample }) => (
  <div className="flex max-w-[720px] flex-col gap-1">
    <Text variant="sm" weight="semibold">
      {example.title}
    </Text>
    {example.note && (
      <Text variant="xs" color="glyph-tertiary">
        {example.note}
      </Text>
    )}
  </div>
);

const DialogFrame = ({ example }: { example: DialogExample }) => (
  <div className={cn(overlayDialogPanelClassName, "w-fit")}>
    <CharacterVoiceDialogContent
      characterName={CHARACTER_NAME}
      sheetGroupToken={SHEET_GROUP_TOKEN}
      voiceSourceMode={example.voiceSourceMode}
      isSaveVoiceButtonDisabled={example.isSaveVoiceButtonDisabled}
      onVoiceSourceModeChange={doNothing}
      onSaveVoice={doNothing}
      onClose={doNothing}
    >
      {example.voiceSourcePanel}
    </CharacterVoiceDialogContent>
  </div>
);

const StatesGallery = ({
  heading,
  examples
}: {
  heading: string;
  examples: DialogExample[];
}) => (
  <div className="flex flex-col gap-6 p-8">
    <Text variant="xl" weight="semibold">
      {heading}
    </Text>
    <div className="flex flex-wrap items-start gap-x-8 gap-y-12">
      {examples.map((example) => (
        <div key={example.title} className="flex flex-col gap-3">
          <ExampleLabel example={example} />
          <DialogFrame example={example} />
        </div>
      ))}
    </div>
  </div>
);

const ScrollablePage = ({ children }: { children: React.ReactNode }) => (
  <div className="h-screen overflow-y-auto bg-surface-primary">{children}</div>
);

const CREATE_TAB_TITLES: Record<
  keyof typeof VOICE_DESIGN_PANEL_PROTOTYPE_VIEW_STATES,
  { title: string; note: string }
> = {
  loading: {
    title: "Loading",
    note: "Looking up the character's saved voice. Generate is disabled."
  },
  empty: {
    title: "Empty",
    note: "No versions yet. The prompt holds the character sheet's voice text."
  },
  promptTooShort: {
    title: "Prompt too short",
    note: "Under 20 characters: red border, the reason under the prompt, Generate disabled."
  },
  starting: {
    title: "Starting",
    note: "Generate voice was just pressed."
  },
  generating: {
    title: "Generating",
    note: "Version 1 is being made, about 20 seconds."
  },
  ready: {
    title: "Ready",
    note: "Three voices to listen to. Pressing a card chooses it."
  },
  choosing: {
    title: "Choosing a voice",
    note: "Voice 2 is being saved as the character's voice."
  },
  voiceChosen: {
    title: "Voice chosen",
    note: "Voice 2 is the character's voice. Save is enabled."
  },
  versionFailed: {
    title: "Version failed",
    note: "The provider returned no voices for this version."
  },
  requestFailed: {
    title: "Request failed",
    note: "The design could not be started."
  },
  severalVersions: {
    title: "Several versions",
    note: "Version 3 generating, version 2 failed, version 1 has the chosen voice."
  }
};

const CREATE_TAB_EXAMPLES: DialogExample[] = Object.entries(
  VOICE_DESIGN_PANEL_PROTOTYPE_VIEW_STATES
).map(([stateKey, viewState]) => {
  const { title, note } =
    CREATE_TAB_TITLES[
      stateKey as keyof typeof VOICE_DESIGN_PANEL_PROTOTYPE_VIEW_STATES
    ];
  return {
    title,
    note,
    voiceSourceMode: "design",
    isSaveVoiceButtonDisabled: !viewState.isPinnedPreviewSelectedForCharacter,
    voiceSourcePanel: (
      <VoiceDesignPanelView
        {...viewState}
        onDescriptionChange={doNothing}
        onEnhanceSelectedChange={doNothing}
        onGenerateVoices={doNothing}
        onPlayPreview={doNothing}
        onStopPreview={doNothing}
        onChooseVoice={doNothing}
      />
    )
  };
});

const UPLOAD_TAB_TITLES: Record<
  keyof typeof VOICE_SAMPLE_PANEL_PROTOTYPE_VIEW_STATES,
  { title: string; note: string }
> = {
  loading: {
    title: "Loading",
    note: "Looking up the character's cloned voice and its samples."
  },
  empty: {
    title: "Empty",
    note: "No samples yet. Create voice is disabled."
  },
  uploading: {
    title: "Uploading",
    note: "The second file is on its way to storage."
  },
  listening: {
    title: "Listening",
    note: "The backend is transcribing the second file to measure its speech."
  },
  notEnoughSpeech: {
    title: "Not enough speech",
    note: "18 s of the 30 s needed. Create voice is disabled."
  },
  severalSpeakers: {
    title: "Two people in a file",
    note: "That file cannot be used, so Create voice stays disabled."
  },
  unreadableFile: {
    title: "Unreadable file",
    note: "The backend could not read the second file."
  },
  readyWithoutConsent: {
    title: "Ready, no consent",
    note: "Enough speech, but the consent box is not ticked."
  },
  ready: {
    title: "Ready",
    note: "Enough speech and consent. Create voice is enabled."
  },
  cloning: {
    title: "Creating",
    note: "Create voice was just pressed."
  },
  cloned: {
    title: "Voice created",
    note: "The cloned voice is the character's voice. Save is enabled."
  },
  cloneRefused: {
    title: "Clone refused",
    note: "The backend measured less speech than the panel did, and says why."
  },
  requestFailed: {
    title: "Request failed",
    note: "The clone request failed. The samples stay."
  },
  libraryUnavailable: {
    title: "Voice library unavailable",
    note: "Every voice route answered 503. Nothing can be uploaded or cloned."
  }
};

const UPLOAD_TAB_EXAMPLES: DialogExample[] = Object.entries(
  VOICE_SAMPLE_PANEL_PROTOTYPE_VIEW_STATES
).map(([stateKey, viewState]) => {
  const { title, note } =
    UPLOAD_TAB_TITLES[
      stateKey as keyof typeof VOICE_SAMPLE_PANEL_PROTOTYPE_VIEW_STATES
    ];
  return {
    title,
    note,
    voiceSourceMode: "sample",
    isSaveVoiceButtonDisabled: !viewState.isClonedVoiceChosenForCharacter,
    voiceSourcePanel: (
      <VoiceSamplePanelView
        characterName={CHARACTER_NAME}
        {...viewState}
        onSampleFilesChosen={doNothing}
        onPlaySample={doNothing}
        onStopPlayback={doNothing}
        onRemoveSample={doNothing}
        onConsentChange={doNothing}
        onCloneVoice={doNothing}
        onChooseClonedVoice={doNothing}
        onPlayClonedVoice={doNothing}
      />
    )
  };
});

const buildLibraryExample = ({
  title,
  note,
  voiceLibrary,
  selectedVoiceId = null
}: {
  title: string;
  note: string;
  voiceLibrary: VoiceLibrary | null;
  selectedVoiceId?: string | null;
}): DialogExample => ({
  title,
  note,
  voiceSourceMode: "library",
  isSaveVoiceButtonDisabled: !selectedVoiceId,
  voiceSourcePanel: (
    <QueryClientProvider client={buildLibraryQueryClient(voiceLibrary)}>
      <ElevenLabsVoiceLibrary
        isDisabled={false}
        selectedStockVoice={
          STOCK_VOICES.find(
            (stockVoice) => stockVoice.voice_id === selectedVoiceId
          ) ?? null
        }
        onSelectStockVoice={doNothing}
      />
    </QueryClientProvider>
  )
});

const LIBRARY_TAB_EXAMPLES: DialogExample[] = [
  buildLibraryExample({
    title: "Loading",
    note: "The library's voices are on their way.",
    voiceLibrary: null
  }),
  buildLibraryExample({
    title: "Voices listed",
    note: "Nothing picked yet. Save is disabled.",
    voiceLibrary: LIBRARY_WITH_VOICES
  }),
  buildLibraryExample({
    title: "Voice selected",
    note: "Bram is picked. Save is enabled.",
    voiceLibrary: LIBRARY_WITH_VOICES,
    selectedVoiceId: "storybook-voice-2"
  }),
  buildLibraryExample({
    title: "No voices match",
    note: "The filters leave nothing to show.",
    voiceLibrary: LIBRARY_WITHOUT_VOICES
  }),
  buildLibraryExample({
    title: "Library unavailable",
    note: "The backend could not reach the voice provider.",
    voiceLibrary: LIBRARY_UNAVAILABLE
  })
];

const MY_VOICES_TAB_TITLES: Record<
  keyof typeof MY_VOICES_PANEL_PROTOTYPE_VIEW_STATES,
  { title: string; note: string }
> = {
  loading: {
    title: "Loading",
    note: "Your voices from every project are on their way."
  },
  voicesListed: {
    title: "Voices listed",
    note: "Voices made in other projects. Nothing picked yet. Save is disabled."
  },
  voiceSelected: {
    title: "Voice selected",
    note: "Captain Reyes is picked for this character and playing, so its speaker shows stop. Save is enabled."
  },
  noVoices: {
    title: "No voices yet",
    note: "You have not created or cloned a voice in any project."
  },
  voicesUnavailable: {
    title: "Voices unavailable",
    note: "The request for your voices failed."
  }
};

const MY_VOICES_TAB_EXAMPLES: DialogExample[] = Object.entries(
  MY_VOICES_PANEL_PROTOTYPE_VIEW_STATES
).map(([stateKey, viewState]) => {
  const { title, note } =
    MY_VOICES_TAB_TITLES[
      stateKey as keyof typeof MY_VOICES_PANEL_PROTOTYPE_VIEW_STATES
    ];
  return {
    title,
    note,
    voiceSourceMode: "mine",
    isSaveVoiceButtonDisabled: !viewState.selectedLibraryVoiceAssetId,
    voiceSourcePanel: (
      <MyVoicesPanelView
        {...viewState}
        isDisabled={false}
        onSelectLibraryVoice={doNothing}
        onPlayLibraryVoicePreview={doNothing}
        onStopLibraryVoicePreview={doNothing}
      />
    )
  };
});

const meta: Meta = {
  title: "Script project/Character voice dialog states",
  parameters: { layout: "fullscreen" }
};

export default meta;

type Story = StoryObj;

export const CreateTab: Story = {
  render: () => (
    <ScrollablePage>
      <StatesGallery
        heading="Character voice dialog: Create tab"
        examples={CREATE_TAB_EXAMPLES}
      />
    </ScrollablePage>
  )
};

export const UploadTab: Story = {
  render: () => (
    <ScrollablePage>
      <StatesGallery
        heading="Character voice dialog: Upload a sample tab"
        examples={UPLOAD_TAB_EXAMPLES}
      />
    </ScrollablePage>
  )
};

export const LibraryTab: Story = {
  render: () => (
    <ScrollablePage>
      <StatesGallery
        heading="Character voice dialog: Choose from the library tab"
        examples={LIBRARY_TAB_EXAMPLES}
      />
    </ScrollablePage>
  )
};

export const MyVoicesTab: Story = {
  render: () => (
    <ScrollablePage>
      <StatesGallery
        heading="Character voice dialog: My voices tab"
        examples={MY_VOICES_TAB_EXAMPLES}
      />
    </ScrollablePage>
  )
};
