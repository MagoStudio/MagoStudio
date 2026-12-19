import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { Popover } from "@components/Popover";
import { DialogTrigger } from "react-aria-components/Dialog";

interface Props {
  ariaLabel: string;
  testId: string;
  children: React.ReactNode;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}

export const ToolbarSettingsPopover: React.FC<Props> = ({
  ariaLabel,
  testId,
  children,
  isOpen,
  onOpenChange
}) => (
  <DialogTrigger isOpen={isOpen} onOpenChange={onOpenChange}>
    <IconActionButton
      aria-label={ariaLabel}
      size="sm"
      variant="dark"
      icon={<Icon iconSet="24" iconName="render-settings" />}
      data-testid={testId}
    />
    <Popover
      placement="bottom"
      isNonModal={false}
      variant="neutral"
      aria-label={ariaLabel}
    >
      <div
        className="flex flex-col items-start gap-3"
        data-testid={`${testId}-panel`}
        onBlurCapture={(event) => {
          // A save can disable the dropdown before its listbox restores focus.
          const dialog =
            event.currentTarget.closest<HTMLElement>('[role="dialog"]');
          requestAnimationFrame(() => {
            if (dialog?.isConnected && document.activeElement === document.body)
              dialog.focus();
          });
        }}
      >
        {children}
      </div>
    </Popover>
  </DialogTrigger>
);
