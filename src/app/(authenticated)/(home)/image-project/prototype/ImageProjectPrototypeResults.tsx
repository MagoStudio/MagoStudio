import type { ImageProjectReuseSettings } from "@domains/imageProject/utils/buildImageProjectReuseSettings";
import type { LocalSheetRenderModel } from "@domains/scriptProject/constants";
import { Clip } from "@schemas/clip";
import { useTranslation } from "react-i18next";

import { ImageProjectPrototypeEmptyState } from "./ImageProjectPrototypeEmptyState";
import { ImageProjectSettingsTab } from "./imageProjectSettingsTab";
import { ImageResultPrototypeCard } from "./ImageResultPrototypeCard";

type Props = {
  resultClipsNewestFirst: Clip[];
  onSelectedSettingsTabChange: (settingsTab: ImageProjectSettingsTab) => void;
  localModels: LocalSheetRenderModel[];
  onReuseSettings: (settings: ImageProjectReuseSettings) => void;
  isAnyImageUploading: boolean;
};

export const ImageProjectPrototypeResults: React.FC<Props> = ({
  resultClipsNewestFirst,
  onSelectedSettingsTabChange,
  localModels,
  onReuseSettings,
  isAnyImageUploading
}) => {
  const { t } = useTranslation();

  if (resultClipsNewestFirst.length === 0) {
    return <ImageProjectPrototypeEmptyState />;
  }

  return (
    <div className="h-full w-full overflow-y-auto scrollbar-custom p-4">
      <ul
        aria-label={t("titles.generated_images.label")}
        className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5"
      >
        {resultClipsNewestFirst.map((resultClip) => (
          <li key={resultClip.id}>
            <ImageResultPrototypeCard
              resultClip={resultClip}
              onSelectedSettingsTabChange={onSelectedSettingsTabChange}
              localModels={localModels}
              onReuseSettings={onReuseSettings}
              isAnyImageUploading={isAnyImageUploading}
            />
          </li>
        ))}
      </ul>
    </div>
  );
};
