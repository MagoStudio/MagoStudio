import { VoiceDesignVersion } from "@schemas/voiceLibrary";

import { VoiceDesignPanelViewProps } from "../VoiceDesignPanelView";

const VOICE_DESIGN_PANEL_PROTOTYPE_STATES = [
  "loading",
  "empty",
  "promptTooShort",
  "starting",
  "generating",
  "ready",
  "choosing",
  "voiceChosen",
  "versionFailed",
  "requestFailed",
  "severalVersions"
] as const;

type VoiceDesignPanelPrototypeFakeState =
  (typeof VOICE_DESIGN_PANEL_PROTOTYPE_STATES)[number];

type VoiceDesignPanelPrototypeViewState = Omit<
  VoiceDesignPanelViewProps,
  | "onDescriptionChange"
  | "onEnhanceSelectedChange"
  | "onGenerateVoices"
  | "onPlayPreview"
  | "onStopPreview"
  | "onChooseVoice"
>;

const PROTOTYPE_DESCRIPTION =
  "A warm, raspy old fisherman with a slow Irish lilt and a smile in his voice";
const PROTOTYPE_SECOND_DESCRIPTION =
  "A warm, raspy old fisherman with a slow Irish lilt, tired after a long night at sea";
const PROTOTYPE_THIRD_DESCRIPTION =
  "A warm, raspy old fisherman with a slow Irish lilt, telling a story to his grandchildren";
const PROTOTYPE_TOO_SHORT_DESCRIPTION = "Old fisherman";
const PROTOTYPE_VERSION_FAILED_ERROR =
  "the voice provider returned no voices to choose from";
const PROTOTYPE_REQUEST_FAILED_MESSAGE =
  "The voice design could not be started";
const PROTOTYPE_PREVIEWS_PER_VERSION = 3;
const PROTOTYPE_PREVIEW_NUMBERS = Array.from(
  { length: PROTOTYPE_PREVIEWS_PER_VERSION },
  (_, previewIndex) => previewIndex + 1
);
const PROTOTYPE_PREVIEW_DURATION_SECONDS = 6;

const buildPrototypeGeneratedVoiceId = (
  versionNumber: number,
  previewNumber: number
) => `prototype-voice-${versionNumber}-${previewNumber}`;

const buildPrototypeVersion = ({
  versionNumber,
  description,
  status,
  error = null,
  pinnedPreviewNumber = null
}: {
  versionNumber: number;
  description: string;
  status: VoiceDesignVersion["status"];
  error?: string | null;
  pinnedPreviewNumber?: number | null;
}): VoiceDesignVersion => ({
  asset_id: `prototype-version-${versionNumber}`,
  number: versionNumber,
  description,
  text: null,
  enhance: false,
  status,
  error,
  preview_text: null,
  previews:
    status === "ready"
      ? PROTOTYPE_PREVIEW_NUMBERS.map((previewNumber) => ({
          generated_voice_id: buildPrototypeGeneratedVoiceId(
            versionNumber,
            previewNumber
          ),
          url: null,
          duration_s: PROTOTYPE_PREVIEW_DURATION_SECONDS,
          language: "en",
          kept: false,
          pinned: previewNumber === pinnedPreviewNumber
        }))
      : []
});

const EMPTY_PANEL_VIEW_STATE: VoiceDesignPanelPrototypeViewState = {
  description: PROTOTYPE_DESCRIPTION,
  descriptionLengthProblem: null,
  isDisabled: false,
  isFindingCharacterDesign: false,
  isGenerateVoicesButtonDisabled: false,
  isGenerateVoicesRequestPending: false,
  isEnhanceSelected: false,
  failedRequestMessage: null,
  versions: [],
  isPinnedPreviewSelectedForCharacter: false,
  isChooseVoiceRequestPending: false,
  choosingGeneratedVoiceId: null,
  playingGeneratedVoiceId: null
};

const readyFirstVersion = buildPrototypeVersion({
  versionNumber: 1,
  description: PROTOTYPE_DESCRIPTION,
  status: "ready"
});

const firstVersionWithSecondVoiceChosen = buildPrototypeVersion({
  versionNumber: 1,
  description: PROTOTYPE_DESCRIPTION,
  status: "ready",
  pinnedPreviewNumber: 2
});

export const VOICE_DESIGN_PANEL_PROTOTYPE_VIEW_STATES: Record<
  VoiceDesignPanelPrototypeFakeState,
  VoiceDesignPanelPrototypeViewState
> = {
  loading: {
    ...EMPTY_PANEL_VIEW_STATE,
    isFindingCharacterDesign: true,
    isGenerateVoicesButtonDisabled: true
  },
  empty: EMPTY_PANEL_VIEW_STATE,
  promptTooShort: {
    ...EMPTY_PANEL_VIEW_STATE,
    description: PROTOTYPE_TOO_SHORT_DESCRIPTION,
    descriptionLengthProblem: "tooShort",
    isGenerateVoicesButtonDisabled: true
  },
  starting: {
    ...EMPTY_PANEL_VIEW_STATE,
    isGenerateVoicesRequestPending: true
  },
  generating: {
    ...EMPTY_PANEL_VIEW_STATE,
    isGenerateVoicesButtonDisabled: true,
    versions: [
      buildPrototypeVersion({
        versionNumber: 1,
        description: PROTOTYPE_DESCRIPTION,
        status: "pending"
      })
    ]
  },
  ready: {
    ...EMPTY_PANEL_VIEW_STATE,
    versions: [readyFirstVersion]
  },
  choosing: {
    ...EMPTY_PANEL_VIEW_STATE,
    versions: [readyFirstVersion],
    isChooseVoiceRequestPending: true,
    choosingGeneratedVoiceId: buildPrototypeGeneratedVoiceId(1, 2)
  },
  voiceChosen: {
    ...EMPTY_PANEL_VIEW_STATE,
    versions: [firstVersionWithSecondVoiceChosen],
    isPinnedPreviewSelectedForCharacter: true
  },
  versionFailed: {
    ...EMPTY_PANEL_VIEW_STATE,
    versions: [
      buildPrototypeVersion({
        versionNumber: 1,
        description: PROTOTYPE_DESCRIPTION,
        status: "failed",
        error: PROTOTYPE_VERSION_FAILED_ERROR
      })
    ]
  },
  requestFailed: {
    ...EMPTY_PANEL_VIEW_STATE,
    failedRequestMessage: PROTOTYPE_REQUEST_FAILED_MESSAGE
  },
  severalVersions: {
    ...EMPTY_PANEL_VIEW_STATE,
    description: PROTOTYPE_THIRD_DESCRIPTION,
    isGenerateVoicesButtonDisabled: true,
    isPinnedPreviewSelectedForCharacter: true,
    versions: [
      buildPrototypeVersion({
        versionNumber: 1,
        description: PROTOTYPE_DESCRIPTION,
        status: "ready",
        pinnedPreviewNumber: 1
      }),
      buildPrototypeVersion({
        versionNumber: 2,
        description: PROTOTYPE_SECOND_DESCRIPTION,
        status: "failed",
        error: PROTOTYPE_VERSION_FAILED_ERROR
      }),
      buildPrototypeVersion({
        versionNumber: 3,
        description: PROTOTYPE_THIRD_DESCRIPTION,
        status: "pending"
      })
    ]
  }
};
