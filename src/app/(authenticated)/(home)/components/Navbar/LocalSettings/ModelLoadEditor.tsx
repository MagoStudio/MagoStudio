import { MainButton } from "@components/MainButton";
import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

import type {
  LocalModelDefinition,
  ModelFileLoadTestOutcome,
  ModelPreferences,
  ModelSettingsSnapshot
} from "../../../../../../../desktop/shared/modelSettings";

import { GgufLoadSettings } from "./GgufLoadSettings";
import { ModelFileCheckStatus } from "./ModelFileCheckStatus";
import { ModelOperationDetailsButton } from "./ModelOperationDetailsButton";
import { ModelOperationStatus } from "./ModelOperationStatus";
import { ModelSettingsField } from "./ModelSettingsField";
import type { ModelSettingsOperation } from "./modelSettingsOperation";
import { ModelSettingsSelect } from "./ModelSettingsSelect";

type Props = {
  definition: LocalModelDefinition;
  snapshot: ModelSettingsSnapshot;
  loadTestOutcome?: ModelFileLoadTestOutcome;
  preferences: ModelPreferences;
  memoryPolicy: "auto" | "low-vram";
  busy: boolean;
  operation: ModelSettingsOperation | null;
  onChange: (value: ModelPreferences) => void;
  onMemoryPolicy: (value: "auto" | "low-vram") => void;
  onSave: () => void;
  onCheck: () => void;
  onRepair: () => void;
  onLoad: () => void;
};
export const ModelLoadEditor = ({
  definition,
  snapshot,
  loadTestOutcome,
  preferences,
  memoryPolicy,
  busy,
  operation,
  onChange,
  onMemoryPolicy,
  onSave,
  onCheck,
  onRepair,
  onLoad
}: Props) => {
  const { t } = useTranslation();
  const usesLlama = snapshot.components[0]?.loader === "SimpleQwenVLggufV2";
  const canProbe = snapshot.available && !!snapshot.python;
  return (
    <div className="flex flex-col gap-3">
      {!canProbe && (
        <Text variant="xs">{t("modelSettings.remoteProbeHint")}</Text>
      )}
      {usesLlama && (
        <Text
          variant="xs"
          color={
            snapshot.isLlamaCppPackageInstalled === false
              ? "glyph-warning"
              : "glyph-secondary"
          }
        >
          {t(
            snapshot.isLlamaCppPackageInstalled === false
              ? "modelSettings.llamaMissing"
              : "modelSettings.llamaRequired"
          )}
        </Text>
      )}
      <details className="border-t border-element-primary py-2">
        <summary className="cursor-pointer text-sm font-bold">
          {t("modelSettings.loadHeading")}
        </summary>
        <div className="flex flex-col gap-3 pt-3">
          <ModelSettingsField
            label={t("modelSettings.memoryPolicy")}
            hint={t("modelSettings.serverPolicyHint")}
          >
            <ModelSettingsSelect
              aria-label={t("modelSettings.memoryPolicy")}
              value={memoryPolicy}
              disabled={busy || !snapshot.managed}
              onChange={(event) =>
                onMemoryPolicy(event.target.value as typeof memoryPolicy)
              }
            >
              <option value="auto">{t("modelSettings.automatic")}</option>
              <option value="low-vram">{t("modelSettings.lowVram")}</option>
            </ModelSettingsSelect>
          </ModelSettingsField>
          {memoryPolicy === "low-vram" && (
            <Text variant="xs" color="glyph-warning">
              {t("modelSettings.restartRequired")}
            </Text>
          )}
          {usesLlama ? (
            <GgufLoadSettings
              preferences={preferences}
              busy={busy}
              onChange={onChange}
            />
          ) : (
            <ModelSettingsField label={t("modelSettings.encoderDevice")}>
              <ModelSettingsSelect
                aria-label={t("modelSettings.encoderDevice")}
                value={preferences.encoderDevice}
                disabled={busy}
                onChange={(event) =>
                  onChange({
                    ...preferences,
                    encoderDevice: event.target
                      .value as typeof preferences.encoderDevice
                  })
                }
              >
                <option value="default">
                  {t("modelSettings.workflowDefault")}
                </option>
                <option
                  value="cpu"
                  disabled={!snapshot.capabilities.encoderCpu}
                >
                  {t("modelSettings.modes.cpu")}
                </option>
              </ModelSettingsSelect>
            </ModelSettingsField>
          )}
          {definition.supportsTiledDecode && (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={preferences.tiledDecode}
                disabled={busy || !snapshot.capabilities.tiledDecode}
                onChange={(event) =>
                  onChange({
                    ...preferences,
                    tiledDecode: event.target.checked
                  })
                }
              />
              <Text component="span" variant="xs" color="glyph-secondary">
                {t("modelSettings.tiledDecode")}
              </Text>
            </label>
          )}
          <MainButton size="sm" isDisabled={busy} onPress={onSave}>
            {t("modelSettings.saveLoad")}
          </MainButton>
        </div>
      </details>
      <details
        open={
          operation?.slot === "runtime" &&
          operation.outcome !== "running" &&
          operation.outcome.some((result) => result.status === "error")
        }
        className="border-t border-element-primary py-2"
      >
        <summary className="cursor-pointer text-sm font-bold">
          {t("modelSettings.troubleshooting")}
        </summary>
        <div className="flex flex-wrap items-center gap-2 pt-3">
          <MainButton
            size="sm"
            colorScheme="secondary"
            isDisabled={busy || !canProbe || !snapshot.components.length}
            onPress={onLoad}
          >
            {t("modelSettings.testLoad")}
          </MainButton>
          {loadTestOutcome && (
            <ModelFileCheckStatus kind="load" outcome={loadTestOutcome} />
          )}
        </div>
        {operation?.slot === "testLoad" && (
          <div className="flex items-start gap-2">
            <ModelOperationStatus operation={operation} slots={["testLoad"]} />
            <ModelOperationDetailsButton
              operation={operation}
              slots={["testLoad"]}
            />
          </div>
        )}
        <div className="flex flex-wrap gap-2 pt-3">
          <MainButton
            size="sm"
            colorScheme="secondary"
            isDisabled={busy || !canProbe}
            onPress={onCheck}
          >
            {t("modelSettings.checkInstallation")}
          </MainButton>
          <MainButton
            size="sm"
            colorScheme="secondary"
            isDisabled={busy || !canProbe}
            onPress={onRepair}
          >
            {t("modelSettings.repairRuntime")}
          </MainButton>
        </div>
        <Text variant="2xs" color="glyph-tertiary">
          {t(
            snapshot.python
              ? "modelSettings.probeHint"
              : "modelSettings.remoteProbeHint"
          )}
        </Text>
      </details>
      <div className="flex items-start gap-2">
        <ModelOperationStatus
          operation={operation}
          slots={["saveLoad", "runtime", "repair"]}
        />
        <ModelOperationDetailsButton
          operation={operation}
          slots={["saveLoad", "runtime", "repair"]}
        />
      </div>
    </div>
  );
};
