import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { SidebarProjectTypeLinks } from "./SidebarProjectTypeLinks";

const navigation = vi.hoisted(() => ({
  pathname: "/",
  searchParams: new URLSearchParams()
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useSearchParams: () => navigation.searchParams
}));

const renderAt = (pathname: string, search = "") => {
  navigation.pathname = pathname;
  navigation.searchParams = new URLSearchParams(search);
  return renderWithProviders(<SidebarProjectTypeLinks />);
};

describe("SidebarProjectTypeLinks", () => {
  beforeEach(() => {
    navigation.pathname = "/";
    navigation.searchParams = new URLSearchParams();
  });

  it("lists the links in the Home tools order, as text only", () => {
    renderAt("/");

    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent)
    ).toEqual([
      "Mago Stories",
      "Mago Director",
      "Video to Video",
      "Generate image"
    ]);
    screen.getAllByRole("listitem").forEach((item) => {
      expect(within(item).queryByRole("img")).toBeNull();
      expect(item.querySelector("svg")).toBeNull();
    });
  });

  it("links each available project type to its list page", () => {
    renderAt("/");

    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getByRole("link", { name: "Mago Director" })).toHaveAttribute(
      "href",
      "/projects?type=script_to_shots"
    );
    expect(
      screen.getByRole("link", { name: "Generate image" })
    ).toHaveAttribute("href", "/projects?type=image");
    expect(screen.getByRole("link", { name: "Mago Stories" })).toHaveAttribute(
      "href",
      "/social-media-creator/projects"
    );
  });

  it("shows Image to users who are not team members too", () => {
    window.localStorage.setItem(
      "mago_dev_force_non_team_member_override",
      "true"
    );
    renderAt("/");

    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent)
    ).toEqual([
      "Mago Stories",
      "Mago Director",
      "Video to Video",
      "Generate image"
    ]);
    window.localStorage.removeItem("mago_dev_force_non_team_member_override");
  });

  it("marks Image as the current page on the Image project page", () => {
    renderAt("/image-project", "projectId=project-1");

    expect(
      screen.getByRole("link", { name: "Generate image" })
    ).toHaveAttribute("aria-current", "page");
  });

  it("marks the list page's type as the current page", () => {
    renderAt("/projects/", "type=script_to_shots");

    expect(screen.getByRole("link", { name: "Mago Director" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(
      screen.getByRole("link", { name: "Video to Video" })
    ).not.toHaveAttribute("aria-current");
  });

  it("marks Script while a Script Project is open", () => {
    renderAt("/script-project/", "projectId=p1");

    expect(screen.getByRole("link", { name: "Mago Director" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("marks Mago Stories as the current page on its own page, and no project type", () => {
    renderAt("/social-media-creator/", "projectId=p1");

    expect(screen.getByRole("link", { name: "Mago Stories" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(
      screen.getByRole("link", { name: "Mago Director" })
    ).not.toHaveAttribute("aria-current");
  });

  it("marks nothing on the home page", () => {
    renderAt("/");

    screen.getAllByRole("link").forEach((link) => {
      expect(link).not.toHaveAttribute("aria-current");
    });
  });
});
