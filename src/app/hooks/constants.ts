export type UserLocalStorageProjectSettings = {
  rangeMin?: number;
  rangeMax?: number;
};

export interface UserLocalStorage {
  copiedRenderSettingsAndEngine: Record<string, unknown> | undefined;
  pastDueDismissed?: boolean;
  unlimitedAlertDismissedTime?: number | null;
  appSidebarCollapsed?: boolean;
  appSidebarCollapsedOnSocialMediaCreator?: boolean;
}

export const defaultUserLocalStorage: UserLocalStorage = {
  copiedRenderSettingsAndEngine: undefined,
  pastDueDismissed: false,
  unlimitedAlertDismissedTime: null,
  appSidebarCollapsed: false,
  appSidebarCollapsedOnSocialMediaCreator: true
};
