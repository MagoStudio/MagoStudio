import { useReferenceAudioClips } from "@domains/asset/useReferenceAudioClips";
import { useUploadReferenceAudioClip } from "@domains/asset/useUploadReferenceAudioClip";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { RenderSource } from "@domains/renders/types";
import {
  appendAudioTagsToPrompt,
  removeClipFromAudioTags
} from "@models/video/appendAudioTagsToPrompt";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useQueryClient } from "@tanstack/react-query";
import { useAtomValue, useSetAtom, useStore } from "jotai";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

import {
  GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL,
  GenerateVideoModel
} from "../constants";
import { assetIdsOfSourceType } from "../utils/assetIdsOfSourceType";
import { findReferenceAudioLengthProblem } from "../utils/findReferenceAudioLengthProblem";
import { findReferenceAudioTagErrorInPrompt } from "../utils/findReferenceAudioTagErrorInPrompt";
import { GenerateVideoFormValues } from "../utils/generateVideoFormSchema";
import { restoreReferenceTagsInGenerateVideoPrompt } from "../utils/restoreReferenceTagsInGenerateVideoPrompt";
import { sumReferenceAudioSeconds } from "../utils/sumReferenceAudioSeconds";

const isReferenceAudioSourceOf =
  (assetId: string) =>
  (source: RenderSource): boolean =>
    source.type === "reference_audio" && source.asset_id === assetId;

