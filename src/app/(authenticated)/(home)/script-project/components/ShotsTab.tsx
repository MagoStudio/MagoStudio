import { CloudRenderLockTooltip } from "@app/components/CloudRenderLock/CloudRenderLockTooltip";
import { LaunchComfyOrSetupMagoStudioButton } from "@app/components/ComfyLaunchDialog/LaunchComfyOrSetupMagoStudioButton";
import { useConfirmLocalShotsSetupBeforeRender } from "@app/components/LocalSetupWizard/hooks/useConfirmLocalShotsSetupBeforeRender";
import { useLocalH3StepLoraInstallState } from "@app/components/LocalSetupWizard/hooks/useLocalH3StepLoraInstallState";
import { useLocalShotsReady } from "@app/components/LocalSetupWizard/hooks/useLocalRenderReady";
import { useLocalSheetModelInstallGate } from "@app/components/LocalSetupWizard/hooks/useLocalSheetModelInstallGate";
import type { RequiredLocalInstall } from "@app/components/LocalSetupWizard/requiredLocalInstall";
import { SetupMagoStudioButton } from "@app/components/LocalSetupWizard/SetupMagoStudioButton";
import { Checkbox } from "@components/Checkbox";
import { MainButton } from "@components/MainButton";
import { Text } from "@components/Text";
import { useBulkRendersRunDetailsForRuns } from "@domains/bulkRendersRun/useBulkRendersRunDetailsForRuns";
import { useCloudRenderLockReason } from "@domains/cloud/useCloudRenderLockReason";
import { useCurrentSubscription } from "@domains/payment/useCurrentSubscription";
import { useDoesSubscriptionAllowUnsafe } from "@domains/payment/useDoesSubscriptionAllowUnsafe";
import { useOpenFreePreviewPaywall } from "@domains/payment/useOpenFreePreviewPaywall";
import { isFreeScenePreviewIncludedInSubscription } from "@domains/payment/utils/isFreeScenePreviewIncludedInSubscription";
import { useProject } from "@domains/project/useProject";
import {
  getShotDurationBounds,
  HAPPY_WAN_SHOT_RENDER_ENGINE,
  IS_FREE_SCENE_PREVIEW_OFFERED,
  SCENE_PREVIEW_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import {
  DEFAULT_LOCAL_H3_MODEL,
  DEFAULT_LOCAL_H3_TEXT_ENCODER,
  SKIP_REASON_DROPPED,
  SKIP_REASON_HIDDEN,
  STORYBOARD_IMAGE_SIZE
} from "@domains/scriptProject/constants";
import { isLocalSheetRenderModel } from "@domains/scriptProject/constants";
import { useAddProjectShot } from "@domains/scriptProject/useAddProjectShot";
import { useEditProjectShot } from "@domains/scriptProject/useEditProjectShot";
import { useGenerateProjectShots } from "@domains/scriptProject/useGenerateProjectShots";
import { useGenerateSceneStoryboard } from "@domains/scriptProject/useGenerateSceneStoryboard";
import { useHappyWanPrimeQuality } from "@domains/scriptProject/useHappyWanPrimeQuality";
import { useImageRenderModel } from "@domains/scriptProject/useImageRenderModel";
import { useKeepStoryboardTagsNonBlocking } from "@domains/scriptProject/useKeepStoryboardTagsNonBlocking";
import { useManageSceneStoryboards } from "@domains/scriptProject/useManageSceneStoryboards";
import { usePendingShotHiddenEdits } from "@domains/scriptProject/usePendingShotHiddenEdits";
import { usePinProjectShot } from "@domains/scriptProject/usePinProjectShot";
import { useProjectCut } from "@domains/scriptProject/useProjectCut";
import { useProjectOutputSize } from "@domains/scriptProject/useProjectOutputSize";
import { useProjectShotsDryRun } from "@domains/scriptProject/useProjectShotsDryRun";
import { useRecordShotVersionBaseline } from "@domains/scriptProject/useRecordShotVersionBaseline";
import { useRunmuxSafeMode } from "@domains/scriptProject/useRunmuxSafeMode";
import { useScriptProjectRenderAccess } from "@domains/scriptProject/useScriptProjectRenderAccess";
import { useSheetRenderModel } from "@domains/scriptProject/useSheetRenderModel";
import { useShotRenderEngine } from "@domains/scriptProject/useShotRenderEngine";
import { buildCutShotByTimelineId } from "@domains/scriptProject/utils/buildCutShotByTimelineId";
import { buildScenePreviewOutputSize } from "@domains/scriptProject/utils/buildScenePreviewOutputSize";
import { buildSequentialShotRunOverride } from "@domains/scriptProject/utils/buildSequentialShotRunOverride";
import { buildSheetImageUrlIndex } from "@domains/scriptProject/utils/buildSheetImageUrlIndex";
import { buildShotFrameRange } from "@domains/scriptProject/utils/buildShotFrameRange";
import { buildShotVideoSettings } from "@domains/scriptProject/utils/buildShotVideoSettings";
import { buildStoryboardSheetToken } from "@domains/scriptProject/utils/buildStoryboardSheetToken";
import { buildVersionSettingsRestore } from "@domains/scriptProject/utils/buildVersionSettingsRestore";
import { PausedShotRun } from "@domains/scriptProject/utils/collectPausedShotRuns";
import { countShotsContributingToCut } from "@domains/scriptProject/utils/countShotsContributingToCut";
import { describeSceneStoryboard } from "@domains/scriptProject/utils/describeSceneStoryboard";
import { estimatePausedRunCredits } from "@domains/scriptProject/utils/estimatePausedRunCredits";
import { estimateSheetImageCredits } from "@domains/scriptProject/utils/estimateSheetImageCredits";
import { estimateStaleShotsCredits } from "@domains/scriptProject/utils/estimateStaleShotsCredits";
import { filterCutToActiveScript } from "@domains/scriptProject/utils/filterCutToActiveScript";
import { filterShotsByQuery } from "@domains/scriptProject/utils/filterShotsByQuery";
import { findSequentialBlockedLabelKey } from "@domains/scriptProject/utils/findSequentialBlockedLabelKey";
import { findSequentialPredecessorShot } from "@domains/scriptProject/utils/findSequentialPredecessorShot";
import { formatShotTitle } from "@domains/scriptProject/utils/formatShotTitle";
import { getShotRunRefusalDescriptionKey } from "@domains/scriptProject/utils/getShotRunRefusalDescriptionKey";
import { groupShotsByPausedRunId } from "@domains/scriptProject/utils/groupShotsByPausedRunId";
import { hasCharacterReadyVoice } from "@domains/scriptProject/utils/hasCharacterReadyVoice";
import { haveDialogueVoiceLinksChanged } from "@domains/scriptProject/utils/haveDialogueVoiceLinksChanged";
import { isPreviousListedShotThePredecessor } from "@domains/scriptProject/utils/isPreviousListedShotThePredecessor";
import { isRunmuxSafeModeLockedOnForUser } from "@domains/scriptProject/utils/isRunmuxSafeModeLockedOnForUser";
import { isRunmuxSafeModeToggleAvailableForUser } from "@domains/scriptProject/utils/isRunmuxSafeModeToggleAvailableForUser";
import { isSheetRenderModel } from "@domains/scriptProject/utils/isSheetRenderModel";
import { isShotBlockedForNoReferenceImage } from "@domains/scriptProject/utils/isShotBlockedForNoReferenceImage";
import { isShotDurationOutOfBounds } from "@domains/scriptProject/utils/isShotDurationOutOfBounds";
import { isShotSequentialReferenceIgnored } from "@domains/scriptProject/utils/isShotSequentialReferenceIgnored";
import { linkDialogueSpeakersToConnectedVoices } from "@domains/scriptProject/utils/linkDialogueSpeakersToConnectedVoices";
import { listResolutionIdsSelectableForShotEngine } from "@domains/scriptProject/utils/listResolutionIdsSelectableForShotEngine";
import { listScenesAwaitingStoryboard } from "@domains/scriptProject/utils/listScenesAwaitingStoryboard";
import { listSpeakersWithoutVoice } from "@domains/scriptProject/utils/listSpeakersWithoutVoice";
import { listUntaggedSpeakers } from "@domains/scriptProject/utils/listUntaggedSpeakers";
import { normaliseSearchQuery } from "@domains/scriptProject/utils/normaliseSearchQuery";
import { partitionShotsByDropped } from "@domains/scriptProject/utils/partitionShotsByDropped";
import { partitionSkippedByRenderProgress } from "@domains/scriptProject/utils/partitionSkippedByRenderProgress";
import { STORYBOARD_TAG_CATEGORY } from "@domains/scriptProject/utils/planStoryboardSceneTagChanges";
import { resolveScenePreviewUpToDateTimelineIds } from "@domains/scriptProject/utils/resolveScenePreviewUpToDateTimelineIds";
import { SceneShotDraftEdits } from "@domains/scriptProject/utils/resolveSceneShotDraftEdits";
import { resolveSceneTimelineIdsAwaitingStoryboardReading } from "@domains/scriptProject/utils/resolveSceneTimelineIdsAwaitingStoryboardReading";
import { resolveShotChangedPaths } from "@domains/scriptProject/utils/resolveShotChangedPaths";
import { resolveShotOutputSize } from "@domains/scriptProject/utils/resolveShotOutputSize";
import { resolveUnsavedPromptShotRetry } from "@domains/scriptProject/utils/resolveUnsavedPromptShotRetry";
import { resolveWouldRunShotTimelineIds } from "@domains/scriptProject/utils/resolveWouldRunShotTimelineIds";
import { scrollToShotInContainer } from "@domains/scriptProject/utils/scrollToShotInContainer";
import { Beat } from "@domains/scriptProject/utils/shotCutListTypes";
import { withShotTagRemoved } from "@domains/scriptProject/utils/shotTagCategories";
import { suggestShotHeading } from "@domains/scriptProject/utils/suggestShotHeading";
import { withPendingShotHiddenEdits } from "@domains/scriptProject/utils/withPendingShotHiddenEdits";
import { HappyWanQualitySwitcher } from "@home/components/renderSettingsComponents/HappyWanQualitySwitcher";
import { useLatestRef } from "@hooks/useLatestRef";
import { useIsTeamMember } from "@hooks/userLocalStorage/useIsTeamMember";
import { useSceneTimelineVisibilitySetting } from "@hooks/userLocalStorage/useSceneTimelineVisibilitySetting";
import {
  ProjectState,
  SheetGroup,
  ShotDialogueTurn,
  ShotGenerateResult,
  ShotState
} from "@schemas/scriptProject";
import { useToast } from "@store/useToast";
import { cn } from "@utils";
import { HttpStatusCode, isAxiosError } from "axios";
import { Fragment, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { MINIMAX_H3_SPEEDUPS } from "../../../../../../desktop/shared/minimaxH3Speedups";

import { AddShotDialog } from "./AddShotDialog";
import { EarlierScriptVersionToggle } from "./EarlierScriptVersionToggle";
import { GenerateRunButton } from "./GenerateRunButton";
import { useAutoLinkSceneDialogueToVoices } from "./hooks/useAutoLinkSceneDialogueToVoices";
import { useScenesLayout } from "./hooks/useScenesLayout";
import { LocalH3StepsDropdown } from "./LocalH3StepsDropdown";
import { NothingToGenerateReason } from "./NothingToGenerateReason";
import { ProjectOutputSizeControls } from "./ProjectOutputSizeControls";
import { RunmuxSafeModeCheckbox } from "./RunmuxSafeModeCheckbox";
import { RunmuxSafeModeLockedOnCheckbox } from "./RunmuxSafeModeLockedOnCheckbox";
import { ScenesLayoutSwitcher } from "./ScenesLayoutSwitcher";
import { SceneStoryboardRenderPoller } from "./SceneStoryboardRenderPoller";
import { SequenceTimeline } from "./SequenceTimeline";
import { SheetRenderModelDropdown } from "./SheetRenderModelDropdown";
import { ShotChainButton } from "./ShotChainButton";
import { ShotDragHandle } from "./ShotDragHandle";
import { ShotDropTarget } from "./ShotDropTarget";
import { ShotInsertButton } from "./ShotInsertButton";
import { ShotListRowGap } from "./ShotListRowGap";
import { ShotRenderEngineDropdown } from "./ShotRenderEngineDropdown";
import { SceneRenderDraft, ScenePreviewObstacles, ShotRow } from "./ShotRow";
import { ShotSequentialSettingsDialog } from "./ShotSequentialSettingsDialog";
import { ShotStripGap } from "./ShotStripGap";
import { TabToolbarWithCollapsibleSettings } from "./TabToolbarWithCollapsibleSettings";
import { resolveSceneCardPreviewMiddlePx } from "./utils/resolveSceneCardPreviewMiddlePx";
import { ScenesView } from "./utils/scenesView";

const MINIMAL_MODEL_GROUP_INSTALL: RequiredLocalInstall = {
  kind: "model-group",
  modelGroupId: "minimal"
};

type ShotRenderSettings = {
  outputSize: [number, number];
  videoSettings: ReturnType<typeof buildShotVideoSettings>;
  isScenePreview?: boolean;
};

type Props = {
  projectId: string;
  isRunActive?: boolean;
  tabToolbarContainer?: HTMLElement | null;
  projectState: ProjectState;
  storyboardSheetGroups: SheetGroup[];
  scenesView: ScenesView;
  renderingShotTimelineIds: Set<string>;
  failedShotTimelineIds: Set<string>;
  canRender: boolean;
  pausedShotRuns?: ReadonlyMap<string, PausedShotRun>;
  onRunStarted: (
    planId: string,
    shotTimelineIds: string[],
    followUpPlanIds?: string[]
  ) => void;
};

export const ShotsTab: React.FC<Props> = ({
  projectId,
  projectState,
  isRunActive = false,
  tabToolbarContainer = null,
  storyboardSheetGroups,
  scenesView,
  renderingShotTimelineIds,
  failedShotTimelineIds,
  canRender,
  pausedShotRuns = new Map(),
  onRunStarted
}) => {
  const { t } = useTranslation();
  const { subscription, isLoading: isSubscriptionLoading } =
    useCurrentSubscription();
  const openFreePreviewPaywall = useOpenFreePreviewPaywall();
  const { showToast, showErrorToast } = useToast();
  const [isSceneTimelineShown] = useSceneTimelineVisibilitySetting();
  const { data: project } = useProject(projectId);
  const isLocalProject = project?.origin === "local";
  const {
    outputSize: storedOutputSize,
    setOutputSize,
    shotFrames,
    shotQualityRetries,
    localH3Speedup: savedSpeedup,
    localH3LegacyWorkflow,
    setLocalH3Speedup,
    isSavingOutputSize
  } = useProjectOutputSize(projectId);
  const localH3StepLoraInstallState =
    useLocalH3StepLoraInstallState(isLocalProject);
  const localH3Speedup =
    savedSpeedup ?? localH3StepLoraInstallState.defaultSpeedup;
  const configuredSpeedup = localH3StepLoraInstallState.configuredSpeedup;
  const readinessSelection = savedSpeedup ?? "model_settings";
  const usesConfiguredSpeedup = !savedSpeedup && !!configuredSpeedup;
  const localH3Steps = MINIMAX_H3_SPEEDUPS[localH3Speedup].steps;
  const localReady = useLocalShotsReady(isLocalProject, readinessSelection);
  const { confirmLocalShotsSetupBeforeRender, isConfirmingLocalShotsSetup } =
    useConfirmLocalShotsSetupBeforeRender();
  const localH3VideoSettings = isLocalProject
    ? {
        ...(savedSpeedup && {
          local_h3_speedup: savedSpeedup,
          local_h3_steps: localH3Steps
        }),
        local_h3_legacy_workflow:
          localH3LegacyWorkflow && localH3Speedup !== "pdd_acc_8_step",
        local_h3_text_encoder: DEFAULT_LOCAL_H3_TEXT_ENCODER,
        local_h3_model: DEFAULT_LOCAL_H3_MODEL
      }
    : {};
  const { shotEngine, isSavingShotRenderEngine, setShotRenderEngine } =
    useShotRenderEngine(projectId);
  const {
    isHappyWanPrimeSelected,
    isSavingHappyWanPrimeQuality,
    setHappyWanPrimeSelected
  } = useHappyWanPrimeQuality(projectId);
  const isHappyWanQualityShown = shotEngine === HAPPY_WAN_SHOT_RENDER_ENGINE;
  const isTeamMember = useIsTeamMember();
  const {
    isRunmuxSafeModeEnabled,
    isSavingRunmuxSafeMode,
    setRunmuxSafeModeEnabled
  } = useRunmuxSafeMode(projectId);
  const doesSubscriptionAllowUnsafe = useDoesSubscriptionAllowUnsafe();
  const isRunmuxSafeModeToggleShown = isRunmuxSafeModeToggleAvailableForUser({
    isTeamMember,
    doesSubscriptionAllowUnsafe,
    shotEngine
  });
  const isRunmuxSafeModeLockedOnShown = isRunmuxSafeModeLockedOnForUser({
    isTeamMember,
    doesSubscriptionAllowUnsafe,
    shotEngine
  });
  const isSavingShotsTabProjectSettings =
    isSavingShotRenderEngine ||
    isSavingRunmuxSafeMode ||
    isSavingHappyWanPrimeQuality ||
    isSavingOutputSize;
  const selectableResolutionIds =
    project && !isLocalProject && scenesView === "video"
      ? listResolutionIdsSelectableForShotEngine(shotEngine)
      : undefined;
  const outputSize = selectableResolutionIds
    ? resolveShotOutputSize(storedOutputSize, selectableResolutionIds)
    : storedOutputSize;
  const shotVideoSettings = {
    ...buildShotVideoSettings({
      shotEngine,
      frameRange: buildShotFrameRange(shotFrames),
      maxQualityRetries: shotQualityRetries,
      isHappyWanPrimeSelected
    }),
    ...localH3VideoSettings
  };
  const projectShotRenderSettings = {
    outputSize,
    videoSettings: shotVideoSettings
  };
  const scenePreviewRenderSettings: ShotRenderSettings = {
    outputSize: buildScenePreviewOutputSize(outputSize),
    videoSettings: buildShotVideoSettings({
      shotEngine: SCENE_PREVIEW_SHOT_RENDER_ENGINE,
      frameRange: buildShotFrameRange(shotFrames),
      maxQualityRetries: shotQualityRetries,
      isHappyWanPrimeSelected
    }),
    isScenePreview: true
  };
  const [searchQuery, setSearchQuery] = useState("");
  const shotsContentRef = useRef<HTMLDivElement>(null);
  const scrollToShot = (timelineId: string) => {
    scrollToShotInContainer(shotsContentRef.current, timelineId);
  };
  const shotsWithPendingHiddenEdits = withPendingShotHiddenEdits(
    projectState.shots,
    usePendingShotHiddenEdits(projectId)
  );
  const { shotsInActiveScript, shotsDroppedByRecast } = partitionShotsByDropped(
    shotsWithPendingHiddenEdits
  );
  const [areDroppedShotsShown, setAreDroppedShotsShown] = useState(false);
  const [isSequentialSuspendedForRun, setIsSequentialSuspendedForRun] =
    useState(false);
  const listedShots = areDroppedShotsShown
    ? [...shotsInActiveScript, ...shotsDroppedByRecast]
    : shotsInActiveScript;
  const [shotInsertBeingAdded, setShotInsertBeingAdded] = useState<{
    shotIndex: number | null;
  } | null>(null);
  const [draggedShotTimelineId, setDraggedShotTimelineId] = useState<
    string | null
  >(null);
  const draggedShot = shotsInActiveScript.find(
    (shot) => shot.timeline_id === draggedShotTimelineId
  );
  const [
    shotTimelineIdEditingSequentialSettings,
    setShotTimelineIdEditingSequentialSettings
  ] = useState<string | null>(null);
  const shotEditingSequentialSettings = shotsInActiveScript.find(
    (shot) => shot.timeline_id === shotTimelineIdEditingSequentialSettings
  );
  const predecessorOfShotEditingSequentialSettings =
    shotEditingSequentialSettings &&
    findSequentialPredecessorShot(
      shotEditingSequentialSettings,
      shotsInActiveScript
    );

  const sequentialRunOverride = buildSequentialShotRunOverride({
    shots: shotsInActiveScript,
    isSequentialSuspendedForRun
  });
  const sequentialShotCount = shotsInActiveScript.filter(
    (shot) => shot.sequential?.enabled
  ).length;

  const { data: dryRun, isFetching: isDryRunFetching } = useProjectShotsDryRun(
    projectId,
    outputSize,
    shotVideoSettings,
    sequentialRunOverride,
    canRender
  );
  const { data: cut } = useProjectCut(projectId);
  const { data: hiddenShotsDryRun } = useProjectShotsDryRun(
    projectId,
    outputSize,
    shotVideoSettings,
    sequentialRunOverride,
    canRender && shotsInActiveScript.some((shot) => shot.hidden),
    shotsInActiveScript.map((shot) => shot.timeline_id)
  );
  const staleHiddenShotTimelineIds = new Set(
    resolveWouldRunShotTimelineIds(hiddenShotsDryRun, shotsInActiveScript)
  );
  const pricedPausedRuns =
    project && !isLocalProject
      ? pausedShotRuns
      : new Map<string, PausedShotRun>();
  const pausedRunIds = [
    ...new Set(
      [...pricedPausedRuns.values()].map(({ pausedRun }) => pausedRun.id)
    )
  ];
  const pausedRunDetails = useBulkRendersRunDetailsForRuns(pausedRunIds);
  const pausedRunDetailById = new Map(
    pausedRunIds.map((pausedRunId, pausedRunIndex) => [
      pausedRunId,
      pausedRunDetails[pausedRunIndex]
    ])
  );
  useRecordShotVersionBaseline(projectId);
  const { mutate: generateShots, isPending: isGeneratingShots } =
    useGenerateProjectShots({
      onSuccess: (result) => trackRunOrExplainRefusal(result),
      onError: (error) => explainGenerateError(error)
    });

  const {
    mutate: editShot,
    mutateAsync: editShotAsync,
    isPending: isEditingShot,
    variables: editingShotRequest
  } = useEditProjectShot();
  const { mutate: pinShot, isPending: isPinningShot } = usePinProjectShot();
  const { mutate: addShot, isPending: isAddingShot } = useAddProjectShot();
  const { scenesLayout, setScenesLayout } = useScenesLayout(scenesView);
  const isVideoViewSelected = scenesView === "video";
  const isStoryboardViewSelected = scenesView === "storyboard";
  const isListLayout = scenesLayout === "list";
  const sceneCardPreviewMiddlePx = resolveSceneCardPreviewMiddlePx(
    isStoryboardViewSelected
      ? [STORYBOARD_IMAGE_SIZE.width, STORYBOARD_IMAGE_SIZE.height]
      : outputSize
  );
  const latestShotsRef = useLatestRef(projectState.shots);

  const { sheetRenderModel } = useSheetRenderModel(projectId);
  const { markSceneAwaitingStoryboard } = useKeepStoryboardTagsNonBlocking({
    projectId,
    scenes: projectState.shots,
    storyboardSheetGroups
  });

  const {
    generateSceneStoryboard: generateSceneStoryboardFromSheets,
    canGenerateSceneStoryboards: canGenerateSceneStoryboardsFromSheets,
    isSubmittingSceneStoryboard: isSubmittingSceneStoryboardFromSheets
  } = useGenerateSceneStoryboard({
    renderModel: isSheetRenderModel(sheetRenderModel)
      ? sheetRenderModel
      : "gpt_image_2_5_azure_t2i",
    projectId,
    sheetsTimelineId: projectState.sheets_timeline_id,
    projectOutputSize: storedOutputSize,
    sheetGroups: projectState.keys,
    storyboardSheetGroups,
    onStoryboardRenderAccepted: markSceneAwaitingStoryboard
  });
  const storyboardModel = useImageRenderModel(
    projectId,
    "storyboard_render_model"
  );
  const isStoryboardRenderedLocally =
    isLocalProject && isLocalSheetRenderModel(storyboardModel.renderModel);
  const isStoryboardModelInstalled =
    !isStoryboardRenderedLocally ||
    storyboardModel.installedLocalModels.some(
      (model) => model === storyboardModel.renderModel
    );
  const storyboardModelOptions = [
    ...new Set([
      ...storyboardModel.installedLocalModels,
      ...(isLocalSheetRenderModel(storyboardModel.renderModel)
        ? [storyboardModel.renderModel]
        : [])
    ])
  ];
  const canRenderStoryboards = useScriptProjectRenderAccess(
    projectId,
    storyboardModel.renderModel
  );
  const storyboardInstall = useLocalSheetModelInstallGate({
    sheetRenderModel: storyboardModel.renderModel,
    isLocalProject
  });
  const sceneStoryboards = useManageSceneStoryboards(
    projectId,
    storyboardModel.renderModel
  );
  const isSubmittingSceneStoryboard = (sceneTimelineId: string) =>
    sceneStoryboards.isSubmittingSceneStoryboard(sceneTimelineId) ||
    isSubmittingSceneStoryboardFromSheets(sceneTimelineId);
  const isLocalStoryboardRenderLocked =
    isLocalProject &&
    (!storyboardInstall.isLocalSheetModelInstalled ||
      !isStoryboardModelInstalled);
  const canGenerateStoryboardForScene = (scene: ShotState) =>
    (!isLocalProject ||
      (canRenderStoryboards && !isLocalStoryboardRenderLocked)) &&
    (!!scene.storyboard || canGenerateSceneStoryboardsFromSheets);
  const resolveStoryboardCreditsForScene = (scene: ShotState) =>
    scene.storyboard?.credits_per_render ??
    (isLocalProject && isSheetRenderModel(storyboardModel.renderModel)
      ? estimateSheetImageCredits(storyboardModel.renderModel, storedOutputSize)
      : 0);
  const generateStoryboardForScene = async ({
    scene,
    storyboardBeats,
    unsavedSceneShotEdits = {}
  }: {
    scene: ShotState;
    storyboardBeats: Beat[];
    unsavedSceneShotEdits?: SceneShotDraftEdits;
  }) => {
    const hasUnsavedSceneShotEdits =
      Object.keys(unsavedSceneShotEdits).length > 0;
    if (hasUnsavedSceneShotEdits) {
      try {
        await editShotAsync({
          projectId,
          timelineId: scene.timeline_id,
          ...unsavedSceneShotEdits
        });
      } catch {
        return;
      }
    }
    if (scene.storyboard) {
      await sceneStoryboards.generateSceneStoryboard(scene.timeline_id);
      return;
    }
    generateSceneStoryboardFromSheets({ shot: scene, storyboardBeats });
  };
  const changeStoryboardVideoUseForScene = (
    scene: ShotState,
    isUsedInVideoRenders: boolean
  ) => {
    if (scene.storyboard) {
      sceneStoryboards.setSceneStoryboardUsedInVideoRenders(
        scene.timeline_id,
        isUsedInVideoRenders
      );
      return;
    }
    if (!isUsedInVideoRenders) detachStoryboardFromScene(scene);
  };
  const generatingSceneStoryboardClipIds = shotsInActiveScript.flatMap(
    (scene) =>
      scene.storyboard?.status === "generating" &&
      scene.storyboard.generating_clip_id
        ? [scene.storyboard.generating_clip_id]
        : []
  );
  const scenesAwaitingStoryboard = listScenesAwaitingStoryboard({
    scenes: shotsInActiveScript,
    storyboardSheetGroups
  });
  const isNoSceneAwaitingStoryboard =
    shotsInActiveScript.length > 0 && scenesAwaitingStoryboard.length === 0;
  const scenesAwaitingStoryboardCredits = scenesAwaitingStoryboard.reduce(
    (totalCredits, { scene }) =>
      totalCredits + resolveStoryboardCreditsForScene(scene),
    0
  );
  const isAnySceneStoryboardSubmitting = shotsInActiveScript.some((scene) =>
    isSubmittingSceneStoryboard(scene.timeline_id)
  );

  const detachStoryboardFromScene = (shot: ShotState) => {
    const storyboardSheetToken = buildStoryboardSheetToken(shot.timeline_id);
    editShot({
      projectId,
      timelineId: shot.timeline_id,
      tags: withShotTagRemoved(
        shot.tags,
        STORYBOARD_TAG_CATEGORY,
        storyboardSheetToken
      )
    });
  };

  const isCharacterVoiceAvailableForProject = !isLocalProject;
  const characterLooks = isCharacterVoiceAvailableForProject
    ? projectState.keys.filter(
        (sheetGroup) => sheetGroup.kind === "character" && sheetGroup.enabled
      )
    : [];
  const voicedCharacterTokens = new Set(
    characterLooks.filter(hasCharacterReadyVoice).map((look) => look.token)
  );
  const linkSceneDialogueToVoices = (
    dialogue: ShotDialogueTurn[],
    tags: ShotState["tags"]
  ) =>
    linkDialogueSpeakersToConnectedVoices({
      dialogue,
      connectedCharacterTokens: new Set(tags.characters),
      characterLooks
    });
  useAutoLinkSceneDialogueToVoices({
    scenes: projectState.shots,
    renderingSceneTimelineIds: renderingShotTimelineIds,
    isLinkingReady: characterLooks.length > 0,
    linkSceneDialogueToVoices,
    saveLinkedSceneDialogue: (scene, linkedDialogue, onSaveFailed) => {
      void editShotAsync({
        projectId,
        timelineId: scene.timeline_id,
        dialogue: linkedDialogue
      }).catch(onSaveFailed);
    }
  });
  const generateShotFromSavedPrompt = async (
    shot: ShotState,
    draft: SceneRenderDraft,
    shotRenderSettings: ShotRenderSettings
  ) => {
    const linkedDialogue = linkSceneDialogueToVoices(draft.dialogue, shot.tags);
    const hasUnsavedDialogue =
      draft.hasUnsavedDialogue ||
      haveDialogueVoiceLinksChanged(shot.dialogue ?? [], linkedDialogue);
    const hasUnsavedSceneLength = draft.durationSeconds !== undefined;
    if (draft.hasUnsavedPrompt || hasUnsavedDialogue || hasUnsavedSceneLength) {
      try {
        await editShotAsync({
          projectId,
          timelineId: shot.timeline_id,
          ...(draft.hasUnsavedPrompt ? { videoPrompt: draft.videoPrompt } : {}),
          ...(hasUnsavedDialogue ? { dialogue: linkedDialogue } : {}),
          ...(draft.durationSeconds !== undefined
            ? { durationSeconds: draft.durationSeconds }
            : {})
        });
      } catch {
        showErrorToast({
          message: t(
            "script_project.shot_run_refused_unsaved_prompt.description"
          ),
          onRetry: () => {
            const retry = resolveUnsavedPromptShotRetry({
              failedShot: shot,
              failedDraft: draft,
              latestShot: latestShotsRef.current.find(
                (candidateShot) =>
                  candidateShot.timeline_id === shot.timeline_id
              )
            });
            void generateShotFromSavedPrompt(
              retry.shot,
              { ...draft, ...retry.draft },
              shotRenderSettings
            );
          }
        });
        return;
      }
    }

    generateShotsWithSettings({
      ...shotRenderSettings,
      timelineIds: [shot.timeline_id]
    });
  };

  const imageUrlsByAssetId = buildSheetImageUrlIndex(projectState.keys);
  const groupsByAssetId = new Map(
    projectState.keys.flatMap((group) =>
      group.images.map(
        (image) =>
          [image.asset_id, { token: group.token, kind: group.kind }] as const
      )
    )
  );

  const changedShotTimelineIds = new Set(
    resolveWouldRunShotTimelineIds(dryRun, shotsInActiveScript)
  );
  const staleShotTimelineIds = new Set(
    [...changedShotTimelineIds].filter(
      (timelineId) => !pausedShotRuns.has(timelineId)
    )
  );
  const isChangedShotOwnedByPausedRun =
    changedShotTimelineIds.size > staleShotTimelineIds.size;
  const sceneTimelineIdsAwaitingStoryboardReading =
    resolveSceneTimelineIdsAwaitingStoryboardReading(
      dryRun,
      shotsInActiveScript
    );
  const staleShotCount = staleShotTimelineIds.size;
  const isScenePreviewDryRunWanted =
    IS_FREE_SCENE_PREVIEW_OFFERED &&
    project?.origin === "cloud" &&
    staleShotCount > 0;
  const { data: scenePreviewDryRun, isPending: isScenePreviewDryRunPending } =
    useProjectShotsDryRun(
      projectId,
      scenePreviewRenderSettings.outputSize,
      scenePreviewRenderSettings.videoSettings,
      undefined,
      isScenePreviewDryRunWanted,
      undefined,
      true
    );
  const isScenePreviewDryRunAwaitingFirstAnswer =
    isScenePreviewDryRunWanted && isScenePreviewDryRunPending;
  const scenePreviewUpToDateTimelineIds = isScenePreviewDryRunWanted
    ? resolveScenePreviewUpToDateTimelineIds(
        scenePreviewDryRun,
        shotsInActiveScript
      )
    : new Set<string>();
  const staleShotsNeedingScenePreview = shotsInActiveScript.filter(
    (shot) =>
      staleShotTimelineIds.has(shot.timeline_id) &&
      !scenePreviewUpToDateTimelineIds.has(shot.timeline_id)
  );
  const isEveryStaleShotScenePreviewUpToDate =
    staleShotCount > 0 && staleShotsNeedingScenePreview.length === 0;
  const wouldRevoiceTimelineIds = new Set(
    dryRun?.would_revoice_timeline_ids ?? []
  );
  const revoiceTimelineIds = new Set(
    isLocalProject ? [] : (dryRun?.would_revoice_timeline_ids ?? [])
  );
  const isEverySceneUpToDate =
    !!dryRun && shotsInActiveScript.length > 0 && staleShotCount === 0;
  const hasOutOfBoundsStaleShot = shotsInActiveScript.some(
    (shot) =>
      staleShotTimelineIds.has(shot.timeline_id) &&
      isShotDurationOutOfBounds(shot, shotFrames, shotEngine)
  );
  const staleShotTimelineIdsInsidePreviewRange = staleShotsNeedingScenePreview
    .filter(
      (shot) =>
        !isShotDurationOutOfBounds(
          shot,
          shotFrames,
          SCENE_PREVIEW_SHOT_RENDER_ENGINE
        )
    )
    .map((shot) => shot.timeline_id);
  const scenePreviewLengthRange = getShotDurationBounds(
    SCENE_PREVIEW_SHOT_RENDER_ENGINE
  );
  const staleShotCredits = estimateStaleShotsCredits({
    staleShots: shotsInActiveScript.filter((shot) =>
      staleShotTimelineIds.has(shot.timeline_id)
    ),
    shotEngine,
    outputSize,
    projectShotFrames: shotFrames,
    attemptsPerShot: shotQualityRetries + 1,
    sheetGroups: projectState.keys,
    isHappyWanPrimeSelected
  });
  const estimatedCreditsToFinishByPausedRunId = new Map(
    [...groupShotsByPausedRunId(projectState.shots, pricedPausedRuns)].map(
      ([pausedRunId, pausedShots]) => [
        pausedRunId,
        estimatePausedRunCredits({
          pausedShotTimelineIds: pausedShots.map((shot) => shot.timeline_id),
          pausedRunInputData: pausedRunDetailById.get(pausedRunId)?.input_data,
          sheetGroups: projectState.keys
        }) ??
          estimateStaleShotsCredits({
            staleShots: pausedShots,
            shotEngine,
            outputSize,
            projectShotFrames: shotFrames,
            attemptsPerShot: shotQualityRetries + 1,
            sheetGroups: projectState.keys,
            isHappyWanPrimeSelected
          })
      ]
    )
  );
  const blockedShotCount = (dryRun?.blocked ?? []).length;
  const skippedShotsInActiveScript = (dryRun?.skipped ?? []).filter(
    (entry) =>
      entry.reason !== SKIP_REASON_DROPPED &&
      entry.reason !== SKIP_REASON_HIDDEN
  );
  const { skippedAsUnchangedEntries, skippedAsRenderInProgressEntries } =
    partitionSkippedByRenderProgress(skippedShotsInActiveScript);
  const unchangedShotCount = skippedAsUnchangedEntries.length;
  const renderInProgressShotCount = skippedAsRenderInProgressEntries.length;
  const cutShotByTimelineId = buildCutShotByTimelineId(cut);
  const { cutShotsInActiveScript } = filterCutToActiveScript(
    cut,
    shotsDroppedByRecast
  );
  const shotsInCutCount = countShotsContributingToCut(cutShotsInActiveScript);

  const matchingShots = filterShotsByQuery(
    listedShots,
    projectState.keys,
    searchQuery
  );
  const isSearching = normaliseSearchQuery(searchQuery).length > 0;
  const isFreeScenePreviewIncludedInCurrentSubscription =
    isFreeScenePreviewIncludedInSubscription(subscription);
  const isFreeScenePreviewLockedBehindSubscription =
    !isSubscriptionLoading && !isFreeScenePreviewIncludedInCurrentSubscription;
  const isGenerateShotsButtonDisabled =
    (staleShotCount === 0 && revoiceTimelineIds.size === 0) ||
    isGeneratingShots ||
    hasOutOfBoundsStaleShot;
  const isGenerateShotsPriceLoading =
    isDryRunFetching || isSavingShotRenderEngine || isSavingOutputSize;
  const lastListedShotInActiveScript = matchingShots.findLast(
    (shot) => !shot.dropped
  );

  const trackRunOrExplainRefusal = (result: ShotGenerateResult) => {
    if (result.plan_id) {
      onRunStarted(result.plan_id, [
        ...resolveWouldRunShotTimelineIds(result, shotsInActiveScript),
        ...result.revoiced.map((entry) => entry.timeline_id)
      ]);
      return;
    }

    const refusalDescriptionKey = getShotRunRefusalDescriptionKey(result);
    if (refusalDescriptionKey) {
      showErrorToast({ message: t(refusalDescriptionKey) });
    }
  };

  const runFreeScenePreview = (startScenePreview: () => void) => {
    if (isFreeScenePreviewLockedBehindSubscription) {
      openFreePreviewPaywall();
      return;
    }
    if (!isFreeScenePreviewIncludedInCurrentSubscription) return;
    startScenePreview();
  };

  const explainScenePreviewObstacle = (messageKey: string) =>
    showToast({ message: t(messageKey, scenePreviewLengthRange) });

  const previewStaleShots = () => {
    if (staleShotCount === 0) {
      explainScenePreviewObstacle(
        "script_project.preview_shots_button.only_voices_changed"
      );
      return;
    }
    const skippedSceneMessages: string[] = [];
    if (revoiceTimelineIds.size > 0) {
      skippedSceneMessages.push(
        t("script_project.preview_shots_button.voice_only_scenes_skipped")
      );
    }
    const previewableSceneCount = staleShotTimelineIdsInsidePreviewRange.length;
    if (previewableSceneCount < staleShotsNeedingScenePreview.length) {
      skippedSceneMessages.push(
        t(
          previewableSceneCount === 0
            ? "script_project.preview_shots_button.no_scene_inside_preview_length"
            : "script_project.preview_shots_button.scenes_outside_preview_length",
          scenePreviewLengthRange
        )
      );
    }
    if (skippedSceneMessages.length > 0) {
      showToast({ message: skippedSceneMessages.join(" ") });
    }
    if (previewableSceneCount === 0) return;
    generateShotsWithSettings({
      ...scenePreviewRenderSettings,
      timelineIds: staleShotTimelineIdsInsidePreviewRange
    });
  };

  const previewScene = (
    shot: ShotState,
    draft: SceneRenderDraft,
    {
      isOnlyRegeneratingVoices,
      isSceneLengthOutsidePreviewRange
    }: ScenePreviewObstacles
  ) => {
    if (isOnlyRegeneratingVoices) {
      explainScenePreviewObstacle(
        "script_project.preview_shots_button.only_voices_changed"
      );
      return;
    }
    if (isSceneLengthOutsidePreviewRange) {
      explainScenePreviewObstacle(
        "script_project.preview_shots_button.scene_outside_preview_length"
      );
      return;
    }
    void generateShotFromSavedPrompt(shot, draft, scenePreviewRenderSettings);
  };

  const generateShotsWithSettings = (
    shotRenderSettings: ShotRenderSettings & { timelineIds?: string[] }
  ) =>
    generateShots({
      projectId,
      isDryRun: false,
      sequential: sequentialRunOverride,
      ...shotRenderSettings
    });

  const explainGenerateError = (error: unknown) => {
    const wereNewVoicesRefusedForLackOfCredits =
      isAxiosError(error) &&
      error.response?.status === HttpStatusCode.PaymentRequired;
    if (wereNewVoicesRefusedForLackOfCredits) {
      showErrorToast({
        message: t(
          "script_project.regenerate_voices_insufficient_credits.description"
        )
      });
    }
  };

  const generateStaleShotsOnceSetupIsConfirmed = async () => {
    if (
      isLocalProject &&
      !(await confirmLocalShotsSetupBeforeRender(readinessSelection))
    )
      return;
    generateShotsWithSettings({
      ...projectShotRenderSettings,
      timelineIds: isChangedShotOwnedByPausedRun
        ? [...staleShotTimelineIds]
        : undefined
    });
  };
  const areShotsTabProjectSettingsLocked =
    !project ||
    isRunActive ||
    renderingShotTimelineIds.size > 0 ||
    renderInProgressShotCount > 0 ||
    isGeneratingShots ||
    isSavingShotsTabProjectSettings;
  const shotsCloudRenderLockReason = useCloudRenderLockReason({
    isRenderedInMagoCloud: !!project && !isLocalProject
  });
  const storyboardsCloudRenderLockReason = useCloudRenderLockReason({
    isRenderedInMagoCloud: !!project && !isStoryboardRenderedLocally
  });
  const generateShotsButton = (
    <>
      <CloudRenderLockTooltip
        cloudRenderLockReason={shotsCloudRenderLockReason}
        placement="bottom"
      >
        <GenerateRunButton
          label={t("script_project.generate_shots_button.label")}
          countLabel={t("script_project.generate_shots_button.count", {
            count: staleShotCount
          })}
          cost={
            !project
              ? null
              : isLocalProject
                ? { kind: "local" }
                : { kind: "credits", amount: staleShotCredits }
          }
          isDisabled={
            !!shotsCloudRenderLockReason ||
            !canRender ||
            (staleShotCount === 0 && revoiceTimelineIds.size === 0) ||
            isGeneratingShots ||
            isConfirmingLocalShotsSetup ||
            isSavingShotsTabProjectSettings ||
            hasOutOfBoundsStaleShot ||
            !localReady
          }
          isPending={isGeneratingShots || isConfirmingLocalShotsSetup}
          isPriceLoading={isDryRunFetching || isSavingShotsTabProjectSettings}
          onPress={() => void generateStaleShotsOnceSetupIsConfirmed()}
          testId="script-project-generate-shots"
        />
      </CloudRenderLockTooltip>
      {IS_FREE_SCENE_PREVIEW_OFFERED && project?.origin === "cloud" && (
        <MainButton
          size="md"
          colorScheme="secondary"
          isDisabled={
            !!shotsCloudRenderLockReason ||
            isGenerateShotsButtonDisabled ||
            isScenePreviewDryRunAwaitingFirstAnswer ||
            isEveryStaleShotScenePreviewUpToDate
          }
          onPress={() => runFreeScenePreview(previewStaleShots)}
          data-testid="script-project-preview-shots"
        >
          {t("script_project.preview_shots_button.label")}
        </MainButton>
      )}
    </>
  );

  const generateStoryboardsButton = (
    <CloudRenderLockTooltip
      cloudRenderLockReason={storyboardsCloudRenderLockReason}
      placement="bottom"
    >
      <GenerateRunButton
        label={t("script_project.generate_storyboards_button.label")}
        countLabel={t("script_project.generate_storyboards_button.count", {
          count: scenesAwaitingStoryboard.length
        })}
        cost={
          isStoryboardRenderedLocally
            ? { kind: "local" }
            : {
                kind: "credits",
                amount: scenesAwaitingStoryboardCredits
              }
        }
        isDisabled={
          !!storyboardsCloudRenderLockReason ||
          scenesAwaitingStoryboard.length === 0 ||
          !scenesAwaitingStoryboard.every(({ scene }) =>
            canGenerateStoryboardForScene(scene)
          ) ||
          isAnySceneStoryboardSubmitting ||
          isEditingShot
        }
        isPending={isAnySceneStoryboardSubmitting}
        onPress={() =>
          scenesAwaitingStoryboard.forEach(
            ({ scene, storyboardBeats }) =>
              void generateStoryboardForScene({ scene, storyboardBeats })
          )
        }
        testId="script-project-generate-storyboards"
      />
    </CloudRenderLockTooltip>
  );

  const scenesLayoutSwitcher = listedShots.length > 0 && (
    <ScenesLayoutSwitcher
      scenesLayout={scenesLayout}
      onScenesLayoutChange={setScenesLayout}
    />
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      {generatingSceneStoryboardClipIds.map((generatingClipId) => (
        <SceneStoryboardRenderPoller
          key={generatingClipId}
          generatingClipId={generatingClipId}
        />
      ))}
      {shotInsertBeingAdded && (
        <AddShotDialog
          suggestedHeading={suggestShotHeading(
            shotsInActiveScript,
            shotInsertBeingAdded.shotIndex
          )}
          shotIndex={shotInsertBeingAdded.shotIndex}
          sheetGroups={projectState.keys}
          imageUrlsByAssetId={imageUrlsByAssetId}
          isBusy={isAddingShot}
          onClose={() => setShotInsertBeingAdded(null)}
          onAdd={(newShot) =>
            addShot(
              { projectId, ...newShot },
              { onSuccess: () => setShotInsertBeingAdded(null) }
            )
          }
        />
      )}
      {shotEditingSequentialSettings &&
        predecessorOfShotEditingSequentialSettings && (
          <ShotSequentialSettingsDialog
            shot={shotEditingSequentialSettings}
            predecessorShot={predecessorOfShotEditingSequentialSettings}
            shotEngine={shotEngine}
            sequentialPromptDefaults={projectState.sequential_prompt_defaults}
            isDisabled={
              isEditingShot ||
              renderingShotTimelineIds.has(
                shotEditingSequentialSettings.timeline_id
              ) ||
              pausedShotRuns.has(shotEditingSequentialSettings.timeline_id)
            }
            onSaveSequential={(sequential) =>
              editShot({
                projectId,
                timelineId: shotEditingSequentialSettings.timeline_id,
                sequential
              })
            }
            onClose={() => setShotTimelineIdEditingSequentialSettings(null)}
            testIdSuffix={
              shotEditingSequentialSettings.sequence_id ??
              shotEditingSequentialSettings.timeline_id
            }
          />
        )}
      {isStoryboardViewSelected && (
        <div className="flex items-center gap-3 border-b border-element-primary px-6 py-3">
          {scenesLayoutSwitcher}
          <div className="flex flex-1 items-center justify-end gap-3">
            {isLocalProject && (
              <SheetRenderModelDropdown
                sheetRenderModel={storyboardModel.renderModel}
                isDisabled={storyboardModel.isSavingRenderModel}
                onChange={storyboardModel.setRenderModel}
                isLocalProject
                includeCloudModels={storyboardModel.canUseCloudModels}
                localModels={storyboardModelOptions}
                label={t("script_project.storyboard_render_model_input.label")}
                testId="script-project-storyboard-render-model"
              />
            )}
            <NothingToGenerateReason
              reason={
                isNoSceneAwaitingStoryboard
                  ? t(
                      "script_project.toolbar_nothing_to_generate.noSceneAwaitingStoryboard"
                    )
                  : undefined
              }
              isPending={isAnySceneStoryboardSubmitting}
              testId="script-project-generate-storyboards"
            />
            {isLocalStoryboardRenderLocked ? (
              <SetupMagoStudioButton
                requiredLocalInstall={storyboardInstall.requiredLocalInstall}
                lockedRenderButton={generateStoryboardsButton}
              />
            ) : (
              generateStoryboardsButton
            )}
          </div>
        </div>
      )}
      {isVideoViewSelected && (
        <TabToolbarWithCollapsibleSettings
          container={tabToolbarContainer}
          settingsAriaLabel={t(
            "script_project.scenes_settings_button.ariaLabel"
          )}
          settingsTestId="script-project-scenes-settings"
          settings={
            <>
              {scenesLayoutSwitcher}
              {isLocalProject && (
                <LocalH3StepsDropdown
                  steps={
                    usesConfiguredSpeedup ? "model_settings" : localH3Speedup
                  }
                  configuredFilename={configuredSpeedup?.filename}
                  isDisabled={areShotsTabProjectSettingsLocked}
                  isStepLoraInstalled={
                    localH3StepLoraInstallState.isStepLoraInstalled
                  }
                  onChange={setLocalH3Speedup}
                />
              )}
              {project && !isLocalProject && (
                <>
                  <ShotRenderEngineDropdown
                    shotEngine={shotEngine}
                    isDisabled={areShotsTabProjectSettingsLocked}
                    onChange={setShotRenderEngine}
                    testId="script-project-shot-engine"
                  />
                  {isRunmuxSafeModeToggleShown && (
                    <RunmuxSafeModeCheckbox
                      isRunmuxSafeModeEnabled={isRunmuxSafeModeEnabled}
                      isDisabled={areShotsTabProjectSettingsLocked}
                      onChange={setRunmuxSafeModeEnabled}
                    />
                  )}
                  {isRunmuxSafeModeLockedOnShown && (
                    <RunmuxSafeModeLockedOnCheckbox
                      isDisabled={areShotsTabProjectSettingsLocked}
                    />
                  )}
                </>
              )}
              {isHappyWanQualityShown && (
                <HappyWanQualitySwitcher
                  key="happyWanPrime"
                  name="happy-wan-prime"
                  label={t("script_project.happy_wan_quality_input.label")}
                  ariaLabel={t("script_project.happy_wan_quality_input.label")}
                  labelCaption=""
                  tooltip=""
                  value={isHappyWanPrimeSelected}
                  isDisabled={areShotsTabProjectSettingsLocked}
                  defaultValue={false}
                  setValue={(nextIsHappyWanPrimeSelected) =>
                    setHappyWanPrimeSelected(
                      nextIsHappyWanPrimeSelected ?? false
                    )
                  }
                />
              )}
              <ProjectOutputSizeControls
                outputSize={outputSize}
                isAspectRatioHidden
                selectableResolutionIds={selectableResolutionIds}
                isDisabled={areShotsTabProjectSettingsLocked}
                onChange={setOutputSize}
              />
              {cutShotsInActiveScript.length > 0 && (
                <Text variant="xs" color="glyph-secondary">
                  {t("script_project.cut_membership_count.label", {
                    count: shotsInCutCount,
                    total: cutShotsInActiveScript.length
                  })}
                </Text>
              )}
              {blockedShotCount > 0 && (
                <Text variant="xs" color="glyph-error">
                  {t("script_project.dry_run_blocked.label", {
                    count: blockedShotCount
                  })}
                </Text>
              )}
              {renderInProgressShotCount > 0 && (
                <Text variant="xs" color="glyph-tertiary">
                  {t("script_project.dry_run_render_in_progress.label", {
                    count: renderInProgressShotCount
                  })}
                </Text>
              )}
              {unchangedShotCount > 0 && (
                <Text variant="xs" color="glyph-tertiary">
                  {t("script_project.dry_run_skipped.label", {
                    count: unchangedShotCount
                  })}
                </Text>
              )}
              {sequentialShotCount > 0 && (
                <Checkbox
                  inputId="script-project-suspend-sequential"
                  isChecked={isSequentialSuspendedForRun}
                  disabled={areShotsTabProjectSettingsLocked}
                  onChange={() =>
                    setIsSequentialSuspendedForRun(!isSequentialSuspendedForRun)
                  }
                  label={t("script_project.suspend_sequential_for_run.label", {
                    count: sequentialShotCount
                  })}
                />
              )}
            </>
          }
          actions={
            <>
              <NothingToGenerateReason
                reason={
                  isEverySceneUpToDate
                    ? t("script_project.toolbar_nothing_to_generate.noChanges")
                    : undefined
                }
                isPending={isGeneratingShots}
                isPriceLoading={
                  isDryRunFetching || isSavingShotsTabProjectSettings
                }
                testId="script-project-generate-shots"
              />
              {!localReady ? (
                <LaunchComfyOrSetupMagoStudioButton
                  setupMessage={t(
                    "localSetup.localRenderBlocked.setupUnfinished"
                  )}
                  requiredLocalInstall={MINIMAL_MODEL_GROUP_INSTALL}
                  lockedRenderButton={generateShotsButton}
                />
              ) : (
                generateShotsButton
              )}
            </>
          }
        />
      )}

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
        <div className="px-6 pt-3 empty:hidden">
          <EarlierScriptVersionToggle
            hiddenCount={shotsDroppedByRecast.length}
            areHiddenItemsShown={areDroppedShotsShown}
            onToggle={() => setAreDroppedShotsShown(!areDroppedShotsShown)}
            inputId="script-project-toggle-earlier-shots"
            testId="script-project-toggle-earlier-shots"
          />
        </div>
        {matchingShots.length === 0 ? (
          <Text variant="sm" color="glyph-tertiary" className="p-6">
            {isSearching
              ? t("script_project.no_search_results.label", {
                  query: searchQuery.trim()
                })
              : t("script_project.empty_state.label")}
          </Text>
        ) : (
          <>
            {isSceneTimelineShown && (
              <SequenceTimeline
                projectId={projectId}
                shots={matchingShots}
                cutShots={cut?.shots ?? []}
                isLocalProject={isLocalProject}
                renderingShotTimelineIds={renderingShotTimelineIds}
                changedShotTimelineIds={staleShotTimelineIds}
                onSelect={scrollToShot}
              />
            )}
            <div
              ref={shotsContentRef}
              className={cn(
                "flex min-h-0 flex-1 px-4 pb-2 scrollbar-custom",
                isListLayout
                  ? "flex-col gap-1.5 overflow-y-auto pt-0.5"
                  : "items-start gap-1.5 overflow-x-auto"
              )}
              data-testid="script-project-shots-strip"
            >
              {matchingShots.map((shot, listedIndex) => {
                const predecessorShot = findSequentialPredecessorShot(
                  shot,
                  shotsInActiveScript
                );
                const isChainButtonShown =
                  isVideoViewSelected &&
                  !shot.dropped &&
                  isPreviousListedShotThePredecessor({
                    previousListedShot: matchingShots[listedIndex - 1],
                    predecessorShot
                  });
                const shotTestIdSuffix = shot.sequence_id ?? shot.timeline_id;
                const isLastListedShotInActiveScript =
                  shot.timeline_id ===
                  lastListedShotInActiveScript?.timeline_id;
                const isShotAcceptingDroppedShot =
                  !!draggedShot &&
                  !shot.dropped &&
                  draggedShot.timeline_id !== shot.timeline_id;

                const insertBeforeShotControls = (
                  <>
                    <ShotInsertButton
                      isDisabled={isAddingShot}
                      onPress={() =>
                        setShotInsertBeingAdded({
                          shotIndex: shot.shot_index
                        })
                      }
                      testId={`shot-insert-before-${shotTestIdSuffix}`}
                    />
                    {isChainButtonShown && (
                      <ShotChainButton
                        isChainedToPreviousShot={
                          shot.sequential?.enabled ?? false
                        }
                        onPress={() =>
                          setShotTimelineIdEditingSequentialSettings(
                            shot.timeline_id
                          )
                        }
                        testId={`shot-chain-button-${shotTestIdSuffix}`}
                      />
                    )}
                  </>
                );

                return (
                  <Fragment key={shot.timeline_id}>
                    {!shot.dropped &&
                      (isListLayout ? (
                        <ShotListRowGap
                          placement={
                            listedIndex === 0 ? "insideNextShot" : "between"
                          }
                        >
                          {insertBeforeShotControls}
                        </ShotListRowGap>
                      ) : (
                        <ShotStripGap
                          controlsMiddleTopPx={sceneCardPreviewMiddlePx}
                          placement={
                            listedIndex === 0 ? "insideNextShot" : "between"
                          }
                        >
                          {insertBeforeShotControls}
                        </ShotStripGap>
                      ))}
                    <ShotDropTarget
                      isDropAccepted={isShotAcceptingDroppedShot}
                      isDroppedShotPlacedAfter={
                        !!draggedShot &&
                        draggedShot.shot_index < shot.shot_index
                      }
                      onDropShot={(droppedShotTimelineId) => {
                        if (droppedShotTimelineId === shot.timeline_id) return;
                        editShot({
                          projectId,
                          timelineId: droppedShotTimelineId,
                          shotIndex: shot.shot_index
                        });
                      }}
                    >
                      <ShotRow
                        doesShotNeedVoices={revoiceTimelineIds.has(
                          shot.timeline_id
                        )}
                        onSaveHeading={(heading) =>
                          editShot({
                            projectId,
                            timelineId: shot.timeline_id,
                            heading
                          })
                        }
                        projectId={projectId}
                        onReuseVersionSettings={(version) => {
                          const restored = buildVersionSettingsRestore(
                            version,
                            groupsByAssetId
                          );
                          if (!restored) {
                            showToast({
                              message: t(
                                "script_project.version_settings_missing.description"
                              )
                            });
                            return;
                          }
                          editShot({
                            projectId,
                            timelineId: shot.timeline_id,
                            ...restored
                          });
                        }}
                        shot={shot}
                        sequentialBlockedLabelKey={findSequentialBlockedLabelKey(
                          dryRun,
                          shot
                        )}
                        isSequentialReferenceIgnored={isShotSequentialReferenceIgnored(
                          dryRun,
                          shot
                        )}
                        isShotBlockedForNoReferenceImage={isShotBlockedForNoReferenceImage(
                          dryRun,
                          shot
                        )}
                        sheetGroups={projectState.keys}
                        imageUrlsByAssetId={imageUrlsByAssetId}
                        cutShot={cutShotByTimelineId.get(shot.timeline_id)}
                        isRendering={renderingShotTimelineIds.has(
                          shot.timeline_id
                        )}
                        hasFailedPlanStep={failedShotTimelineIds.has(
                          shot.timeline_id
                        )}
                        isSubmittingSceneRender={isGeneratingShots}
                        pausedShotRun={pausedShotRuns.get(shot.timeline_id)}
                        estimatedCreditsToFinishByPausedRunId={
                          estimatedCreditsToFinishByPausedRunId
                        }
                        isStoryboardBeingReadForScene={sceneTimelineIdsAwaitingStoryboardReading.has(
                          shot.timeline_id
                        )}
                        isScenePreviewUpToDate={scenePreviewUpToDateTimelineIds.has(
                          shot.timeline_id
                        )}
                        isScenePreviewDryRunAwaitingFirstAnswer={
                          isScenePreviewDryRunAwaitingFirstAnswer
                        }
                        onPressPreviewScene={
                          IS_FREE_SCENE_PREVIEW_OFFERED &&
                          project?.origin === "cloud"
                            ? (draft, obstacles) =>
                                runFreeScenePreview(() =>
                                  previewScene(shot, draft, obstacles)
                                )
                            : undefined
                        }
                        changedPaths={resolveShotChangedPaths(dryRun, shot)}
                        shotFrames={shotFrames}
                        outputSize={outputSize}
                        hasShotChangedSinceRender={(shot.hidden
                          ? staleHiddenShotTimelineIds
                          : staleShotTimelineIds
                        ).has(shot.timeline_id)}
                        estimateRerenderCost={(sceneDurationSeconds) =>
                          !project
                            ? null
                            : isLocalProject
                              ? { kind: "local" }
                              : {
                                  kind: "credits",
                                  amount: estimateStaleShotsCredits({
                                    staleShots: [
                                      {
                                        ...shot,
                                        duration_s: sceneDurationSeconds
                                      }
                                    ],
                                    shotEngine,
                                    outputSize,
                                    projectShotFrames: shotFrames,
                                    attemptsPerShot: shotQualityRetries + 1,
                                    isHappyWanPrimeSelected,
                                    sheetGroups: projectState.keys
                                  })
                                }
                        }
                        isBusy={isEditingShot || isPinningShot}
                        isLockPending={
                          isEditingShot &&
                          editingShotRequest?.isShotLocked !== undefined &&
                          editingShotRequest.timelineId === shot.timeline_id
                        }
                        isRenderDisabled={
                          !canRender || isSavingShotsTabProjectSettings
                        }
                        onPinVersion={(assetId) =>
                          pinShot({
                            projectId,
                            timelineId: shot.timeline_id,
                            selectedAssetId: assetId
                          })
                        }
                        onSaveSceneShots={(sceneShotEdits) =>
                          editShot({
                            projectId,
                            timelineId: shot.timeline_id,
                            ...sceneShotEdits,
                            ...(sceneShotEdits.dialogue
                              ? {
                                  dialogue: linkSceneDialogueToVoices(
                                    sceneShotEdits.dialogue,
                                    shot.tags
                                  )
                                }
                              : {})
                          })
                        }
                        storyboard={describeSceneStoryboard(
                          shot,
                          storyboardSheetGroups
                        )}
                        scenesView={scenesView}
                        scenesLayout={scenesLayout}
                        storyboardCost={
                          isStoryboardRenderedLocally
                            ? { kind: "local" }
                            : {
                                kind: "credits",
                                amount: resolveStoryboardCreditsForScene(shot)
                              }
                        }
                        isStoryboardSubmitting={isSubmittingSceneStoryboard(
                          shot.timeline_id
                        )}
                        canGenerateStoryboard={canGenerateStoryboardForScene(
                          shot
                        )}
                        onGenerateStoryboard={(storyboardRequest) =>
                          void generateStoryboardForScene({
                            scene: shot,
                            ...storyboardRequest
                          })
                        }
                        onChangeStoryboardVideoUse={(isUsedInVideoRenders) =>
                          changeStoryboardVideoUseForScene(
                            shot,
                            isUsedInVideoRenders
                          )
                        }
                        onPinStoryboardVersion={(selectedAssetId) =>
                          sceneStoryboards.pinSceneStoryboardVersion(
                            shot.timeline_id,
                            selectedAssetId
                          )
                        }
                        isUpdatingStoryboard={sceneStoryboards.isUpdatingSceneStoryboard(
                          shot.timeline_id
                        )}
                        onRetryRender={(draft) =>
                          void generateShotFromSavedPrompt(
                            shot,
                            draft,
                            projectShotRenderSettings
                          )
                        }
                        onSaveTags={(tags) => {
                          const linkedDialogue = linkSceneDialogueToVoices(
                            shot.dialogue ?? [],
                            tags
                          );
                          editShot({
                            projectId,
                            timelineId: shot.timeline_id,
                            tags,
                            ...(haveDialogueVoiceLinksChanged(
                              shot.dialogue ?? [],
                              linkedDialogue
                            )
                              ? { dialogue: linkedDialogue }
                              : {})
                          });
                        }}
                        voicedCharacterTokens={voicedCharacterTokens}
                        characterNamesWithoutVoice={listSpeakersWithoutVoice({
                          dialogue: shot.dialogue ?? [],
                          connectedCharacterTokens: new Set(
                            shot.tags.characters
                          ),
                          characterLooks
                        })}
                        untaggedSpeakers={listUntaggedSpeakers(
                          shot.dialogue_untagged_speakers,
                          projectState.keys
                        )}
                        onToggleHidden={() =>
                          editShot({
                            projectId,
                            timelineId: shot.timeline_id,
                            isShotHidden: !shot.hidden
                          })
                        }
                        onToggleLocked={() =>
                          editShot({
                            projectId,
                            timelineId: shot.timeline_id,
                            isShotLocked: !shot.locked
                          })
                        }
                        dragHandle={
                          !shot.dropped && (
                            <ShotDragHandle
                              shotTimelineId={shot.timeline_id}
                              shotLabel={formatShotTitle({
                                heading: shot.heading,
                                shotIndex: shot.shot_index
                              })}
                              isDisabled={isEditingShot}
                              onDragStart={() =>
                                setDraggedShotTimelineId(shot.timeline_id)
                              }
                              onDragEnd={() => setDraggedShotTimelineId(null)}
                              testId={`shot-drag-handle-${shotTestIdSuffix}`}
                            />
                          )
                        }
                      />
                    </ShotDropTarget>
                    {isLastListedShotInActiveScript &&
                      (isListLayout ? (
                        <div className="flex w-full shrink-0 justify-center">
                          <ShotInsertButton
                            isDisabled={isAddingShot}
                            onPress={() =>
                              setShotInsertBeingAdded({ shotIndex: null })
                            }
                            testId="shot-insert-end"
                          />
                        </div>
                      ) : (
                        <ShotStripGap
                          controlsMiddleTopPx={sceneCardPreviewMiddlePx}
                          placement="insidePreviousShot"
                        >
                          <ShotInsertButton
                            isDisabled={isAddingShot}
                            onPress={() =>
                              setShotInsertBeingAdded({ shotIndex: null })
                            }
                            testId="shot-insert-end"
                          />
                        </ShotStripGap>
                      ))}
                  </Fragment>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
