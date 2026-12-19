import { DropdownWithLabelInside } from "@components/DropdownWithLabelInside";

const NO_VALUE_KEY = "none";

type Props<OptionValue extends string | null> = {
  label: string;
  options: OptionValue[];
  value: OptionValue;
  labelForNoValue?: string;
  onChange: (nextValue: OptionValue) => void;
  testId: string;
};

export const ShortRenderSettingDropdown = <OptionValue extends string | null>({
  label,
  options,
  value,
  labelForNoValue = "",
  onChange,
  testId
}: Props<OptionValue>) => (
  <DropdownWithLabelInside
    label={label}
    selectedKey={value ?? NO_VALUE_KEY}
    items={options.map((option) => ({
      key: option ?? NO_VALUE_KEY,
      label: option ?? labelForNoValue
    }))}
    onSelectionChange={(selectedKey) => {
      const selectedOption = options.find(
        (option) => (option ?? NO_VALUE_KEY) === selectedKey
      );
      if (selectedOption !== undefined) onChange(selectedOption);
    }}
    className="w-56"
    data-testid={testId}
  />
);
