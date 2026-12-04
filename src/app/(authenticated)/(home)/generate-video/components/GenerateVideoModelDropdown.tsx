import { DropdownWithLabelInside } from "@components/DropdownWithLabelInside";
import { useTranslation } from "react-i18next";

import {
  GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL,
  GenerateVideoModel
} from "../constants";
import { useAvailableGenerateVideoModels } from "../hooks/useAvailableGenerateVideoModels";

type Props = {
  model: GenerateVideoModel;
  onModelChange: (nextModelValue: string) => void;
};

export const GenerateVideoModelDropdown: React.FC<Props> = ({
  model,
  onModelChange
}) => {
  const { t } = useTranslation();

  const modelItems = useAvailableGenerateVideoModels().map(
    (generateVideoModel) => ({
      key: generateVideoModel,
      label:
        GENERATE_VIDEO_MODEL_DEFINITION_BY_MODEL[generateVideoModel].displayName
    })
  );

  return (
    <DropdownWithLabelInside
      className="w-full min-w-0"
      label={t("generate_video_page.model.label")}
      value={model}
      onChange={(nextModelKey) => onModelChange(String(nextModelKey))}
      items={modelItems}
      data-testid="generate-video-model-dropdown"
    />
  );
};
