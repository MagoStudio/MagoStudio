import { GhostButton } from "@components/GhostButton";
import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

import type { LocalTextModelProvider } from "../../../../../../../desktop/shared/contracts";

import { LocalTextProviderRadios } from "./LocalTextProviderRadios";
import { SettingsStatusMark } from "./SettingsStatusMark";

type Props = {
  textModelProvider: LocalTextModelProvider;
  cloudAvailable: boolean;
  onCloudSignIn?: () => void;
  onTextModelChange: (provider: LocalTextModelProvider) => void;
  textModelReady: boolean | null;
  textModelHint: string;
};

export const LocalTextProviderSettings = ({
  textModelProvider,
  cloudAvailable,
  onCloudSignIn,
  onTextModelChange,
  textModelReady,
  textModelHint
}: Props) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-2">
        <SettingsStatusMark
          ready={textModelReady}
          label={t("modelSettings.textProvider")}
        />
        <Text component="span" variant="xs" color="glyph-secondary">
          {t("modelSettings.textProvider")}
        </Text>
      </span>
      <LocalTextProviderRadios
        value={textModelProvider}
        onChange={onTextModelChange}
        cloudDisabled={Boolean(onCloudSignIn) || !cloudAvailable}
      />
      {textModelProvider === "cloud" && (
        <Text variant="xs" color="glyph-secondary">
          {t("modelSettings.localCaptionHint")}
        </Text>
      )}
      {onCloudSignIn && (
        <GhostButton className="self-start" onPress={onCloudSignIn}>
          {t("localSettings.hints.signInForCloud")}
        </GhostButton>
      )}
      {!onCloudSignIn && !cloudAvailable && (
        <Text variant="xs" color="glyph-secondary">
          {t("localSettings.hints.cloudUnavailable")}
        </Text>
      )}
      {textModelReady === false && (
        <Text variant="xs" color="glyph-error">
          {textModelHint}
        </Text>
      )}
    </div>
  );
};
