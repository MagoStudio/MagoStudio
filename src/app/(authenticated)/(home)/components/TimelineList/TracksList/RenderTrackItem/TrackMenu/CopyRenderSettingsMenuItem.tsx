import { MenuItem } from "@components/MenuItem";
import { MenuItemButton } from "@components/MenuItemButton";
import { MenuItemText } from "@components/MenuItemText";
import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useSelectedProjectType } from "@domains/project/useSelectedProjectType";
import { getTrackAssetData } from "@domains/track/utils/getTrackAssetData";
import { getTrackAssetId } from "@domains/track/utils/getTrackAssetId";
import { getTrackReferenceAudioSources } from "@domains/track/utils/getTrackReferenceAudioSources";
import { getTrackReferenceImageIds } from "@domains/track/utils/getTrackReferenceImageIds";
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
  const sourceDraftId = getTrackAssetData(track)?.source_draft_asset_id;
  const projectId = useSelectedProjectId();
  const { data: sourceDraft } = useProject(
    sourceDraftId ? projectId : undefined,
    (project) =>
      project.timelines
        ?.find((shot) => shot.id === track.timeline_id)
        ?.layers.find(
          (candidate) => getTrackAssetId(candidate) === sourceDraftId
        )
  );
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
    const trackSourceImages =
      getTrackSources(track)?.images ??
      (sourceDraftId
        ? getTrackReferenceImageIds(track, sourceDraft).map((asset_id) => ({
            asset_id,
            type: "reference_frame" as const
          }))
        : undefined);
    const trackSourceAudios = getTrackReferenceAudioSources(track, sourceDraft);
    const hasTrackSources =
      trackSourceImages !== undefined || trackSourceAudios.length > 0;
    const payload = textToVideo
      ? {
          ...renderSettings,
          sources: hasTrackSources
            ? [...(trackSourceImages ?? []), ...trackSourceAudios]
            : undefined,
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
