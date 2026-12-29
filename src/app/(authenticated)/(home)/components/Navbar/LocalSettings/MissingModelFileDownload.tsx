import { useModelLicenseAcceptanceGate } from "@app/components/LocalSetupWizard/hooks/useModelLicenseAcceptanceGate";
import { LocalModelLicenseDialog } from "@app/components/LocalSetupWizard/LocalModelLicenseDialog";
import { LocalSetupRequirementDownload } from "@app/components/LocalSetupWizard/LocalSetupRequirementDownload";
import { Text } from "@components/Text";

export const MissingModelFileDownload = ({
  endpoint,
  setupDownloadName,
  sourceUrl,
  message,
  onModelSaved
}: {
  endpoint: string;
  setupDownloadName: string | null;
  sourceUrl: string | null;
  message: string;
  onModelSaved: () => void;
}) => {
  const { startDownloadOnceLicensesAccepted, licenseDialogProps } =
    useModelLicenseAcceptanceGate();
  return (
    <div className="flex flex-col items-start gap-2">
      <Text variant="xs" color="glyph-warning">
        {message}
      </Text>
      {setupDownloadName && sourceUrl && (
        <LocalSetupRequirementDownload
          endpoint={endpoint}
          item={{
            name: setupDownloadName,
            url: sourceUrl,
            downloadUrl: sourceUrl,
            installKind: "model",
            status: "missing"
          }}
          startDownloadOnceLicensesAccepted={startDownloadOnceLicensesAccepted}
          onModelSaved={onModelSaved}
        />
      )}
      <LocalModelLicenseDialog {...licenseDialogProps} />
    </div>
  );
};
