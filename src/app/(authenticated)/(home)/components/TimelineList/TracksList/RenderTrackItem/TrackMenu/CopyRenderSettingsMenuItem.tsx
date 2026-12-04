import { MenuItem } from "@components/MenuItem";
import { MenuItemButton } from "@components/MenuItemButton";
import { MenuItemText } from "@components/MenuItemText";
import { useSelectedProjectType } from "@domains/project/useSelectedProjectType";
import { getTrackRenderSettings } from "@domains/track/utils/getTrackRenderSettings";
import { getTrackSources } from "@domains/track/utils/getTrackSources";
import { useIsTeamMember } from "@hooks/userLocalStorage";
import { useCopiedRenderSettings } from "@hooks/userLocalStorage/useCopiedRenderSettings";
import { Layer } from "@schemas/layer";
import { useToast } from "@store/useToast";
import { useTranslation } from "react-i18next";

interface CopyRenderSettingsMenuItemProps {
  textToVideo?: boolean;
  track: Layer;
  onClose: () => void;
}

export const CopyRenderSettingsMenuItem: React.FC<
  CopyRenderSettingsMenuItemProps
> = ({ track, onClose, textToVideo }) => {
  const { t } = useTranslation();
  const { setCopiedRenderSettings } = useCopiedRenderSettings();
  const { showToast } = useToast();
  const isTeamMember = useIsTeamMember();
  const renderSettings = getTrackRenderSettings(track);
  const selectedProjectType = useSelectedProjectType();
  const projectTypeStamp = selectedProjectType && {
    projectType: selectedProjectType
  };

  if ((!isTeamMember && !textToVideo) || (!renderSettings && !textToVideo)) {
    return null;
  }

  const handleCopy = async () => {
    onClose();
    if (!renderSettings) return;
    const payload = textToVideo
      ? {
          ...renderSettings,
          sources: getTrackSources(track)?.images ?? undefined,
          ...projectTypeStamp
        }
      : { ...renderSettings, ...projectTypeStamp };
    if (textToVideo) setCopiedRenderSettings(payload);
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    } catch {
      showToast({
        message: t("notifications.failed_to_copy_settings.description")
      });
      return;
    }
    showToast({
      message: t("notifications.copied_to_clipboard.description")
    });
  };

  return (
    <MenuItem>
      <MenuItemButton disabled={!renderSettings} onClick={handleCopy}>
        <MenuItemText
          title={t("actions.copy_render_settings.label")}
          titleColor="glyph-secondary"
        />
      </MenuItemButton>
    </MenuItem>
  );
};
