import { CloudOffIcon } from "@components/CloudOffIcon";
import { MainButton } from "@components/MainButton";
import { Text } from "@components/Text";
import { useMagoCloudUnavailableReason } from "@domains/cloud/useMagoCloudUnavailableReason";
import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useSignInToMagoCloud } from "@hooks/useSignInToMagoCloud";
import { useTranslation } from "react-i18next";

export const CloudProjectUnavailableBanner: React.FC = () => {
  const { t } = useTranslation();
  const selectedProjectId = useSelectedProjectId();
  const { data: projectOrigin } = useProject(
    selectedProjectId,
    (project) => project.origin
  );
  const magoCloudUnavailableReason = useMagoCloudUnavailableReason();
  const signInToMagoCloud = useSignInToMagoCloud();

  if (projectOrigin !== "cloud" || !magoCloudUnavailableReason) return null;

  const isSignedOut = magoCloudUnavailableReason === "signed-out";

  return (
    <div
      role="alert"
      data-testid="cloud-project-unavailable-banner"
      className="flex w-full shrink-0 items-center gap-3 border-b border-glyph-error bg-element-tertiary px-4 py-2"
    >
      <CloudOffIcon className="text-glyph-error" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Text component="p" variant="sm" weight="semibold" color="glyph-error">
          {t(
            isSignedOut
              ? "cloudProjectUnavailable.signedOut.title"
              : "cloudProjectUnavailable.noNetwork.title"
          )}
        </Text>
        <Text component="p" variant="sm">
          {t(
            isSignedOut
              ? "cloudProjectUnavailable.signedOut.description"
              : "cloudProjectUnavailable.noNetwork.description"
          )}
        </Text>
      </div>
      {isSignedOut && (
        <MainButton
          size="sm"
          colorScheme="secondary"
          onPress={signInToMagoCloud}
        >
          {t("script_project.text_access_sign_in.label")}
        </MainButton>
      )}
    </div>
  );
};
