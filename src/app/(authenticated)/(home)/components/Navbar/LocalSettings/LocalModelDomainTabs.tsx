import { TabMenuRegular } from "@components/TabMenuRegular";
import { useQueries } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useState } from "react";
import { TabPanel, Tabs } from "react-aria-components/Tabs";
import { useTranslation } from "react-i18next";

import { LOCAL_MODEL_DEFINITIONS } from "../../../../../../../desktop/shared/localModelDefinitions";

import { combineModelSetupStatuses } from "./combineModelSetupStatuses";
import {
  LOCAL_MODEL_DOMAINS,
  type LocalModelDomainId
} from "./localModelDomains";
import { LocalModelFamilyTabs } from "./LocalModelFamilyTabs";
import { localModelSettingsQueryOptions } from "./localModelSettingsQueryOptions";
import { LocalSettingsAttentionDot } from "./LocalSettingsAttentionDot";
import { modelSetupStatus } from "./modelSetupStatus";

type Props = {
  selectedDomainId: LocalModelDomainId;
  onSelectedDomainIdChange: (domainId: LocalModelDomainId) => void;
  endpoint: string;
  isComfyConnected: boolean;
  textProviderSettings: ReactNode;
  isTextProviderReady: boolean | null;
  onSaved?: () => Promise<void>;
  onSetup?: () => void;
};

export const LocalModelDomainTabs = ({
  selectedDomainId,
  onSelectedDomainIdChange,
  endpoint,
  isComfyConnected,
  textProviderSettings,
  isTextProviderReady,
  onSaved,
  onSetup
}: Props) => {
  const { t } = useTranslation();
  const [isModelOperationRunning, setIsModelOperationRunning] = useState(false);
  const modelQueries = useQueries({
    queries: LOCAL_MODEL_DEFINITIONS.map((definition) => ({
      ...localModelSettingsQueryOptions(endpoint, definition.id),
      enabled: isComfyConnected
    }))
  });
  const setupStatusByModel = new Map(
    LOCAL_MODEL_DEFINITIONS.map((definition, definitionIndex) => [
      definition.id,
      isComfyConnected
        ? modelSetupStatus(modelQueries[definitionIndex].data)
        : null
    ])
  );

  return (
    <Tabs
      selectedKey={selectedDomainId}
      onSelectionChange={(key) =>
        onSelectedDomainIdChange(key as LocalModelDomainId)
      }
      className="flex flex-col gap-3"
    >
      <TabMenuRegular
        className="gap-4 border-b border-element-primary"
        tabs={LOCAL_MODEL_DOMAINS.map((domain) => {
          const isDomainSelected = domain.id === selectedDomainId;
          const domainSetupStatus =
            domain.id === "text"
              ? isTextProviderReady
              : combineModelSetupStatuses(
                  domain.families.flatMap((family) =>
                    family.models.map(
                      (model) => setupStatusByModel.get(model) ?? null
                    )
                  )
                );
          const showsDomainAttention =
            !isDomainSelected && domainSetupStatus === false;
          return {
            id: domain.id,
            name: t(`modelSettings.domains.${domain.id}`),
            isDisabled: isModelOperationRunning && !isDomainSelected,
            badge: showsDomainAttention && <LocalSettingsAttentionDot />
          };
        })}
      />
      {LOCAL_MODEL_DOMAINS.map((domain) => (
        <TabPanel key={domain.id} id={domain.id} className="outline-hidden">
          <LocalModelFamilyTabs
            families={domain.families}
            setupStatusByModel={setupStatusByModel}
            endpoint={endpoint}
            isComfyConnected={isComfyConnected}
            isModelOperationRunning={isModelOperationRunning}
            onModelOperationRunningChange={setIsModelOperationRunning}
            onSaved={onSaved}
            onSetup={onSetup}
          >
            {domain.id === "text" && textProviderSettings}
          </LocalModelFamilyTabs>
        </TabPanel>
      ))}
    </Tabs>
  );
};
