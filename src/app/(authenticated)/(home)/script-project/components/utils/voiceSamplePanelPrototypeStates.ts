import { VoiceSamplePanelViewProps } from "../VoiceSamplePanelView";

import {
  VoiceSampleListItem,
  VoiceSampleListItemStatus
} from "./voiceSampleListItem";

const VOICE_SAMPLE_PANEL_PROTOTYPE_STATES = [
  "loading",
  "empty",
  "uploading",
  "listening",
  "notEnoughSpeech",
  "severalSpeakers",
  "unreadableFile",
  "readyWithoutConsent",
  "ready",
  "cloning",
  "cloned",
  "cloneRefused",
  "requestFailed",
  "libraryUnavailable"
] as const;

type VoiceSamplePanelPrototypeFakeState =
  (typeof VOICE_SAMPLE_PANEL_PROTOTYPE_STATES)[number];

type VoiceSamplePanelPrototypeViewState = Omit<
  VoiceSamplePanelViewProps,
  | "characterName"
  | "onSampleFilesChosen"
  | "onPlaySample"
  | "onStopPlayback"
  | "onRemoveSample"
  | "onConsentChange"
  | "onCloneVoice"
  | "onChooseClonedVoice"
  | "onPlayClonedVoice"
>;

const PROTOTYPE_CLONE_VOICE_CREDITS = 50;
const PROTOTYPE_CLONE_REFUSAL_REASON = "4s more speech needed";
const PROTOTYPE_REQUEST_FAILED_MESSAGE =
  "The voice provider refused the recordings";

const buildPrototypeSample = ({
  sampleNumber,
  fileName,
  status,
  speechSeconds = null,
  speakerCount = 1
}: {
  sampleNumber: number;
  fileName: string;
  status: VoiceSampleListItemStatus;
  speechSeconds?: number | null;
  speakerCount?: number;
}): VoiceSampleListItem => ({
  sampleId: `prototype-sample-${sampleNumber}`,
  fileName,
  status,
  speechSeconds: status === "ready" ? speechSeconds : null,
  speakerCount: status === "ready" ? speakerCount : 0,
  playbackUrl: null
});

const firstTake = buildPrototypeSample({
  sampleNumber: 1,
  fileName: "aomori-take-1.mp3",
  status: "ready",
  speechSeconds: 22
});

const secondTake = buildPrototypeSample({
  sampleNumber: 2,
  fileName: "aomori-take-2.wav",
  status: "ready",
  speechSeconds: 14
});

const shortFirstTake = { ...firstTake, speechSeconds: 12 };
const shortSecondTake = { ...secondTake, speechSeconds: 6 };

const EMPTY_PANEL_VIEW_STATE: VoiceSamplePanelPrototypeViewState = {
  samples: [],
  isConsentGiven: false,
  isDisabled: false,
  isVoiceLibraryUnavailable: false,
  isFindingCharacterVoice: false,
  isCloneVoiceRequestPending: false,
  cloneVoiceCreditCost: PROTOTYPE_CLONE_VOICE_CREDITS,
  hasClonedVoice: false,
  isClonedVoiceChosenForCharacter: false,
  isClonedVoiceMadeFromCurrentSamples: false,
  cloneRefusalReasons: [],
  failedRequestMessage: null,
  playingSampleId: null,
  isClonedVoicePlaying: false
};

const READY_PANEL_VIEW_STATE: VoiceSamplePanelPrototypeViewState = {
  ...EMPTY_PANEL_VIEW_STATE,
  samples: [firstTake, secondTake],
  isConsentGiven: true
};

export const VOICE_SAMPLE_PANEL_PROTOTYPE_VIEW_STATES: Record<
  VoiceSamplePanelPrototypeFakeState,
  VoiceSamplePanelPrototypeViewState
> = {
  loading: { ...EMPTY_PANEL_VIEW_STATE, isFindingCharacterVoice: true },
  empty: EMPTY_PANEL_VIEW_STATE,
  uploading: {
    ...EMPTY_PANEL_VIEW_STATE,
    samples: [
      shortFirstTake,
      buildPrototypeSample({
        sampleNumber: 2,
        fileName: "aomori-take-2.wav",
        status: "uploading"
      })
    ]
  },
  listening: {
    ...EMPTY_PANEL_VIEW_STATE,
    samples: [
      shortFirstTake,
      buildPrototypeSample({
        sampleNumber: 2,
        fileName: "aomori-take-2.wav",
        status: "listening"
      })
    ]
  },
  notEnoughSpeech: {
    ...EMPTY_PANEL_VIEW_STATE,
    samples: [shortFirstTake, shortSecondTake],
    isConsentGiven: true
  },
  severalSpeakers: {
    ...EMPTY_PANEL_VIEW_STATE,
    samples: [
      firstTake,
      buildPrototypeSample({
        sampleNumber: 2,
        fileName: "phone-call-with-director.mp3",
        status: "ready",
        speechSeconds: 31,
        speakerCount: 2
      })
    ],
    isConsentGiven: true
  },
  unreadableFile: {
    ...EMPTY_PANEL_VIEW_STATE,
    samples: [
      firstTake,
      buildPrototypeSample({
        sampleNumber: 2,
        fileName: "voice-memo.ogg",
        status: "unreadable"
      })
    ],
    isConsentGiven: true
  },
  readyWithoutConsent: { ...READY_PANEL_VIEW_STATE, isConsentGiven: false },
  ready: READY_PANEL_VIEW_STATE,
  cloning: { ...READY_PANEL_VIEW_STATE, isCloneVoiceRequestPending: true },
  cloned: {
    ...READY_PANEL_VIEW_STATE,
    hasClonedVoice: true,
    isClonedVoiceChosenForCharacter: true,
    isClonedVoiceMadeFromCurrentSamples: true
  },
  cloneRefused: {
    ...READY_PANEL_VIEW_STATE,
    cloneRefusalReasons: [PROTOTYPE_CLONE_REFUSAL_REASON]
  },
  requestFailed: {
    ...READY_PANEL_VIEW_STATE,
    failedRequestMessage: PROTOTYPE_REQUEST_FAILED_MESSAGE
  },
  libraryUnavailable: {
    ...EMPTY_PANEL_VIEW_STATE,
    isVoiceLibraryUnavailable: true
  }
};
