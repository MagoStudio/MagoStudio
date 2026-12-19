import { isSocialMediaCreatorProjectPathname } from "@home/social-media-creator/utils/isSocialMediaCreatorProjectPathname";
import { usePathname } from "next/navigation";

import { UserLocalStorage } from "../constants";

import { useUserLocalStorage } from "./useUserLocalStorage";

const appSidebarCollapsedKey = "appSidebarCollapsed";
const appSidebarCollapsedOnSocialMediaCreatorKey =
  "appSidebarCollapsedOnSocialMediaCreator";

export const useAppSidebarCollapse = () => {
  const pathname = usePathname();
  const isOnSocialMediaCreatorChat = isSocialMediaCreatorProjectPathname(
    pathname ?? ""
  );
  const [isAppSidebarCollapsed, setIsAppSidebarCollapsed] = useUserLocalStorage<
    UserLocalStorage[typeof appSidebarCollapsedKey]
  >(appSidebarCollapsedKey, false);
  const [
    isAppSidebarCollapsedOnSocialMediaCreator,
    setIsAppSidebarCollapsedOnSocialMediaCreator
  ] = useUserLocalStorage<
    UserLocalStorage[typeof appSidebarCollapsedOnSocialMediaCreatorKey]
  >(appSidebarCollapsedOnSocialMediaCreatorKey, true);

  if (isOnSocialMediaCreatorChat)
    return {
      isAppSidebarCollapsed: Boolean(isAppSidebarCollapsedOnSocialMediaCreator),
      toggleAppSidebarCollapse: () =>
        setIsAppSidebarCollapsedOnSocialMediaCreator(
          (wasAppSidebarCollapsed) => !wasAppSidebarCollapsed
        )
    };

  return {
    isAppSidebarCollapsed: Boolean(isAppSidebarCollapsed),
    toggleAppSidebarCollapse: () =>
      setIsAppSidebarCollapsed(
        (wasAppSidebarCollapsed) => !wasAppSidebarCollapsed
      )
  };
};
