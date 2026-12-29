import { SetupMagoStudioButton } from "@app/components/LocalSetupWizard/SetupMagoStudioButton";
import { refreshModelSettings } from "@app/components/LocalSetupWizard/utils/refreshModelSettings";
import { MainButton } from "@components/MainButton";
import { Text } from "@components/Text";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useEventCallback, useIsMounted } from "usehooks-ts";

import { defaultModelPreferences } from "../../../../../../../desktop/shared/defaultModelPreferences";
import {
  findFilenameIgnoringCase,
  modelBasename
} from "../../../../../../../desktop/shared/findFilenameIgnoringCase";
import { LOCAL_MODEL_DEFINITIONS } from "../../../../../../../desktop/shared/localModelDefinitions";
import {
  H3_BRIDGE_REQUIREMENTS_MISSING,
  MINIMAX_H3_NATIVE_ENCODER_FILENAME
} from "../../../../../../../desktop/shared/minimaxH3EncoderBridge";
import type {
  LocalModelType,
  ModelCheckRequest,
  ModelComponent,
  ModelOperationResult,
  ModelPreferences,
  ModelSettingsSnapshot
} from "../../../../../../../desktop/shared/modelSettings";

import { isModelFileMissingRequirements } from "./isModelFileMissingRequirements";
import { localModelSettingsQueryOptions } from "./localModelSettingsQueryOptions";
import { MissingModelNodes } from "./MissingModelNodes";
import { ModelFileCheckStatus } from "./ModelFileCheckStatus";
import { ModelFilesEditor } from "./ModelFilesEditor";
import { ModelLoadEditor } from "./ModelLoadEditor";
import { ModelOperationDetailsButton } from "./ModelOperationDetailsButton";
import { ModelOperationMessage } from "./ModelOperationMessage";
import { ModelOperationStatus } from "./ModelOperationStatus";
import { ModelSettingsField } from "./ModelSettingsField";
import type {
  ModelSettingsOperation,
  ModelSettingsOperationSlot
} from "./modelSettingsOperation";
import { ModelTypeSelect } from "./ModelTypeSelect";
import { resolveModelFileInUse } from "./resolveModelFileInUse";

