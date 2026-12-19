import { LibraryVoice } from "@schemas/voiceLibrary";

import { MyVoicesPanelViewProps } from "../MyVoicesPanelView";

const MY_VOICES_PANEL_PROTOTYPE_STATES = [
  "loading",
  "voicesListed",
  "voiceSelected",
  "noVoices",
  "voicesUnavailable"
] as const;

type MyVoicesPanelPrototypeFakeState =
  (typeof MY_VOICES_PANEL_PROTOTYPE_STATES)[number];

type MyVoicesPanelPrototypeViewState = Omit<
  MyVoicesPanelViewProps,
  | "isDisabled"
  | "onSelectLibraryVoice"
  | "onPlayLibraryVoicePreview"
  | "onStopLibraryVoicePreview"
>;

const buildPrototypeLibraryVoice = ({
  voiceNumber,
  name,
  source,
  characterName = null,
  projectName = null
}: {
  voiceNumber: number;
  name: string;
  source: "designed" | "cloned";
  characterName?: string | null;
  projectName?: string | null;
}): LibraryVoice => ({
  asset_id: `prototype-library-voice-${voiceNumber}`,
  name,
  character_name: characterName,
  project_name: projectName,
  voice_id: `prototype-provider-voice-${voiceNumber}`,
  source,
  status: "ready",
  preview_url: null
});

const MY_VOICES_PANEL_PROTOTYPE_LIBRARY_VOICES: LibraryVoice[] = [
  buildPrototypeLibraryVoice({
    voiceNumber: 1,
    name: "Aomori",
    source: "designed",
    characterName: "Aomori",
    projectName: "Episode 1"
  }),
  buildPrototypeLibraryVoice({
    voiceNumber: 2,
    name: "Captain Reyes",
    source: "cloned"
  }),
  buildPrototypeLibraryVoice({
    voiceNumber: 3,
    name: "Old fisherman",
    source: "designed",
    characterName: "Old fisherman",
    projectName: "The lighthouse keeper's daughter, episode 12"
  }),
  buildPrototypeLibraryVoice({
    voiceNumber: 4,
    name: "Narrator",
    source: "cloned"
  })
];

const EMPTY_PANEL_VIEW_STATE: MyVoicesPanelPrototypeViewState = {
  libraryVoices: [],
  isLoadingLibraryVoices: false,
  didLibraryVoicesRequestFail: false,
  selectedLibraryVoiceAssetId: null,
  playingLibraryVoiceAssetId: null
};

export const MY_VOICES_PANEL_PROTOTYPE_VIEW_STATES: Record<
  MyVoicesPanelPrototypeFakeState,
  MyVoicesPanelPrototypeViewState
> = {
  loading: {
    ...EMPTY_PANEL_VIEW_STATE,
    isLoadingLibraryVoices: true
  },
  voicesListed: {
    ...EMPTY_PANEL_VIEW_STATE,
    libraryVoices: MY_VOICES_PANEL_PROTOTYPE_LIBRARY_VOICES
  },
  voiceSelected: {
    ...EMPTY_PANEL_VIEW_STATE,
    libraryVoices: MY_VOICES_PANEL_PROTOTYPE_LIBRARY_VOICES,
    selectedLibraryVoiceAssetId:
      MY_VOICES_PANEL_PROTOTYPE_LIBRARY_VOICES[1].asset_id,
    playingLibraryVoiceAssetId:
      MY_VOICES_PANEL_PROTOTYPE_LIBRARY_VOICES[1].asset_id
  },
  noVoices: EMPTY_PANEL_VIEW_STATE,
  voicesUnavailable: {
    ...EMPTY_PANEL_VIEW_STATE,
    didLibraryVoicesRequestFail: true
  }
};
