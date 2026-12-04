import { describe, expect, it } from "vitest";

import { resolveSettingsCollapsedAtContentWidth } from "./resolveSettingsCollapsedAtContentWidth";

describe("resolveSettingsCollapsedAtContentWidth", () => {
  it("keeps the settings inline while the content fits", () => {
    expect(
      resolveSettingsCollapsedAtContentWidth({
        availableWidth: 800,
        contentWidth: 640,
        settingsCollapsedAtContentWidth: null
      })
    ).toBeNull();
  });

  it("collapses the settings and remembers the inline width once the content overflows", () => {
    expect(
      resolveSettingsCollapsedAtContentWidth({
        availableWidth: 600,
        contentWidth: 640,
        settingsCollapsedAtContentWidth: null
      })
    ).toBe(640);
  });

  it("keeps the settings collapsed until the remembered inline width fits again", () => {
    expect(
      resolveSettingsCollapsedAtContentWidth({
        availableWidth: 639,
        contentWidth: 240,
        settingsCollapsedAtContentWidth: 640
      })
    ).toBe(640);
  });

  it("expands the settings once the remembered inline width fits", () => {
    expect(
      resolveSettingsCollapsedAtContentWidth({
        availableWidth: 640,
        contentWidth: 240,
        settingsCollapsedAtContentWidth: 640
      })
    ).toBeNull();
  });
});