export const LocalModelSettingsPanel = ({
  endpoint,
  models,
  isModelOperationRunning,
  onModelOperationRunningChange,
  onSaved,
  onSetup
}: {
  endpoint: string;
  models: LocalModelType[];
  isModelOperationRunning: boolean;
  onModelOperationRunningChange: (isModelOperationRunning: boolean) => void;
  onSaved?: () => Promise<void>;
  onSetup?: () => void;
}) => {
  const { t } = useTranslation(),
    queryClient = useQueryClient();
  const [model, setModel] = useState<LocalModelType>(models[0]);
  const [role, setRole] = useState<ModelComponent>("main");
  const [candidate, setCandidate] = useState("");
  const [draft, setDraft] = useState<{
    key: string;
    preferences: ModelPreferences;
    memory: "auto" | "low-vram";
  } | null>(null);
  const [operation, setOperation] = useState<
    (ModelSettingsOperation & { key: string }) | null
  >(null);
  const definition = LOCAL_MODEL_DEFINITIONS.find(
    (definition) => definition.id === model
  )!;
  const key = `${endpoint}:${model}`;
  const { queryKey } = localModelSettingsQueryOptions(endpoint, model);
  const modelQueries = useQueries({
    queries: models.map((familyModel) =>
      localModelSettingsQueryOptions(endpoint, familyModel)
    )
  });
  const query = modelQueries[models.indexOf(model)];
  const snapshot = query.data;
  const preferences =
    draft?.key === key
      ? draft.preferences
      : (snapshot?.settings.models[model] ??
        defaultModelPreferences(definition.defaultVariant));
  const memory =
    draft?.key === key
      ? draft.memory
      : (snapshot?.settings.memoryPolicy ?? "auto");
  const component =
    snapshot?.components.find((component) => component.role === role) ??
    snapshot?.components[0];
  const requestedCandidate = candidate || component?.selectedFile || "";
  const installedFilenames =
    component?.choices.map((choice) => choice.filename) ?? [];
  const selectableFilenames = component
    ? [component.recommendedFile.filename, ...installedFilenames]
    : [];
  const selectedCandidate =
    findFilenameIgnoringCase(selectableFilenames, requestedCandidate) ?? "";
  const isMounted = useIsMounted();
  const selection = `${key}:${snapshot?.variant}:${role}:${selectedCandidate}`;
  const isCurrentSelection = useEventCallback(
    (pendingSelection: string) => pendingSelection === selection
  );
  const pickedFile = component?.choices.find(
    (choice) => choice.filename === selectedCandidate
  );
  const isCandidateInstalled = !!pickedFile && pickedFile.isInstalled !== false;
  const recommendedFilename = component?.recommendedFile.filename ?? "";
  const filenameInUse = component ? resolveModelFileInUse(component) : "";
  const showOperation = (
    slot: ModelSettingsOperationSlot,
    outcome: ModelSettingsOperation["outcome"]
  ) => setOperation({ key, slot, outcome });
  const failureOf = (error: unknown): ModelOperationResult => ({
    status: "error",
    message: !(error instanceof Error)
      ? t("modelSettings.operationFailed")
      : error.message.endsWith(H3_BRIDGE_REQUIREMENTS_MISSING)
        ? t("modelSettings.encoderBridge.requirementsMissing")
        : error.message
  });
  const changePreferences = (value: ModelPreferences) =>
    setDraft({ key, preferences: value, memory });
  const save = async (next = preferences) => {
    const saved = await window.mago.models.save({
      endpoint,
      model,
      preferences: next,
      memoryPolicy: memory
    });
    queryClient.setQueryData(queryKey, saved);
    setDraft(null);
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["settings-script-text-status"]
      }),
      queryClient.invalidateQueries({
        queryKey: ["model-diagnostics", endpoint]
      }),
      queryClient.invalidateQueries({ queryKey: ["comfy-model-status"] }),
      queryClient.invalidateQueries({
        queryKey: ["local-model-groups-status"]
      }),
      queryClient.invalidateQueries({ queryKey: ["local-script-setup"] }),
      queryClient.invalidateQueries({ queryKey: ["local-video-setup"] })
    ]);
    await onSaved?.();
    return saved;
  };
  const performSave = async (
    slot: ModelSettingsOperationSlot,
    next = preferences,
    {
      resultsBeforeSave = [],
      detailsOfSave
    }: {
      resultsBeforeSave?: ModelOperationResult[];
      detailsOfSave?: ModelOperationResult["details"];
    } = {}
  ) => {
    const restartRequired = memory !== snapshot?.settings.memoryPolicy;
    onModelOperationRunningChange(true);
    showOperation(slot, "running");
    try {
      await save(next);
      showOperation(slot, [
        ...resultsBeforeSave,
        {
          status: "success",
          message: t(
            restartRequired
              ? "modelSettings.savedRestart"
              : "modelSettings.saved"
          ),
          details: detailsOfSave
        }
      ]);
    } catch (error) {
      showOperation(slot, [...resultsBeforeSave, failureOf(error)]);
    } finally {
      onModelOperationRunningChange(false);
    }
  };
  const check = async (
    slot: ModelSettingsOperationSlot,
    action: ModelCheckRequest["action"],
    file = selectedCandidate,
    checkedRole = component?.role ?? "main"
  ): Promise<ModelOperationResult> => {
    onModelOperationRunningChange(true);
    showOperation(slot, "running");
    try {
      if (action === "load") await save();
      const value = await window.mago.models.check({
        endpoint,
        model,
        action,
        role: checkedRole,
        filename: file
      });
      showOperation(slot, [value]);
      await queryClient.invalidateQueries({ queryKey });
      await queryClient.invalidateQueries({
        queryKey: ["model-diagnostics", endpoint]
      });
      return value;
    } catch (error) {
      const failure = failureOf(error);
      showOperation(slot, [failure]);
      return failure;
    } finally {
      onModelOperationRunningChange(false);
    }
  };
  type SettingsBasis = {
    snapshot: ModelSettingsSnapshot;
    component: ModelSettingsSnapshot["components"][number];
    preferences: ModelPreferences;
  };
  const currentBasis =
    snapshot && component ? { snapshot, component, preferences } : null;
  const readLatestSettingsBasis = async (): Promise<SettingsBasis> => {
    const latestSnapshot = await queryClient.fetchQuery(
      localModelSettingsQueryOptions(endpoint, model)
    );
    return {
      snapshot: latestSnapshot,
      component:
        latestSnapshot.components.find(
          (latestComponent) => latestComponent.role === component?.role
        ) ?? latestSnapshot.components[0],
      preferences:
        draft?.key === key
          ? draft.preferences
          : (latestSnapshot.settings.models[model] ??
            defaultModelPreferences(definition.defaultVariant))
    };
  };
  const revertToRecommendedFile = async (
    basis: SettingsBasis | null = currentBasis
  ) => {
    if (!basis) return;
    const bindings = { ...basis.preferences.bindings };
    delete bindings[`${basis.snapshot.variant}:${basis.component.role}`];
    await performSave("restore", { ...basis.preferences, bindings });
  };
  const adoptFileOnceCompatible = async (
    filename: string,
    basis: SettingsBasis | null = currentBasis
  ) => {
    if (!basis) return;
    const pickedFile = basis.component.choices.find(
      (choice) => choice.filename === filename
    );
    if (pickedFile && isModelFileMissingRequirements(pickedFile)) return;
    if (pickedFile?.loadTestOutcome === "failed") {
      showOperation("useFile", [
        { status: "error", message: t("modelSettings.fileFailedLoadTest") }
      ]);
      return;
    }
    if (
      model === "minimax" &&
      basis.component.role === "encoder" &&
      !basis.snapshot.python &&
      pickedFile?.isInstalled &&
      modelBasename(filename).toLowerCase() ===
        MINIMAX_H3_NATIVE_ENCODER_FILENAME
    ) {
      await performSave("useFile", {
        ...basis.preferences,
        bindings: { ...basis.preferences.bindings, "int8:encoder": filename }
      });
      return;
    }
    const hasFilePassedLoadTest = pickedFile?.loadTestOutcome === "passed";
    const compatibility = await check(
      "useFile",
      "compatibility",
      filename,
      basis.component.role
    );
    if (!isMounted()) return;
    const isCandidateUsable =
      compatibility.status === "success" ||
      (compatibility.status === "unknown" && hasFilePassedLoadTest);
    if (!isCandidateUsable) return;
    const variant = basis.snapshot.variant;
    await performSave(
      "useFile",
      {
        ...basis.preferences,
        variant: model === "text" ? variant : basis.preferences.variant,
        bindings: {
          ...basis.preferences.bindings,
          [`${variant}:${basis.component.role}`]: filename
        }
      },
      compatibility.status === "success"
        ? { detailsOfSave: compatibility.details }
        : { resultsBeforeSave: [compatibility] }
    );
  };
  const selectFileAndUseItOnceCompatible = (filename: string) => {
    setCandidate(filename);
    setOperation(null);
    if (!component) return;
    const isFileAlreadyInUse = filename === filenameInUse;
    if (isFileAlreadyInUse) return;
    const areFileRequirementsMissing = component.choices.some(
      (choice) =>
        choice.filename === filename && isModelFileMissingRequirements(choice)
    );
    if (areFileRequirementsMissing) return;
    const isRecommendedFile = filename === recommendedFilename;
    if (isRecommendedFile) {
      if (component.recommendedFile.isInstalled) void revertToRecommendedFile();
      return;
    }
    const isFileInstalled = component.choices.some(
      (choice) => choice.filename === filename && choice.isInstalled !== false
    );
    if (isFileInstalled) void adoptFileOnceCompatible(filename);
  };
  const pickedFileMissingNodes = pickedFile?.missingNodes ?? [];
  const missingWorkflowNodes =
    snapshot?.missingWorkflowNodes.filter(
      (node) =>
        !pickedFileMissingNodes.some((picked) => picked.name === node.name)
    ) ?? [];
  const switchToPickedFileOnceRequirementsInstalled = async () => {
    await refreshModelSettings(queryClient);
    if (!component || !isMounted() || !isCurrentSelection(selection)) return;
    const latestBasis = await readLatestSettingsBasis();
    if (!isMounted() || !isCurrentSelection(selection)) return;
    const refreshedPickedFile = latestBasis.component.choices.find(
      (choice) => choice.filename === selectedCandidate
    );
    const isPickedFileReadyToUse =
      refreshedPickedFile !== undefined &&
      refreshedPickedFile.isInstalled !== false &&
      !isModelFileMissingRequirements(refreshedPickedFile);
    const isPickedFileWaitingToBeUsed =
      selectedCandidate !== resolveModelFileInUse(latestBasis.component);
    if (!isPickedFileReadyToUse || !isPickedFileWaitingToBeUsed) return;
    if (selectedCandidate === latestBasis.component.recommendedFile.filename)
      await revertToRecommendedFile(latestBasis);
    else await adoptFileOnceCompatible(selectedCandidate, latestBasis);
  };
  const testCandidateLoadAndUseItOncePassed = async () => {
    const loadTest = await check("testCandidate", "load");
    const testedFilename = selectedCandidate;
    const isTestedFileWaitingToBeUsed =
      testedFilename !== filenameInUse &&
      testedFilename !== recommendedFilename;
    if (loadTest.status !== "success" || !isTestedFileWaitingToBeUsed) return;
    await adoptFileOnceCompatible(
      testedFilename,
      await readLatestSettingsBasis()
    );
  };
  const hasSeveralModels = models.length > 1;
  const visibleOperation = operation?.key === key ? operation : null;
  const main =
    snapshot?.components.find((item) => item.role === "main") ??
    snapshot?.components[0];
  const mainFilename = main && resolveModelFileInUse(main);
  const mainFile = main?.choices.find((item) => item.filename === mainFilename);
  const fileStatusKey =
    component?.status === "missing"
      ? "modelSettings.notInstalled"
      : component?.status === "installed"
        ? "modelSettings.installedOnly"
        : "modelSettings.unverifiedFile";
  return (
    <div className="flex flex-col gap-3 border-t border-element-primary pt-3">
      {hasSeveralModels ? (
        <ModelSettingsField label={t("modelSettings.model")}>
          <ModelTypeSelect
            value={model}
            models={models}
            disabled={isModelOperationRunning}
            snapshots={modelQueries.map((query) => query.data)}
            onChange={(model) => {
              setModel(model);
              setRole("main");
              setCandidate("");
              setDraft(null);
              setOperation(null);
            }}
          />
        </ModelSettingsField>
      ) : (
        <Text variant="sm" weight="bold">
          {definition.label}
        </Text>
      )}
      {query.isPending && (
        <Text variant="xs" color="glyph-tertiary">
          {t("modelSettings.checking")}
        </Text>
      )}
      {query.error && (
        <Text variant="xs" color="glyph-error">
          {query.error.message}
        </Text>
      )}
      {snapshot && (
        <>
          {snapshot.modelProblem && (
            <Text variant="xs" color="glyph-warning">
              <ModelOperationMessage message={snapshot.modelProblem.message} />
            </Text>
          )}
          {(snapshot.components.some(
            (component) => component.status === "missing"
          ) ||
            !snapshot.loadersAvailable) && (
            <SetupMagoStudioButton onOpen={onSetup} />
          )}
          {missingWorkflowNodes.length > 0 && (
            <MissingModelNodes
              endpoint={endpoint}
              heading={t("modelSettings.missingWorkflowNodesHeading", {
                model: definition.label
              })}
              hint={t("modelSettings.missingWorkflowNodesHint", {
                model: definition.label
              })}
              missingNodes={missingWorkflowNodes}
              onComfyRestarted={() => void refreshModelSettings(queryClient)}
            />
          )}
          {pickedFileMissingNodes.length > 0 && (
            <MissingModelNodes
              endpoint={endpoint}
              heading={t("modelSettings.missingNodesHeading", {
                file: selectedCandidate
              })}
              hint={t("modelSettings.missingNodesHint")}
              missingNodes={pickedFileMissingNodes}
              onComfyRestarted={() =>
                void switchToPickedFileOnceRequirementsInstalled()
              }
            />
          )}
          {component && (
            <div className="flex flex-col gap-1">
              <Text variant="sm" className="break-all">
                {t("modelSettings.currentFile", { file: filenameInUse })}
              </Text>
              <Text variant="xs" color="glyph-secondary">
                {definition.variants.find(
                  (item) => item.id === snapshot.variant
                )?.label ?? t("modelSettings.workflowDefault")}{" "}
                · {t(fileStatusKey)}
              </Text>
              {selectedCandidate && selectedCandidate !== filenameInUse && (
                <Text variant="sm" className="break-all">
                  {t("modelSettings.selectedFile", { file: selectedCandidate })}
                </Text>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <MainButton
              size="sm"
              isDisabled={
                isModelOperationRunning ||
                !snapshot.available ||
                !snapshot.python ||
                !isCandidateInstalled
              }
              onPress={() => {
                if (component)
                  void check(
                    "checkFormat",
                    "compatibility",
                    selectedCandidate,
                    component.role
                  );
              }}
            >
              {t("modelSettings.checkFormat")}
            </MainButton>
            {pickedFile && (
              <ModelFileCheckStatus
                kind="format"
                outcome={pickedFile.formatCheckOutcome}
              />
            )}
          </div>
          {visibleOperation?.slot === "checkFormat" && (
            <div className="flex items-start gap-2">
              <ModelOperationStatus
                operation={visibleOperation}
                slots={["checkFormat"]}
              />
              <ModelOperationDetailsButton
                operation={visibleOperation}
                slots={["checkFormat"]}
              />
            </div>
          )}
          {component && (
            <details
              open={snapshot.components.some(
                (item) =>
                  item.status === "missing" ||
                  (item.problem && item.problem.status !== "success")
              )}
              className="border-t border-element-primary py-2"
            >
              <summary className="cursor-pointer text-sm font-bold">
                {t("modelSettings.changeFile")}
              </summary>
              <div className="pt-3">
                <ModelFilesEditor
                  definition={definition}
                  snapshot={snapshot}
                  preferences={preferences}
                  role={component?.role ?? "main"}
                  candidate={selectedCandidate}
                  isCandidateInstalled={isCandidateInstalled}
                  busy={isModelOperationRunning}
                  operation={visibleOperation}
                  onVariant={(value) => {
                    setRole("main");
                    setCandidate("");
                    void performSave("variant", {
                      ...preferences,
                      variant: value
                    });
                  }}
                  onRole={(role) => {
                    setRole(role);
                    setCandidate("");
                    setOperation(null);
                  }}
                  onCandidate={selectFileAndUseItOnceCompatible}
                  onLoad={() => void testCandidateLoadAndUseItOncePassed()}
                  onHash={() => void check("hash", "hash", selectedCandidate)}
                  onFileDownloaded={() =>
                    void Promise.all([
                      model === "minimax" && component.role === "encoder"
                        ? switchToPickedFileOnceRequirementsInstalled()
                        : refreshModelSettings(queryClient),
                      queryClient.invalidateQueries({
                        queryKey: ["local-script-setup"]
                      })
                    ])
                  }
                />
              </div>
            </details>
          )}
          <ModelLoadEditor
            definition={definition}
            loadTestOutcome={mainFile?.loadTestOutcome}
            snapshot={snapshot}
            preferences={preferences}
            memoryPolicy={memory}
            busy={isModelOperationRunning}
            operation={visibleOperation}
            onChange={changePreferences}
            onMemoryPolicy={(memory) => setDraft({ key, preferences, memory })}
            onSave={() => void performSave("saveLoad")}
            onCheck={() => void check("runtime", "runtime")}
            onRepair={() => void check("repair", "repair")}
            onLoad={() =>
              void check("testLoad", "load", mainFilename, main?.role)
            }
          />
        </>
      )}
    </div>
  );
};
