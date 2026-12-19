import { CutShotVersion } from "@schemas/scriptProject";
import { useTranslation } from "react-i18next";

import { describeCutShotVersionRenderSettings } from "./utils/describeCutShotVersionRenderSettings";

export const useCutShotVersionRenderSettingsLabel = (
  version: Pick<CutShotVersion, "render_spec">
): string | undefined => {
  const { t } = useTranslation();
  const { engineLabelKey, qualityLabel, isScenePreview } =
    describeCutShotVersionRenderSettings(version);
  const renderedWithLabelKey = isScenePreview
    ? "script_project.version_preview.label"
    : engineLabelKey;
  const renderSettingsParts = [
    renderedWithLabelKey ? t(renderedWithLabelKey) : undefined,
    qualityLabel
  ].filter((part) => part !== undefined);
  return renderSettingsParts.length
    ? renderSettingsParts.join(" · ")
    : undefined;
};
