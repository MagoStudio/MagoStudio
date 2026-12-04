import { Icon } from "@components/Icon";
import { Input } from "@components/Input";
import { Text } from "@components/Text";
import { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent } from "storybook/test";

const INPUT_STROKE_RULE =
  "Stroke rule: the grey glyph-stroke-2 stroke appears on hover and on focus. Never blue.";

const meta = {
  title: "Inputs and control elements/Input",
  component: Input,
  parameters: {
    layout: "centered"
  },
  args: {
    "aria-label": "Frame",
    labelInside: "Frame",
    type: "number",
    defaultValue: 0,
    labelInsideEndAdornment: (
      <span className="flex items-center p-1 opacity-50">
        <Icon
          iconSet="16-filled"
          iconName="info"
          className="text-glyph-tertiary"
          aria-label="Frame information"
        />
      </span>
    )
  },
  decorators: [
    (Story) => (
      <div className="flex w-[266px] flex-col gap-3">
        <Story />
        <Text variant="2xs" color="glyph-tertiary">
          {INPUT_STROKE_RULE}
        </Text>
      </div>
    )
  ]
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LabelInsideDefault: Story = {
  name: "Label inside — Default"
};

export const LabelInsideActive: Story = {
  name: "Label inside — Active (Focus) — grey stroke",
  play: async () => {
    await userEvent.tab();
  }
};

export const LabelInsideDisabled: Story = {
  name: "Label inside — Disabled",
  args: { disabled: true }
};
