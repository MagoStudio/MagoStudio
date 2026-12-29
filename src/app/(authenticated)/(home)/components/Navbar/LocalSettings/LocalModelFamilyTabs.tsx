import { TabMenuRegular } from "@components/TabMenuRegular";
import { Text } from "@components/Text";
import type { ReactNode } from "react";
import { useState } from "react";
import { TabPanel, Tabs } from "react-aria-components/Tabs";
import { useTranslation } from "react-i18next";

import type { LocalModelType } from "../../../../../../../desktop/shared/modelSettings";

import { combineModelSetupStatuses } from "./combineModelSetupStatuses";
import type { LocalModelFamily } from "./localModelDomains";
import { LocalModelSettingsPanel } from "./LocalModelSettingsPanel";
import { SettingsStatusMark } from "./SettingsStatusMark";

type Props = {
  families: LocalModelFamily[];
  setupStatusByModel: Map<LocalModelType, boolean | null>;
  endpoint: string;
  isComfyConnected: boolean;
  isModelOperationRunning: boolean;
  onModelOperationRunningChange: (isModelOperationRunning: boolean) => void;
  onSaved?: () => Promise<void>;
  onSetup?: () => void;
  children?: ReactNode;
};

export const LocalModelFamilyTabs = ({
  families,
  setupStatusByModel,
  endpoint,
  isComfyConnected,
  isModelOperationRunning,
  onModelOperationRunningChange,
  onSaved,
  onSetup,
  children
}: Props) => {
  const { t } = useTranslation();
  const [selectedFamilyId, setSelectedFamilyId] = useState(families[0].id);

  return (
    <Tabs
      selectedKey={selectedFamilyId}
      onSelectionChange={(key) =>
        setSelectedFamilyId(key as LocalModelFamily["id"])
      }
      className="flex flex-col gap-3"
    >
      <TabMenuRegular
        className="gap-4"
        tabs={families.map((family) => {
          const familySetupStatus = combineModelSetupStatuses(
            family.models.map((model) => setupStatusByModel.get(model) ?? null)
          );
          return {
            id: family.id,
            name: family.label,
            isDisabled:
              isModelOperationRunning && family.id !== selectedFamilyId,
            badge: familySetupStatus !== null && (
              <SettingsStatusMark
                ready={familySetupStatus}
                label={family.label}
              />
            )
          };
        })}
      />
      {families.map((family) => (
        <TabPanel
          key={family.id}
          id={family.id}
          className="flex flex-col gap-3 outline-hidden"
        >
          {children}
          {isComfyConnected ? (
            <LocalModelSettingsPanel
              endpoint={endpoint}
              models={family.models}
              isModelOperationRunning={isModelOperationRunning}
              onModelOperationRunningChange={onModelOperationRunningChange}
              onSaved={onSaved}
              onSetup={onSetup}
            />
          ) : (
            !children && (
              <Text variant="xs" color="glyph-secondary">
                {t("localSettings.hints.connectComfyFirst")}
              </Text>
            )
          )}
        </TabPanel>
      ))}
    </Tabs>
  );
};
