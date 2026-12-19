import { Badge } from "@components/Badge";
import {
  readSheetImageVersionSettings,
  SheetImageVersionSettings
} from "@domains/scriptProject/utils/readSheetImageVersionSettings";
import { SheetImage } from "@schemas/scriptProject";
import { useTranslation } from "react-i18next";

import { SheetImageDescription } from "./SheetImageDescription";
import { SheetImageVersionSettingsList } from "./SheetImageVersionSettingsList";
import { VersionSettingsHeader } from "./VersionSettingsHeader";

type Props = {
  projectId: string | undefined;
  image: SheetImage;
  seedDescription: string;
  versionName: string;
  isBusy: boolean;
  isDescribing: boolean;
  onReuseSettings: (versionSettings: SheetImageVersionSettings) => void;
  onDescribeFromImage: () => void;
};

export const SheetImageInputsPanel: React.FC<Props> = ({
  projectId,
  image,
  seedDescription,
  versionName,
  isBusy,
  isDescribing,
  onReuseSettings,
  onDescribeFromImage
}) => {
  const { t } = useTranslation();
  const versionSettings = readSheetImageVersionSettings(image);

  return (
    <div
      data-testid={`sheet-image-inputs-${image.asset_id}`}
      className="flex max-w-sm flex-col gap-3"
    >
      <VersionSettingsHeader
        versionName={versionName}
        onReuseSettings={
          versionSettings ? () => onReuseSettings(versionSettings) : undefined
        }
        isReuseSettingsDisabled={isBusy}
        reuseSettingsTestId={`sheet-image-reuse-${image.asset_id}`}
      />
      {image.source === "upload" && (
        <Badge
          glyphColor="glyph-primary"
          className="h-auto min-w-0 self-start bg-element-primary px-1 text-2xs"
          data-testid={`sheet-image-uploaded-${image.asset_id}`}
        >
          {t("script_project.uploaded_badge.label")}
        </Badge>
      )}
      <SheetImageVersionSettingsList versionSettings={versionSettings} />
      <SheetImageDescription
        projectId={projectId}
        assetId={image.asset_id}
        description={image.description}
        hasDescription={image.has_description}
        seedDescription={seedDescription}
        isBusy={isBusy}
        isDescribing={isDescribing}
        onDescribeFromImage={onDescribeFromImage}
      />
    </div>
  );
};
