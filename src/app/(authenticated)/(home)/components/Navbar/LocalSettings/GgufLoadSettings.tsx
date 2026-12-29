import { Checkbox } from "@components/Checkbox";
import { Input } from "@components/Input";
import { Text } from "@components/Text";
import { useId } from "react";
import { useTranslation } from "react-i18next";

import type { ModelPreferences } from "../../../../../../../desktop/shared/modelSettings";
import { resolveGgufLoadSettings } from "../../../../../../../desktop/shared/resolveGgufLoadSettings";

import { ModelSettingsField } from "./ModelSettingsField";
import { ModelSettingsSelect } from "./ModelSettingsSelect";

const CONTEXT_OPTIONS = Object.values({
  small: 4096,
  medium: 8192,
  large: 16384,
  standard: 32768,
  extended: 65536
});
const BATCH_OPTIONS = Object.values({
  small: 128,
  medium: 256,
  standard: 512,
  large: 1024,
  extended: 2048
});
const DEFAULT_CONTEXT = 32768;

export const GgufLoadSettings = ({
  preferences,
  busy,
  onChange
}: {
  preferences: ModelPreferences;
  busy: boolean;
  onChange: (value: ModelPreferences) => void;
}) => {
  const { t } = useTranslation();
  const text = resolveGgufLoadSettings(preferences);
  const cacheId = useId();
  const memoryMapId = useId();
  return (
    <>
      <ModelSettingsField label={t("modelSettings.loadMode")}>
        <ModelSettingsSelect
          aria-label={t("modelSettings.loadMode")}
          value={text.mode}
          disabled={busy}
          onChange={(event) =>
            onChange({
              ...preferences,
              text: {
                ...text,
                mode: event.target.value as typeof text.mode
              }
            })
          }
        >
          {(["auto", "custom", "all", "cpu"] as const).map((mode) => (
            <option key={mode} value={mode}>
              {t(`modelSettings.modes.${mode}`)}
            </option>
          ))}
        </ModelSettingsSelect>
      </ModelSettingsField>
      {text.mode === "custom" && (
        <ModelSettingsField label={t("modelSettings.gpuLayers")}>
          <Input
            type="number"
            aria-label={t("modelSettings.gpuLayers")}
            min={0}
            max={1000}
            disabled={busy}
            value={text.gpuLayers}
            onChange={(event) =>
              onChange({
                ...preferences,
                text: { ...text, gpuLayers: Number(event.target.value) }
              })
            }
          />
        </ModelSettingsField>
      )}
      <div className="grid grid-cols-2 gap-3">
        <ModelSettingsField label={t("modelSettings.context")}>
          <ModelSettingsSelect
            aria-label={t("modelSettings.context")}
            value={text.context}
            disabled={busy}
            onChange={(event) =>
              onChange({
                ...preferences,
                text: { ...text, context: Number(event.target.value) }
              })
            }
          >
            {[...new Set([...CONTEXT_OPTIONS, text.context])].map((value) => (
              <option key={value} value={value}>
                {value.toLocaleString()}
              </option>
            ))}
          </ModelSettingsSelect>
        </ModelSettingsField>
        <ModelSettingsField label={t("modelSettings.batch")}>
          <ModelSettingsSelect
            aria-label={t("modelSettings.batch")}
            value={text.batch}
            disabled={busy}
            onChange={(event) =>
              onChange({
                ...preferences,
                text: { ...text, batch: Number(event.target.value) }
              })
            }
          >
            {[...new Set([...BATCH_OPTIONS, text.batch])].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </ModelSettingsSelect>
        </ModelSettingsField>
      </div>
      {text.context < DEFAULT_CONTEXT && (
        <Text variant="xs" color="glyph-warning">
          {t("modelSettings.contextWarning")}
        </Text>
      )}

      <Checkbox
        inputId={cacheId}
        label={t("modelSettings.cacheOffload")}
        isChecked={text.offloadCache && text.mode !== "cpu"}
        disabled={busy || text.mode === "cpu"}
        onChange={(event) =>
          onChange({
            ...preferences,
            text: { ...text, offloadCache: event.target.checked }
          })
        }
      />
      <Checkbox
        inputId={memoryMapId}
        label={t("modelSettings.memoryMap")}
        isChecked={text.memoryMap}
        disabled={busy}
        onChange={(event) =>
          onChange({
            ...preferences,
            text: { ...text, memoryMap: event.target.checked }
          })
        }
      />
    </>
  );
};
