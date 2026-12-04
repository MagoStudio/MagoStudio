import { measureTabListClippedWidth } from "@home/script-project/components/utils/measureTabListClippedWidth";
import { TAB_ROW_ATTRIBUTE } from "@home/script-project/components/utils/scriptProjectTabRowAttributes";
import { useMountEffect } from "@hooks/useMountEffect";
import { resolveSettingsCollapsedAtContentWidth } from "@utils/resolveSettingsCollapsedAtContentWidth";
import { RefObject, useState } from "react";

type Params = {
  toolbarRef: RefObject<HTMLDivElement>;
  contentRef: RefObject<HTMLDivElement>;
};

export const useAreTabToolbarSettingsCollapsed = ({
  toolbarRef,
  contentRef
}: Params): boolean => {
  const [settingsCollapsedAtContentWidth, setSettingsCollapsedAtContentWidth] =
    useState<number | null>(null);

  useMountEffect(() => {
    const toolbar = toolbarRef.current;
    const content = contentRef.current;
    const tabRow = toolbar.closest(`[${TAB_ROW_ATTRIBUTE}]`);

    const updateSettingsCollapse = () =>
      setSettingsCollapsedAtContentWidth((collapsedAtContentWidth) =>
        resolveSettingsCollapsedAtContentWidth({
          availableWidth:
            toolbar.clientWidth - measureTabListClippedWidth(tabRow),
          contentWidth: content.offsetWidth,
          settingsCollapsedAtContentWidth: collapsedAtContentWidth
        })
      );

    const resizeObserver = new ResizeObserver(updateSettingsCollapse);
    [toolbar, content, tabRow].forEach(
      (element) => element && resizeObserver.observe(element)
    );
    return () => resizeObserver.disconnect();
  });

  return settingsCollapsedAtContentWidth !== null;
};
