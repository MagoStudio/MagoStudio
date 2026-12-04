import { describe, expect, it } from "vitest";

import { measureTabListClippedWidth } from "./measureTabListClippedWidth";
import { TAB_LIST_SCROLLER_ATTRIBUTE } from "./scriptProjectTabRowAttributes";

const buildTabRowWithScroller = ({
  scrollWidth,
  clientWidth
}: {
  scrollWidth: number;
  clientWidth: number;
}) => {
  const tabRow = document.createElement("div");
  const tabListScroller = document.createElement("div");
  tabListScroller.setAttribute(TAB_LIST_SCROLLER_ATTRIBUTE, "");
  Object.defineProperty(tabListScroller, "scrollWidth", { value: scrollWidth });
  Object.defineProperty(tabListScroller, "clientWidth", { value: clientWidth });
  tabRow.append(tabListScroller);
  return tabRow;
};

describe("measureTabListClippedWidth", () => {
  it("returns how much of the tab list is scrolled out of view", () => {
    const tabRow = buildTabRowWithScroller({
      scrollWidth: 500,
      clientWidth: 320
    });
    expect(measureTabListClippedWidth(tabRow)).toBe(180);
  });

  it("is zero when the tab list fits", () => {
    const tabRow = buildTabRowWithScroller({
      scrollWidth: 320,
      clientWidth: 320
    });
    expect(measureTabListClippedWidth(tabRow)).toBe(0);
  });

  it("is zero without a tab row or a tab list scroller", () => {
    expect(measureTabListClippedWidth(null)).toBe(0);
    expect(measureTabListClippedWidth(document.createElement("div"))).toBe(0);
  });
});
