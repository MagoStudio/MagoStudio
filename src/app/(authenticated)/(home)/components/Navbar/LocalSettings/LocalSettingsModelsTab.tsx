import { LaunchComfyOrSetupMagoStudioButton } from "@app/components/ComfyLaunchDialog/LaunchComfyOrSetupMagoStudioButton";
import { GhostButton } from "@components/GhostButton";
import { Input } from "@components/Input";
import { Text } from "@components/Text";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { LocalTextModelProvider } from "../../../../../../../desktop/shared/contracts";

import { ComfyVersionStatus } from "./ComfyVersionStatus";
import type { LocalModelDomainId } from "./localModelDomains";
import { LocalModelDomainTabs } from "./LocalModelDomainTabs";
import { LocalTextProviderSettings } from "./LocalTextProviderSettings";
import { SettingsStatusMark } from "./SettingsStatusMark";

type Props = {
  isOpenedBecauseComfyIsNeeded: boolean;
  comfyEndpoint: string;
  onComfyEndpointChange: (endpoint: string) => void;
  onComfyEndpointBlur: () => void;
  comfyConnectionReady: boolean | null;
  comfyConnectionHint: string;
  isSavedComfyEndpointUnavailable: boolean;
  onSetupMagoStudio: () => void;
  onBeforeOpenComfyLaunch: () => Promise<boolean>;
  textModelProvider: LocalTextModelProvider;
  cloudAvailable: boolean;
  onCloudSignIn?: () => void;
  onTextModelChange: (provider: LocalTextModelProvider) => void;
  onModelSettingsSaved?: () => Promise<void>;
  textModelReady: boolean | null;
  textModelHint: string;
};

export const LocalSettingsModelsTab = ({
  isOpenedBecauseComfyIsNeeded,
  comfyEndpoint,
  onComfyEndpointChange,
  onComfyEndpointBlur,
  comfyConnectionReady,
  comfyConnectionHint,
  isSavedComfyEndpointUnavailable,
  onSetupMagoStudio,
  onBeforeOpenComfyLaunch,
  textModelProvider,
  cloudAvailable,
  onCloudSignIn,
  onTextModelChange,
  textModelReady,
  textModelHint,
  onModelSettingsSaved
}: Props) => {
  const { t } = useTranslation();
  const isComfyConnected = comfyConnectionReady === true;

  const [editingConnection, setEditingConnection] = useState(false);
  const [selectedDomainId, setSelectedDomainId] =
    useState<LocalModelDomainId>("text");
  return (
    <div className="flex flex-col gap-3">
      {isComfyConnected && (
        <div className="flex flex-wrap items-center gap-2">
          <Text variant="sm" weight="bold" color="success">
            {t("modelSettings.connected")}
          </Text>
          <ComfyVersionStatus endpoint={comfyEndpoint} />
          <GhostButton
            aria-expanded={editingConnection}
            onPress={() => setEditingConnection(!editingConnection)}
          >
            {t(
              editingConnection
                ? "modelSettings.hideConnection"
                : "modelSettings.editConnection"
            )}
          </GhostButton>
        </div>
      )}
      {(!isComfyConnected || editingConnection) && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <Text variant="sm" weight="bold">
              {t("localSettings.models.heading")}
            </Text>
            <Text variant="2xs" color="glyph-tertiary">
              {t("localSettings.models.description")}
            </Text>
          </div>
          {isOpenedBecauseComfyIsNeeded && (
            <Text variant="xs" color="glyph-warning">
              {t("localSettings.models.comfyNeeded")}
            </Text>
          )}
          <label className="flex flex-col gap-1">
            <span className="flex items-center gap-2">
              <SettingsStatusMark
                ready={comfyConnectionReady}
                label={t("localSettings.models.endpointLabel")}
              />
              <Text component="span" variant="xs" color="glyph-secondary">
                {t("localSettings.models.endpointLabel")}
              </Text>
            </span>
            <Input
              aria-label={t("localSettings.models.endpointAriaLabel")}
              autoComplete="off"
              value={comfyEndpoint}
              onBlur={onComfyEndpointBlur}
              onChange={(event) => onComfyEndpointChange(event.target.value)}
            />
            {comfyConnectionReady === false && (
              <Text variant="xs" color="glyph-error">
                {comfyConnectionHint}
              </Text>
            )}
          </label>
          {isSavedComfyEndpointUnavailable && (
            <LaunchComfyOrSetupMagoStudioButton
              onSetup={onSetupMagoStudio}
              onBeforeOpenComfyLaunch={onBeforeOpenComfyLaunch}
            />
          )}
        </div>
      )}
      <LocalModelDomainTabs
        key={comfyEndpoint}
        selectedDomainId={selectedDomainId}
        onSelectedDomainIdChange={setSelectedDomainId}
        endpoint={comfyEndpoint}
        isComfyConnected={isComfyConnected}
        textProviderSettings={
          <LocalTextProviderSettings
            textModelProvider={textModelProvider}
            cloudAvailable={cloudAvailable}
            onCloudSignIn={onCloudSignIn}
            onTextModelChange={onTextModelChange}
            textModelReady={textModelReady}
            textModelHint={textModelHint}
          />
        }
        isTextProviderReady={textModelReady}
        onSaved={onModelSettingsSaved}
        onSetup={onSetupMagoStudio}
      />
    </div>
  );
};
