import { NavbarCreditBalanceLink } from "@home/components/Navbar/NavbarCreditBalanceLink";
import { NavbarProjectActions } from "@home/components/Navbar/NavbarProjectActions";
import { NavbarProjectTitle } from "@home/components/Navbar/NavbarProjectTitle";
import { NavbarScriptProjectStats } from "@home/components/Navbar/NavbarScriptProjectStats";
import { NavigationBreadcrumb } from "@home/components/Navbar/NavigationBreadcrumb";
import { SocialMediaCreatorMobileBackButton } from "@home/social-media-creator/components/SocialMediaCreatorMobileBackButton";
import { SocialMediaCreatorNewProjectButton } from "@home/social-media-creator/components/SocialMediaCreatorNewProjectButton";
import { isSocialMediaCreatorProjectPathname } from "@home/social-media-creator/utils/isSocialMediaCreatorProjectPathname";
import { usePathname } from "next/navigation";

import { isProjectBarRoute } from "./utils/isProjectBarRoute";

export const ProjectBar: React.FC = () => {
  const pathname = usePathname();

  if (!isProjectBarRoute(pathname ?? "")) return null;
  const isSocialMediaCreatorProjectPage = isSocialMediaCreatorProjectPathname(
    pathname ?? ""
  );

  return (
    <header className="relative z-10 w-full bg-surface-primary">
      <nav className="relative flex items-center h-toolbar text-glyph-secondary border-b border-glyph-invert-main">
        {isSocialMediaCreatorProjectPage && (
          <div className="order-last flex shrink-0 items-center pr-3 max-sm:empty:hidden sm:order-none sm:pr-0 sm:pl-3">
            <SocialMediaCreatorNewProjectButton />
          </div>
        )}
        <div className="flex justify-start items-center min-w-0 h-full">
          {isSocialMediaCreatorProjectPage && (
            <div className="flex items-center pl-2 sm:hidden">
              <SocialMediaCreatorMobileBackButton />
            </div>
          )}
          <NavigationBreadcrumb />
          <NavbarProjectActions />
        </div>
        <NavbarProjectTitle />
        <NavbarScriptProjectStats />
        {isSocialMediaCreatorProjectPage && (
          <div className="ml-auto flex h-full shrink-0 items-center">
            <NavbarCreditBalanceLink />
          </div>
        )}
      </nav>
    </header>
  );
};
