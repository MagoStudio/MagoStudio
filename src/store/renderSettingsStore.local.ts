"use client";

import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { RenderSource } from "@domains/renders/types";
import { isHiddenMagoRenderEngine } from "@domains/renders/utils/isHiddenMagoRenderEngine";
import { isMaskModel } from "@domains/renders/utils/isMaskModel";
import { isSourceAudio } from "@domains/renders/utils/isSourceAudio";
import { isSourceImage } from "@domains/renders/utils/isSourceImage";
import {
  parseRenderDataForFrontend,
  withoutLegacySourceFields
} from "@domains/renders/utils/parseRenderDataForFrontend";
import { promoteKeyFrameToReferenceFrame } from "@domains/renders/utils/promoteKeyFrameToReferenceFrame";
import { promoteLegacySlotSourceToPrimaryRole } from "@domains/renders/utils/promoteLegacySlotSourceToPrimaryRole";
import { promoteReferenceFrameToKeyFrame } from "@domains/renders/utils/promoteReferenceFrameToKeyFrame";
import { promoteReferenceFrameToMotionReference } from "@domains/renders/utils/promoteReferenceFrameToMotionReference";
import { transformSourceImagesKeepingAudio } from "@domains/renders/utils/transformSourceImagesKeepingAudio";
import { useSelectedShotId } from "@domains/shot/useSelectedShotId";
import { type Tool, useTool } from "@hooks/tool/useTool";
import {
  DEFAULT_RENDER_MODEL,
  RENDER_MODELS,
  UPSCALE_MODELS
} from "@models/video/constants";
import { extractDefaultVideoSettings } from "@models/video/extractDefaultVideoSettings";
import { happyWanVideoToVideoModel } from "@models/video/happyWanVideoToVideoModel";
import {
  VideoSettings,
  VideoEngine,
  VideoModelDefinition
} from "@models/video/types";
import { deriveImageSequenceExport } from "@models/video/utils/deriveImageSequenceExport";
import { doesModelDeclareSettingKey } from "@models/video/utils/doesModelDeclareSettingKey";
import { getPrimarySourceSlotRole } from "@models/video/utils/getPrimarySourceSlotRole";
import { getPrimarySourceSlotRoles } from "@models/video/utils/getPrimarySourceSlotRoles";
import { modelSupportedSourceRoles } from "@models/video/utils/modelSupportedSourceRoles";
import { modelUsesKeyFrameSlot } from "@models/video/utils/modelUsesKeyFrameSlot";
import { modelUsesReferenceFrameSlot } from "@models/video/utils/modelUsesReferenceFrameSlot";
import { sourceRolesFillingPrimarySlot } from "@models/video/utils/sourceRolesFillingPrimarySlot";
import { useUser } from "@platform/identity";
import { atom } from "jotai";
import { useMemo } from "react";

import { isVideoModelAvailable } from "@/platform/renderTarget";

import { getCropStorageAtom } from "./cropStore";
import { applyControlnetDefaults } from "./utils/applyControlnetDefaults";
import {
  buildRenderSettingsStorageKey,
  RenderSettingsStorageMode
} from "./utils/buildRenderSettingsStorageKey";
import { createLocalStorageWithoutHiddenMagoRenderEngines } from "./utils/createLocalStorageWithoutHiddenMagoRenderEngines";
import { createScopedStorageAtomCache } from "./utils/createScopedStorageAtomCache";
import { enrichVideoSettingsFromSources } from "./utils/enrichVideoSettingsFromSources";
import { hasPreservableValue } from "./utils/hasPreservableValue";
import { isAlwaysVisibleSetting } from "./utils/isAlwaysVisibleSetting";
import { migrateLegacySources } from "./utils/migrateLegacySources";
import { moveHiddenEngineDraftToModel } from "./utils/moveHiddenEngineDraftToModel";
import { preservedPromptFieldsOnModelSwitch } from "./utils/preservedPromptFieldsOnModelSwitch";
import { preservedValuesOnPresetApply } from "./utils/preservedValuesOnPresetApply";

