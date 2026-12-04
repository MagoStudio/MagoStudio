import { Dropdown } from "@components/Dropdown";
import { Text } from "@components/Text";
import {
  SCRIPT_PROJECT_ASPECT_RATIOS,
  ScriptProjectAspectRatioId,
  ScriptProjectResolutionId
} from "@domains/scriptProject/constants";
import {
  buildOutputSize,
  matchOutputSize
} from "@domains/scriptProject/utils/buildOutputSize";
import { findNearestSelectableResolutionId } from "@domains/scriptProject/utils/findNearestSelectableResolutionId";
import { useTranslation } from "react-i18next";

type Props = {
  outputSize: [number, number];
  isDisabled: boolean;
  onChange: (outputSize: [number, number]) => void;
  isAspectRatioHidden?: boolean;
  isResolutionHidden?: boolean;
  selectableResolutionIds?: [
    ScriptProjectResolutionId,
    ...ScriptProjectResolutionId[]
  ];
};

const DEFAULT_RESOLUTIONS: NonNullable<Props["selectableResolutionIds"]> = [
  "480p",
  "720p",
  "1080p"
];

export const ProjectOutputSizeControls: React.FC<Props> = ({
  outputSize,
  isDisabled,
  onChange,
  isAspectRatioHidden = false,
  isResolutionHidden = false,
  selectableResolutionIds
}) => {
  const { t } = useTranslation();
  const { aspectRatioId, resolutionId } = matchOutputSize(outputSize);
  const resolutions = selectableResolutionIds ?? DEFAULT_RESOLUTIONS;
  const offeredResolutionId = findNearestSelectableResolutionId({
    resolutionId,
    selectableResolutionIds: resolutions
  });

  return (
    <div className="flex flex-wrap items-end gap-3">
      {!isAspectRatioHidden && (
        <label className="flex flex-col gap-1">
          <Text variant="xs" color="glyph-secondary">
            {t("script_project.aspect_ratio_input.label")}
          </Text>
          <Dropdown
            aria-label={t("script_project.aspect_ratio_input.label")}
            isDisabled={isDisabled}
            selectedKey={aspectRatioId}
            items={SCRIPT_PROJECT_ASPECT_RATIOS.map((ratio) => ({
              key: ratio.id,
              label: ratio.id
            }))}
            onSelectionChange={(key) =>
              onChange(
                buildOutputSize(
                  String(key) as ScriptProjectAspectRatioId,
                  offeredResolutionId
                )
              )
            }
            className="w-28"
            data-testid="script-project-aspect-ratio"
          />
        </label>
      )}

      {!isResolutionHidden && (
        <label className="flex flex-col gap-1">
          <Dropdown
            aria-label={t("script_project.resolution_input.label")}
            isDisabled={isDisabled}
            selectedKey={offeredResolutionId}
            items={resolutions.map((id) => ({
              key: id,
              label: id
            }))}
            onSelectionChange={(key) =>
              onChange(
                buildOutputSize(
                  aspectRatioId,
                  String(key) as ScriptProjectResolutionId
                )
              )
            }
            className={selectableResolutionIds ? "w-23" : "w-28"}
            data-testid="script-project-resolution"
          />
        </label>
      )}
    </div>
  );
};