export const useGenerateVideoReferenceAudio = ({
  model,
  prompt,
  updateGenerateVideoFormValues
}: {
  model: GenerateVideoModel;
  prompt: string;
  updateGenerateVideoFormValues: (
    changedFormValues: (
      latest: GenerateVideoFormValues
    ) => Partial<GenerateVideoFormValues>
  ) => void;
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const projectId = useSelectedProjectId();
  const { sourcesAtom, storageAtom } = useRenderSettingsAtoms();
  const storedSources = useAtomValue(sourcesAtom);
  const setStoredRenderSettings = useSetAtom(storageAtom);
  const renderSettingsStore = useStore();
  const { mutateAsync: uploadReferenceAudioClip } =
    useUploadReferenceAudioClip();
  const [uploadingFileNameByAssetId, setUploadingFileNameByAssetId] = useState<
    ReadonlyMap<string, string>
  >(new Map());
  const [clipIntakeErrorMessages, setClipIntakeErrorMessages] = useState<
    string[]
  >([]);
  const [
    pickedClipsAwaitingReservationCount,
    setPickedClipsAwaitingReservationCount
  ] = useState(0);
  const pickedClipsAwaitingReservationCountRef = useRef(0);
  const clipUploadsInPickOrderRef = useRef<Promise<void>>(Promise.resolve());

  const referenceAudioLimits =
    GENERATE_VIDEO_REFERENCE_AUDIO_LIMITS_BY_MODEL[model];
  const referenceAudioAssetIds = assetIdsOfSourceType(
    storedSources,
    "reference_audio"
  );
  const clips = useReferenceAudioClips({
    assetIds: referenceAudioLimits ? referenceAudioAssetIds : [],
    uploadingFileNameByAssetId
  });

  const addClipToSourcesAndTagIt = (assetId: string) => {
    setStoredRenderSettings((latest) => ({
      ...latest,
      sources: [
        ...latest.sources,
        { asset_id: assetId, type: "reference_audio" }
      ]
    }));
    const nextReferenceAudioAssetIds = assetIdsOfSourceType(
      renderSettingsStore.get(storageAtom).sources,
      "reference_audio"
    );
    updateGenerateVideoFormValues((latestFormValues) => ({
      prompt:
        appendAudioTagsToPrompt(
          nextReferenceAudioAssetIds,
          latestFormValues.prompt
        ) ?? latestFormValues.prompt
    }));
  };

  const markClipUploading = (assetId: string, fileName: string) =>
    setUploadingFileNameByAssetId((latest) =>
      new Map(latest).set(assetId, fileName)
    );

  const markClipUploadFinished = (assetId: string) => {
    setUploadingFileNameByAssetId((latest) => {
      const next = new Map(latest);
      next.delete(assetId);
      return next;
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.referenceAudioClip.byId(assetId)
    });
  };

  const changePickedClipsAwaitingReservationCount = (change: number) => {
    pickedClipsAwaitingReservationCountRef.current += change;
    setPickedClipsAwaitingReservationCount(
      pickedClipsAwaitingReservationCountRef.current
    );
  };

  const uploadOneAudioFile = async (file: File, uploadProjectId: string) => {
    let reservedAssetId: string | undefined;
    try {
      await uploadReferenceAudioClip({
        file,
        projectId: uploadProjectId,
        onClipReserved: (assetId) => {
          reservedAssetId = assetId;
          changePickedClipsAwaitingReservationCount(-1);
          markClipUploading(assetId, file.name);
          addClipToSourcesAndTagIt(assetId);
        }
      });
    } catch {
      const hasRowToShowTheFailure = reservedAssetId !== undefined;
      if (!hasRowToShowTheFailure) {
        changePickedClipsAwaitingReservationCount(-1);
        setClipIntakeErrorMessages((latest) => [
          ...latest,
          t("generate_video_page.reference_audio.upload_failed", {
            fileName: file.name
          })
        ]);
      }
    } finally {
      if (reservedAssetId) markClipUploadFinished(reservedAssetId);
    }
  };

  const uploadAudioFiles = async (audioFiles: File[]) => {
    if (!referenceAudioLimits || !projectId) return;
    const { maxReferenceAudioClipCount } = referenceAudioLimits;
    const storedReferenceAudioCount = assetIdsOfSourceType(
      renderSettingsStore.get(sourcesAtom),
      "reference_audio"
    ).length;
    const freeClipSlotCount = Math.max(
      0,
      maxReferenceAudioClipCount -
        storedReferenceAudioCount -
        pickedClipsAwaitingReservationCountRef.current
    );
    const acceptedAudioFiles = audioFiles.slice(0, freeClipSlotCount);
    const isClipLimitExceeded = acceptedAudioFiles.length < audioFiles.length;
    setClipIntakeErrorMessages(
      isClipLimitExceeded
        ? [
            t("generate_video_page.reference_audio.clip_limit_reached", {
              maxReferenceAudioClipCount
            })
          ]
        : []
    );
    changePickedClipsAwaitingReservationCount(acceptedAudioFiles.length);
    for (const file of acceptedAudioFiles) {
      clipUploadsInPickOrderRef.current =
        clipUploadsInPickOrderRef.current.then(() =>
          uploadOneAudioFile(file, projectId)
        );
    }
    await clipUploadsInPickOrderRef.current;
  };

  const removeClip = (assetId: string) => {
    setClipIntakeErrorMessages([]);
    setStoredRenderSettings((latest) => {
      const ids = assetIdsOfSourceType(latest.sources, "reference_audio");
      if (!ids.includes(assetId)) return latest;
      const values = latest.values;
      return {
        ...latest,
        sources: latest.sources.filter(
          (source) => !isReferenceAudioSourceOf(assetId)(source)
        ),
        values:
          typeof values.prompt === "string"
            ? {
                ...values,
                prompt: removeClipFromAudioTags(
                  ids,
                  assetId,
                  restoreReferenceTagsInGenerateVideoPrompt({
                    model,
                    prompt: values.prompt,
                    attachedSources: latest.sources
                  })
                )
              }
            : values
      };
    });
  };

  if (!referenceAudioLimits) {
    return {
      referenceAudioLimits: undefined,
      clips: [],
      clipIntakeErrorMessages: [],
      uploadAudioFiles: undefined,
      removeClip,
      referenceAudioTagError: undefined,
      readyReferenceAudioSeconds: 0,
      isGenerateBlockedByReferenceAudio: false
    };
  }

  const referenceAudioTagErrorInPrompt = findReferenceAudioTagErrorInPrompt({
    prompt,
    referenceAudioAssetIds,
    maxReferenceAudioClipCount: referenceAudioLimits.maxReferenceAudioClipCount
  });
  const referenceAudioTagError =
    referenceAudioTagErrorInPrompt &&
    t(
      referenceAudioTagErrorInPrompt.translationKey,
      referenceAudioTagErrorInPrompt.translationValues
    );
  const isAnyClipNotReady = clips.some((clip) => clip.status !== "ready");
  const readyClipDurationsSeconds = clips
    .filter((clip) => clip.status === "ready")
    .map((clip) => clip.durationSeconds ?? 0);
  const lengthProblem = findReferenceAudioLengthProblem({
    readyClipDurationsSeconds,
    limits: referenceAudioLimits
  });

  return {
    referenceAudioLimits,
    clips,
    clipIntakeErrorMessages,
    uploadAudioFiles,
    removeClip,
    referenceAudioTagError: referenceAudioTagError || undefined,
    readyReferenceAudioSeconds: sumReferenceAudioSeconds(
      readyClipDurationsSeconds
    ),
    isGenerateBlockedByReferenceAudio:
      pickedClipsAwaitingReservationCount > 0 ||
      isAnyClipNotReady ||
      !!referenceAudioTagError ||
      !!lengthProblem?.isGenerateBlocked
  };
};
