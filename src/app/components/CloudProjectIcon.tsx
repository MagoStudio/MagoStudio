import { CloudIcon } from "@components/CloudIcon";
import { CloudOffIcon } from "@components/CloudOffIcon";
import { useMagoCloudUnavailableReason } from "@domains/cloud/useMagoCloudUnavailableReason";
import { cn } from "@utils";
import { useTranslation } from "react-i18next";

const LABEL_KEY_BY_UNAVAILABLE_REASON = {
  "signed-out": "project_origin.cloudSignedOut",
  "no-network": "project_origin.cloudOffline"
} as const;

export const CloudProjectIcon = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const magoCloudUnavailableReason = useMagoCloudUnavailableReason();
  const label = t(
    magoCloudUnavailableReason
      ? LABEL_KEY_BY_UNAVAILABLE_REASON[magoCloudUnavailableReason]
      : "project_origin.ariaLabel"
  );

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        "flex shrink-0 items-center justify-center",
        magoCloudUnavailableReason && "text-glyph-error"
      )}
    >
      {magoCloudUnavailableReason ? (
        <CloudOffIcon className={className} />
      ) : (
        <CloudIcon className={className} />
      )}
    </span>
  );
};
