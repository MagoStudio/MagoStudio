import { useAreTabToolbarSettingsCollapsed } from "@home/script-project/hooks/useAreTabToolbarSettingsCollapsed";
import { useRef } from "react";

import { ToolbarSettingsPopover } from "./ToolbarSettingsPopover";

type Props = {
  settings: React.ReactNode;
  actions: React.ReactNode;
  settingsAriaLabel: string;
  settingsTestId: string;
};

export const CollapsibleSettingsToolbar: React.FC<Props> = ({
  settings,
  actions,
  settingsAriaLabel,
  settingsTestId
}) => {
  const toolbarRef = useRef<HTMLDivElement>(null!);
  const contentRef = useRef<HTMLDivElement>(null!);
  const areSettingsCollapsed = useAreTabToolbarSettingsCollapsed({
    toolbarRef,
    contentRef
  });
  const hasSettings = !!settings;

  return (
    <div
      ref={toolbarRef}
      className="flex min-w-0 flex-1 items-center justify-end"
    >
      <div
        ref={contentRef}
        className="flex shrink-0 items-center gap-3 max-md:gap-1"
      >
        {hasSettings &&
          (areSettingsCollapsed ? (
            <ToolbarSettingsPopover
              ariaLabel={settingsAriaLabel}
              testId={settingsTestId}
            >
              {settings}
            </ToolbarSettingsPopover>
          ) : (
            settings
          ))}
        {actions}
      </div>
    </div>
  );
};
