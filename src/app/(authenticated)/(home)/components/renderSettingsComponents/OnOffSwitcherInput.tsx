import { ControlLabel } from "@components/ControlLabel";
import { InfoTooltipIcon } from "@components/InfoTooltipIcon";
import { Switcher, SwitcherOption } from "@components/Switcher";
import { useTranslation } from "react-i18next";

import { RenderSettingComponentProps } from "./interface";

export const OnOffSwitcherInput: React.FC<
  RenderSettingComponentProps<boolean>
> = ({
  setValue,
  name,
  value,
  label,
  tooltip,
  tooltipImage,
  onValueChange
}) => {
  const { t } = useTranslation();

  const onOffOptions: SwitcherOption<boolean>[] = [
    { label: t("actions.switch_on.label"), value: true },
    { label: t("actions.switch_off.label"), value: false }
  ];
  const isSettingOn = value ?? false;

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
        <div className="flex-1" data-testid={`${name}-on-off-switcher`}>
          <Switcher
            fullWidth
            options={onOffOptions}
            isOptionSelected={(option) => option.value === isSettingOn}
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