const toolToStorageMode = (tool: Tool): RenderSettingsStorageMode => {
  if (tool === "upscale") return "upscale";
  if (tool === "mask") return "mask";
  if (tool === "image-to-video") return "image-to-video";
  return "render";
};

interface SelectedPresetState {
  presetId: string;
  isPristine: boolean;
}

interface RenderSettingsStorage {
  selectedModelName: VideoEngine;
  values: VideoSettings;
  sources: RenderSource[];
  selectedPreset?: SelectedPresetState;
}

const readSourcesForModel = (
  model: VideoModelDefinition,
  values: VideoSettings,
  existing?: RenderSource[]
): RenderSource[] => {
  const migratedSources = migrateLegacySources(values, existing);
  return [
    ...promoteLegacySlotSourceToPrimaryRole(
      migratedSources.filter(isSourceImage),
      getPrimarySourceSlotRoles(model),
      modelSupportedSourceRoles(model),
      typeof values.keyframe_index === "number" ? values.keyframe_index : 0
    ),
    ...migratedSources.filter(isSourceAudio)
  ];
};

const getDefaultStorage = (
  defaultModel: VideoModelDefinition
): RenderSettingsStorage => {
  return {
    selectedModelName: defaultModel.name,
    values: extractDefaultVideoSettings(defaultModel) as VideoSettings,
    sources: [],
    selectedPreset: undefined
  };
};

const getDefaultModelForMode = (
  mode: RenderSettingsStorageMode
): VideoModelDefinition => {
  if (mode === "upscale") {
    const defaultUpscaleEngine = UPSCALE_MODELS.find(
      (engine) =>
        !isHiddenMagoRenderEngine(engine) && isVideoModelAvailable(engine)
    );
    const upscaleModel = RENDER_MODELS.find(
      (model) => model.name === defaultUpscaleEngine
    );
    if (upscaleModel) return upscaleModel;
  }
  if (mode === "mask") {
    const maskModel = RENDER_MODELS.find((model) => isMaskModel(model.name));
    if (maskModel) return maskModel;
  }
  if (mode === "image-to-video") {
    const imageToVideoModel = RENDER_MODELS.find(
      (model) => model.name === VideoEngine.seedance_2_i2v
    );
    if (imageToVideoModel) return imageToVideoModel;
  }
  if (!isVideoModelAvailable(DEFAULT_RENDER_MODEL.name)) {
    const seedance = RENDER_MODELS.find(
      (model) => model.name === VideoEngine.seedance_2
    );
    if (seedance) return seedance;
  }
  return DEFAULT_RENDER_MODEL;
};

const getReplacementModelForHiddenMagoRenderEngine = (
  mode: RenderSettingsStorageMode
): VideoModelDefinition =>
  mode === "render" && isVideoModelAvailable(happyWanVideoToVideoModel.name)
    ? happyWanVideoToVideoModel
    : getDefaultModelForMode(mode);

const scopedAtomCachesByMode = new Map<
  RenderSettingsStorageMode,
  ReturnType<typeof createScopedStorageAtomCache<RenderSettingsStorage>>
>();

const getScopedAtomCacheForMode = (mode: RenderSettingsStorageMode) => {
  if (!scopedAtomCachesByMode.has(mode)) {
    const defaultStorageOfMode = getDefaultStorage(
      getDefaultModelForMode(mode)
    );
    scopedAtomCachesByMode.set(
      mode,
      createScopedStorageAtomCache<RenderSettingsStorage>({
        defaultValue: defaultStorageOfMode,
        storage: createLocalStorageWithoutHiddenMagoRenderEngines(
          defaultStorageOfMode,
          (savedStorage) => {
            const replacementModel =
              getReplacementModelForHiddenMagoRenderEngine(mode);
            return {
              ...getDefaultStorage(replacementModel),
              ...moveHiddenEngineDraftToModel(savedStorage, replacementModel)
            };
          }
        ),
        options: { getOnInit: true }
      })
    );
  }

  return scopedAtomCachesByMode.get(mode)!;
};

