import { TAB_LIST_SCROLLER_ATTRIBUTE } from "./scriptProjectTabRowAttributes";

export const measureTabListClippedWidth = (tabRow: Element | null) => {
  const tabListScroller = tabRow?.querySelector(
    `[${TAB_LIST_SCROLLER_ATTRIBUTE}]`
  );
  if (!tabListScroller) return 0;
  return tabListScroller.scrollWidth - tabListScroller.clientWidth;
};
