type Params = {
  availableWidth: number;
  contentWidth: number;
  settingsCollapsedAtContentWidth: number | null;
};

export const resolveSettingsCollapsedAtContentWidth = ({
  availableWidth,
  contentWidth,
  settingsCollapsedAtContentWidth
}: Params): number | null => {
  const areSettingsCollapsed = settingsCollapsedAtContentWidth !== null;

  if (!areSettingsCollapsed) {
    return contentWidth > availableWidth ? contentWidth : null;
  }

  return settingsCollapsedAtContentWidth <= availableWidth
    ? null
    : settingsCollapsedAtContentWidth;
};
