import { ControlLabel } from "@components/ControlLabel";
import { InfoTooltipIcon } from "@components/InfoTooltipIcon";
import { Switcher, SwitcherOption } from "@components/Switcher";
import { useTranslation } from "react-i18next";

import { RenderSettingComponentProps } from "./interface";

export const HappyWanQualitySwitcher: React.FC<
  RenderSettingComponentProps<boolean>
> = ({
  setValue,
  name,
  value,
  label,
  ariaLabel,
  isDisabled,
  tooltip,
  tooltipImage,
  onValueChange
}) => {
  const { t } = useTranslation();

  const qualityOptions: SwitcherOption<boolean>[] = [
    {
      label: t("script_project.happy_wan_quality_input.high_option.label"),
      value: false
    },
    {
      label: t("script_project.happy_wan_quality_input.ultra_option.label"),
      value: true
    }
  ];
  const isPrimeSelected = value ?? false;

  const selectOption = (option: SwitcherOption<boolean>) => {
    setValue(option.value);
    onValueChange?.(name, option.value);
  };

  return (
    <div className="group grid grid-cols-12 gap-4 items-center">
      <div className="col-span-5">
        <ControlLabel labelColor="glyph-tertiary" label={label} />
      </div>
      <div className="col-span-7 flex items-center gap-1 py-0.5 pr-2">
        <div className="flex-1" data-testid={`${name}-quality-switcher`}>
          <Switcher
            fullWidth
            ariaLabel={ariaLabel}
            isDisabled={isDisabled}
            options={qualityOptions}
            isOptionSelected={(option) => option.value === isPrimeSelected}
            onOptionClick={selectOption}
          />
        </div>
        {tooltip && (
          <InfoTooltipIcon
            tooltip={tooltip}
            tooltipImage={tooltipImage}
            labelColor="glyph-tertiary"
          />
        )}
      </div>
    </div>
  );
};
