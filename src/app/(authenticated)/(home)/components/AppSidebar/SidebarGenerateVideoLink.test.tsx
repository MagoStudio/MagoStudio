import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { SidebarGenerateVideoLink } from "./SidebarGenerateVideoLink";

const FORCE_NON_TEAM_MEMBER_KEY = "mago_dev_force_non_team_member_override";

const navigation = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname
}));

const renderAt = (pathname: string) => {
  navigation.pathname = pathname;
  return renderWithProviders(<SidebarGenerateVideoLink />);
};

describe("SidebarGenerateVideoLink", () => {
  afterEach(() => {
    navigation.pathname = "/";
    localStorage.removeItem(FORCE_NON_TEAM_MEMBER_KEY);
  });

  it("gives every user a Generate video link to the Generate video projects list", () => {
    renderAt("/");

    const generateVideoLink = screen.getByRole("link", {
      name: "Generate video"
    });
    expect(generateVideoLink).toHaveAttribute(
      "href",
      "/generate-video/projects"
    );
    expect(generateVideoLink).not.toHaveAttribute("aria-current");
  });

  it.each(["/generate-video/projects/", "/generate-video/"])(
    "marks the link as the current page on %s",
    (pathname) => {
      renderAt(pathname);

      expect(
        screen.getByRole("link", { name: "Generate video" })
      ).toHaveAttribute("aria-current", "page");
    }
  );

  it("shows the link to users who are not team members too", () => {
    localStorage.setItem(FORCE_NON_TEAM_MEMBER_KEY, "true");
    renderAt("/");

    expect(
      screen.getByRole("link", { name: "Generate video" })
    ).toBeInTheDocument();
  });
});