function getStorageAtom(
  userId: string | undefined,
  projectId: string | undefined,
  shotId: string | undefined,
  mode: RenderSettingsStorageMode
) {
  const scopedKey = buildRenderSettingsStorageKey({
    userId,
    projectId,
    shotId,
    mode
  });

  return getScopedAtomCacheForMode(mode)(
    scopedKey ? `render-settings-${scopedKey}` : undefined
  );
}

export function useRenderSettingsAtoms() {
  const projectId = useSelectedProjectId();
  const { selectedShotId } = useSelectedShotId();
  const { tool } = useTool();

  const { user } = useUser();
  const userId = user?.id;

  // eslint-disable-next-line no-restricted-syntax -- atom identity must be stable across renders
  return useMemo(() => {
    const storageMode = toolToStorageMode(tool);

    const storageAtom = getStorageAtom(
      userId,
      projectId,
      selectedShotId,
      storageMode
    );

    const selectedModelAtom = atom(
      (get) => {
        if (storageMode === "mask") {
          return getDefaultModelForMode("mask");
        }
        const storage = get(storageAtom);
        if (
          storageMode === "render" &&
          !isVideoModelAvailable(storage.selectedModelName)
        ) {
          return getDefaultModelForMode("render");
        }
        const model = RENDER_MODELS.find(
          (m) => m.name === storage.selectedModelName
        );
        return model || getDefaultModelForMode(storageMode);
      },
      (get, set, newModel: VideoModelDefinition) => {
        if (storageMode === "render" && !isVideoModelAvailable(newModel.name)) {
          return;
        }
        const storage = get(storageAtom);

        if (storage.selectedModelName === newModel.name) {
          return;
        }

        const newDefaults = extractDefaultVideoSettings(
          newModel
        ) as VideoSettings;

        const preservedValues = preservedPromptFieldsOnModelSwitch(
          newModel,
          storage.values
        );

        const updatedValues = {
          ...newDefaults,
          ...preservedValues,
          mago_engine: newModel.name as VideoEngine
        } as VideoSettings;

        const migratedSources = migrateLegacySources(
          storage.values,
          storage.sources
        );
        const shouldPromoteToReferenceFrame =
          modelUsesReferenceFrameSlot(newModel) &&
          !modelUsesKeyFrameSlot(newModel);
        const promotedSources = shouldPromoteToReferenceFrame
          ? transformSourceImagesKeepingAudio(
              migratedSources,
              promoteKeyFrameToReferenceFrame
            )
          : migratedSources;
        const supportedSourceRoles = modelSupportedSourceRoles(newModel);
        const nextSources = promotedSources.filter((entry) =>
          supportedSourceRoles.has(entry.type)
        );

        set(storageAtom, {
          ...storage,
          selectedModelName: newModel.name as VideoEngine,
          values: updatedValues,
          sources: nextSources,
          selectedPreset: undefined
        });
      }
    );

    const renderSettingsValuesAtom = atom(
      (get) => {
        const storage = get(storageAtom);
        const localModelMismatch =
          storageMode === "render" &&
          !isVideoModelAvailable(storage.selectedModelName);
        const currentModel = localModelMismatch
          ? getDefaultModelForMode("render")
          : RENDER_MODELS.find((m) => m.name === storage.selectedModelName);
        const modelDefaults = currentModel
          ? (extractDefaultVideoSettings(currentModel) as VideoSettings)
          : {};
        const values: VideoSettings = {
          ...modelDefaults,
          ...(localModelMismatch ? {} : storage.values),
          ...(storageMode === "render"
            ? {
                mago_engine:
                  currentModel?.name ?? getDefaultModelForMode("render").name
              }
            : {})
        };
        if (!currentModel) {
          return enrichVideoSettingsFromSources(
            values,
            migrateLegacySources(values, storage.sources).filter(isSourceImage),
            []
          );
        }
        return enrichVideoSettingsFromSources(
          values,
          readSourcesForModel(currentModel, values, storage.sources).filter(
            isSourceImage
          ),
          sourceRolesFillingPrimarySlot(currentModel)
        );
      },
      (get, set, newValues: Partial<VideoSettings>) => {
        const storage = get(storageAtom);
        const localModelName = isVideoModelAvailable(storage.selectedModelName)
          ? storage.selectedModelName
          : getDefaultModelForMode("render").name;
        set(storageAtom, {
          ...storage,
          ...(storageMode === "render"
            ? { selectedModelName: localModelName }
            : {}),
          values: {
            ...(storageMode === "render" &&
            !isVideoModelAvailable(storage.selectedModelName)
              ? extractDefaultVideoSettings(getDefaultModelForMode("render"))
              : storage.values),
            ...newValues,
            ...(storageMode === "render" ? { mago_engine: localModelName } : {})
          }
        });
      }
    );

    const sourcesAtom = atom(
      (get) => {
        const storage = get(storageAtom);
        return readSourcesForModel(
          get(selectedModelAtom),
          storage.values,
          storage.sources
        );
      },
      (get, set, nextSources: RenderSource[]) => {
        const storage = get(storageAtom);
        set(storageAtom, {
          ...storage,
          values: withoutLegacySourceFields(storage.values),
          sources: nextSources
        });
      }
    );

    const sourceImagesAtom = atom((get) =>
      get(sourcesAtom).filter(isSourceImage)
    );

    const updateValueAtom = atom(
      null,
      (
        get,
        set,
        payload: {
          key: keyof VideoSettings;
          value: any;
          preservePreset?: boolean;
        }
      ) => {
        const storage = get(storageAtom);
        const model = get(selectedModelAtom);
        const { key, value, preservePreset = false } = payload;
        const isLocalRender = storageMode === "render";
        const localModelName = isVideoModelAvailable(storage.selectedModelName)
          ? storage.selectedModelName
          : getDefaultModelForMode("render").name;
        const isMigratingToLocalModel =
          isLocalRender && !isVideoModelAvailable(storage.selectedModelName);
        let updatedValues = {
          ...(isMigratingToLocalModel
            ? extractDefaultVideoSettings(getDefaultModelForMode("render"))
            : storage.values),
          [key]: value,
          ...(isLocalRender ? { mago_engine: localModelName } : {})
        };

        if (key === "control_type") {
          updatedValues = applyControlnetDefaults(model, updatedValues, value);
        }

        if (key === "skip_cnet_preprocess" && value === true) {
          updatedValues = applyControlnetDefaults(
            model,
            { ...updatedValues, control_type: "depth" },
            "depth"
          );
        }

        let updatedPreset = storage.selectedPreset;
        if (storage.selectedPreset && !preservePreset) {
          const isNotAlwaysVisible = !isAlwaysVisibleSetting(
            String(key),
            model
          );

          if (isNotAlwaysVisible) {
            updatedPreset = undefined;
          }
        }

        set(storageAtom, {
          ...storage,
          ...(isLocalRender ? { selectedModelName: localModelName } : {}),
          values: updatedValues,
          selectedPreset: updatedPreset
        });
      }
    );

    const clearMaskAsInpaintingInputAtom = atom(null, (get, set) => {
      const storage = get(storageAtom);
      set(storageAtom, {
        ...storage,
        values: {
          ...storage.values,
          input_mask: "",
          mask_prompt: ""
        }
      });
    });

    const resetToDefaultsAtom = atom(null, (get, set) => {
      const storage = get(storageAtom);
      const model = get(selectedModelAtom);
      const modelDefaults = extractDefaultVideoSettings(model) as VideoSettings;

      set(storageAtom, {
        ...storage,
        values: modelDefaults,
        sources: [],
        selectedPreset: undefined
      });
    });

    const loadSettingsAtom = atom(
      null,
      (
        get,
        set,
        payload: {
          values: VideoSettings;
          sources?: RenderSource[];
          presetId?: string;
          targetTool: Tool;
          videoModelsOfProjectType: VideoModelDefinition[];
        }
      ) => {
        const {
          values: newValues,
          sources: incomingFromCaller,
          presetId,
          targetTool,
          videoModelsOfProjectType
        } = payload;

        const targetMode = toolToStorageMode(targetTool);
        const targetStorageAtom = getStorageAtom(
          userId,
          projectId,
          selectedShotId,
          targetMode
        );
        const targetStorage = get(targetStorageAtom);

        const reusedEngine = newValues.mago_engine;
        const isReusedEngineHiddenMagoRenderEngine =
          typeof reusedEngine === "string" &&
          isHiddenMagoRenderEngine(reusedEngine);
        const modelOfReusedEngine =
          reusedEngine && !isReusedEngineHiddenMagoRenderEngine
            ? videoModelsOfProjectType.find((m) => m.name === reusedEngine)
            : undefined;
        const isReusedEngineOutsideProjectType =
          !!reusedEngine &&
          !isReusedEngineHiddenMagoRenderEngine &&
          !modelOfReusedEngine;
        const firstModelOfProjectType = videoModelsOfProjectType.at(0);
        const detectedModel: VideoModelDefinition | undefined =
          modelOfReusedEngine ??
          (isReusedEngineOutsideProjectType
            ? firstModelOfProjectType
            : isReusedEngineHiddenMagoRenderEngine
              ? getReplacementModelForHiddenMagoRenderEngine(targetMode)
              : undefined);
        const isReusedEngineReplaced =
          isReusedEngineOutsideProjectType ||
          isReusedEngineHiddenMagoRenderEngine;
        const isReusedPromptKept =
          !!detectedModel &&
          hasPreservableValue(newValues.prompt) &&
          doesModelDeclareSettingKey(detectedModel, "prompt");
        const valuesForDetectedModel =
          isReusedEngineHiddenMagoRenderEngine && detectedModel
            ? ({
                ...extractDefaultVideoSettings(detectedModel),
                ...preservedPromptFieldsOnModelSwitch(detectedModel, newValues),
                ...(isReusedPromptKept && { prompt: newValues.prompt }),
                crop_coordinates: newValues.crop_coordinates,
                source_video_dimensions: newValues.source_video_dimensions,
                mago_engine: detectedModel.name
              } as VideoSettings)
            : isReusedEngineReplaced && detectedModel
              ? { ...newValues, mago_engine: detectedModel.name }
              : newValues;

        let detectedModelName =
          (detectedModel?.name as VideoEngine | undefined) ??
          targetStorage.selectedModelName;

        const transformedValues = detectedModel?.formatValuesForFrontend
          ? detectedModel.formatValuesForFrontend(valuesForDetectedModel)
          : valuesForDetectedModel;

        if (detectedModelName === VideoEngine.V4_1_0) {
          detectedModelName = VideoEngine.V4_0_0;
        }

        const parsedData = parseRenderDataForFrontend({
          render_settings: { magov2: transformedValues }
        });

        const cropStorageAtom = getCropStorageAtom(
          userId,
          projectId,
          selectedShotId
        );
        set(cropStorageAtom, { crop: parsedData.crop });

        const incomingSources =
          incomingFromCaller && incomingFromCaller.length > 0
            ? incomingFromCaller
            : parsedData.sources;
        const shouldPromoteKeyFrameSlot =
          !!detectedModel &&
          modelUsesKeyFrameSlot(detectedModel) &&
          !modelUsesReferenceFrameSlot(detectedModel);
        const keyFrameSlotRole = detectedModel
          ? getPrimarySourceSlotRole(detectedModel)
          : undefined;
        const promotedSources = !shouldPromoteKeyFrameSlot
          ? incomingSources
          : keyFrameSlotRole === "motion_reference"
            ? transformSourceImagesKeepingAudio(
                incomingSources,
                promoteReferenceFrameToMotionReference
              )
            : transformSourceImagesKeepingAudio(
                incomingSources,
                (sourceImages) =>
                  promoteReferenceFrameToKeyFrame(
                    sourceImages,
                    typeof transformedValues.keyframe_index === "number"
                      ? transformedValues.keyframe_index
                      : 0
                  )
              );
        const selectedModel =
          detectedModel ??
          videoModelsOfProjectType.find((m) => m.name === detectedModelName) ??
          getDefaultModelForMode(targetMode);
        const supportedSourceRoles = modelSupportedSourceRoles(selectedModel);
        const nextSources = isReusedEngineHiddenMagoRenderEngine
          ? []
          : promotedSources.filter((entry) =>
              supportedSourceRoles.has(entry.type)
            );
        const valuesWithoutLegacy = deriveImageSequenceExport(
          parsedData.renderSettings
        );

        set(targetStorageAtom, {
          ...targetStorage,
          selectedModelName: detectedModelName,
          values: valuesWithoutLegacy,
          sources: nextSources,
          selectedPreset:
            presetId && !isReusedEngineReplaced
              ? { presetId, isPristine: true }
              : undefined
        });
      }
    );

    const selectedPresetAtom = atom(
      (get) => get(storageAtom).selectedPreset,
      (get, set, newPreset: SelectedPresetState | undefined) => {
        const storage = get(storageAtom);
        set(storageAtom, {
          ...storage,
          selectedPreset: newPreset
        });
      }
    );

    const applyPresetAtom = atom(
      null,
      (
        get,
        set,
        payload: {
          presetId: string;
          modelName: VideoEngine;
          settingsOverrides: Partial<VideoSettings>;
        }
      ) => {
        const storage = get(storageAtom);
        const { presetId, modelName, settingsOverrides } = payload;

        const targetModel = RENDER_MODELS.find((m) => m.name === modelName);
        if (!targetModel) return;

        const newSettings = {
          ...preservedValuesOnPresetApply(
            targetModel,
            storage.values,
            settingsOverrides
          ),
          mago_engine: modelName
        } as VideoSettings;

        const migratedSources = migrateLegacySources(
          storage.values,
          storage.sources
        );
        const supportedSourceRoles = modelSupportedSourceRoles(targetModel);
        const nextSources = migratedSources.filter((entry) =>
          supportedSourceRoles.has(entry.type)
        );

        set(storageAtom, {
          ...storage,
          selectedModelName: modelName,
          values: newSettings,
          sources: nextSources,
          selectedPreset: { presetId, isPristine: true }
        });
      }
    );

    const applyMaskAsInpaintingInputAtom = atom(
      null,
      (get, set, maskTrackId: string) => {
        const renderStorageAtom = getStorageAtom(
          userId,
          projectId,
          selectedShotId,
          "render"
        );
        const renderStorage = get(renderStorageAtom);

        const inpaintingModel = RENDER_MODELS.find(
          (m) => m.name === VideoEngine.V5_1_0
        );
        if (!inpaintingModel) return;

        const isAlreadyInpainting =
          renderStorage.selectedModelName === VideoEngine.V5_1_0;

        let nextValues: VideoSettings;
        if (isAlreadyInpainting) {
          nextValues = {
            ...renderStorage.values,
            input_mask: maskTrackId,
            mask_prompt: ""
          } as VideoSettings;
        } else {
          const defaults = extractDefaultVideoSettings(
            inpaintingModel
          ) as VideoSettings;
          const preserved = preservedPromptFieldsOnModelSwitch(
            inpaintingModel,
            renderStorage.values
          );
          nextValues = {
            ...defaults,
            ...preserved,
            mago_engine: VideoEngine.V5_1_0,
            input_mask: maskTrackId
          } as VideoSettings;
        }

        const promotedSources = transformSourceImagesKeepingAudio(
          migrateLegacySources(renderStorage.values, renderStorage.sources),
          promoteKeyFrameToReferenceFrame
        );
        const supportedSourceRoles = modelSupportedSourceRoles(inpaintingModel);
        const nextSources = promotedSources.filter((entry) =>
          supportedSourceRoles.has(entry.type)
        );

        set(renderStorageAtom, {
          ...renderStorage,
          selectedModelName: VideoEngine.V5_1_0,
          values: nextValues,
          sources: nextSources,
          selectedPreset: undefined
        });
      }
    );

    return {
      storageAtom,
      selectedModelAtom,
      renderSettingsValuesAtom,
      sourcesAtom,
      sourceImagesAtom,
      updateValueAtom,
      resetToDefaultsAtom,
      loadSettingsAtom,
      selectedPresetAtom,
      applyPresetAtom,
      applyMaskAsInpaintingInputAtom,
      clearMaskAsInpaintingInputAtom
    };
  }, [userId, projectId, selectedShotId, tool]);
}
