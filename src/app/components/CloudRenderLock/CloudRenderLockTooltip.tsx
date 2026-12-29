import { LocalSetupWarningTooltip } from "@app/components/LocalSetupWizard/LocalSetupWarningTooltip";
import { Tooltip } from "@components/Tooltip";
import type { MagoCloudUnavailableReason } from "@domains/cloud/useMagoCloudUnavailableReason";
import type { Placement } from "@floating-ui/react";
import { useSignInToMagoCloud } from "@hooks/useSignInToMagoCloud";
import { useTranslation } from "react-i18next";

const TOOLTIP_CLASS_NAME = "w-auto max-w-60 text-center";

type Props = {
  cloudRenderLockReason: MagoCloudUnavailableReason | null;
  placement?: Placement;
  children: React.ReactNode;
};

export const CloudRenderLockTooltip: React.FC<Props> = ({
  cloudRenderLockReason,
  placement = "top",
  children
}) => {
  const { t } = useTranslation();
  const signInToMagoCloud = useSignInToMagoCloud();

  if (!cloudRenderLockReason) return children;

  if (cloudRenderLockReason === "signed-out")
    return (
      <LocalSetupWarningTooltip
        placement={placement}
        className={TOOLTIP_CLASS_NAME}
        message={t("cloudRenderLock.signedOut")}
        actionLabel={t("script_project.text_access_sign_in.label")}
        onAction={signInToMagoCloud}
      >
        {children}
      </LocalSetupWarningTooltip>
    );

  return (
    <Tooltip
      isVisible
      variant="warning"
      placement={placement}
      className={`z-page-popover data-[react-aria-top-layer=true]:z-tooltip ${TOOLTIP_CLASS_NAME}`}
      trigger={children}
      textContent={t("cloudRenderLock.noNetwork")}
    />
  );
};
