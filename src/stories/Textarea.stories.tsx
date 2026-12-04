import { Text } from "@components/Text";
import { Textarea } from "@components/Textarea";
import { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";

const TEXTAREA_STROKE_RULE =
  "Stroke rule: no stroke on hover. The grey glyph-stroke-2 stroke appears only on focus. Never blue.";

const meta = {
  title: "Inputs and control elements/Textarea",
  component: Textarea,
  parameters: {
    layout: "centered"
  },
  args: {
    "aria-label": "Prompt"
  },
  decorators: [
    (Story) => (
      <div className="flex w-[428px] flex-col gap-3">
        <Story />
        <Text variant="2xs" color="glyph-tertiary">
          {TEXTAREA_STROKE_RULE}
        </Text>
      </div>
    )
  ]
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { defaultValue: "A rendered prompt" }
};

export const Hint: Story = {
  args: { placeholder: "Write your prompt here" }
};

export const Hover: Story = {
  name: "Hover — no stroke",
  args: { defaultValue: "A rendered prompt" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByRole("textbox"));
  }
};

export const Active: Story = {
  name: "Active (Focus) — grey stroke",
  args: { defaultValue: "A rendered prompt" },
  play: async () => {
    await userEvent.tab();
  }
};

export const Disabled: Story = {
  args: { defaultValue: "A rendered prompt", disabled: true }
};

export const ErrorState: Story = {
  args: { severity: "error", defaultValue: "Broken prompt" }
};

export const Skeleton: Story = {
  args: { skeleton: true },
  decorators: [
    (Story) => (
      <div className="w-[428px]">
        <Story />
      </div>
    )
  ]
};
