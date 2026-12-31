import { BrowserSignInDialog } from "@app/components/BrowserSignInDialog/BrowserSignInDialog";
import { Meta, StoryObj } from "@storybook/react-vite";

const meta: Meta<typeof BrowserSignInDialog> = {
  title: "Components/BrowserSignInDialog",
  component: BrowserSignInDialog,
  args: { onCancel: () => undefined }
};

export default meta;

export const Default: StoryObj<typeof BrowserSignInDialog> = {};
