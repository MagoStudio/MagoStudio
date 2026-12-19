import { MainButton } from "@components/MainButton";
import { Tooltip } from "@components/Tooltip";
import { useTranslation } from "react-i18next";

import { useLocalSetupOpenRequest } from "./hooks/useLocalSetupOpenRequest";
import { useOpenLocalSetupWizard } from "./hooks/useOpenLocalSetupWizard";
import { LocalSetupWarningTooltip } from "./LocalSetupWarningTooltip";
import type { RequiredLocalInstall } from "./requiredLocalInstall";

export const SetupMagoStudioButton = ({
  onOpen,
  pinTooltip = true,
  setupMessage,
  requiredLocalInstall,
  lockedRenderButton
}: {
  onOpen?: () => void;
  pinTooltip?: boolean;
  setupMessage?: string;
  requiredLocalInstall?: RequiredLocalInstall;
  lockedRenderButton?: React.ReactNode;
}) => {
  const { t } = useTranslation();
  const openLocalSetupWizard = useOpenLocalSetupWizard();
  const { isUpdatingInstallation, resolveOpenRequest } =
    useLocalSetupOpenRequest(requiredLocalInstall);
  const openSetup = () => {
    onOpen?.();
    if (!isUpdatingInstallation) openLocalSetupWizard();
    else void resolveOpenRequest().then(openLocalSetupWizard);
  };

  const message =
    setupMessage ??
    t(
      isUpdatingInstallation
        ? "localSetup.updateInstallation.tooltip"
        : "localSetup.setupMagoStudio.tooltip"
    );
  const setupActionLabel = t(
    isUpdatingInstallation
      ? "localSetup.updateInstallation.label"
      : "localSetup.setupMagoStudio.label"
  );

  if (lockedRenderButton)
    return (
      <LocalSetupWarningTooltip
        placement="bottom"
        message={message}
        actionLabel={setupActionLabel}
        onAction={openSetup}
      >
        {lockedRenderButton}
      </LocalSetupWarningTooltip>
    );

  return (
    <Tooltip
      isVisible={pinTooltip ? true : undefined}
      placement="top"
      textContent={message}
      trigger={
        <MainButton fullWidth colorScheme="primary" onPress={openSetup}>
          {setupActionLabel}
        </MainButton>
      }
    />
  );
};
