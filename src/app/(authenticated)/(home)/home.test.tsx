import { QueryClient } from "@tanstack/react-query";
import { screen, within } from "@testing-library/react";
import { createProjectListData } from "@tests/factories/projectList";
import { mockServer } from "@tests/fixtures/handlers";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, test, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import HomePage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn()
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams()
}));

const FORCE_NON_TEAM_MEMBER_KEY = "mago_dev_force_non_team_member_override";

const renderHomePageAsNonTeamMember = () => {
  window.localStorage.setItem(FORCE_NON_TEAM_MEMBER_KEY, "true");
  return renderWithProviders(<HomePage />);
};

describe("Homepage", () => {
  afterEach(() => {
    window.localStorage.removeItem(FORCE_NON_TEAM_MEMBER_KEY);
  });

  test("A team member sees a card for every tool, Mago Stories and Mago Director first", () => {
    renderWithProviders(<HomePage />);

    const toolsBlock = screen.getByRole("region", { name: "Tools" });

    expect(
      within(toolsBlock)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual([
      "Mago Stories",
      "Mago Director",
      "Video to Video",
      "Generate image",
      "Generate video"
    ]);
    expect(
      within(toolsBlock)
        .getAllByRole("link")
        .map((toolLink) => toolLink.getAttribute("href"))
    ).toEqual([
      "/social-media-creator/projects",
      "/projects?type=script_to_shots",
      "/projects?type=timeline",
      "/projects?type=image",
      "/generate-video/projects"
    ]);
  });

  test("Anyone else sees the same tools, Image included", () => {
    renderHomePageAsNonTeamMember();

    const toolsBlock = screen.getByRole("region", { name: "Tools" });

    expect(
      within(toolsBlock)
        .getAllByRole("link")
        .map((toolLink) => toolLink.getAttribute("href"))
    ).toEqual([
      "/social-media-creator/projects",
      "/projects?type=script_to_shots",
      "/projects?type=timeline",
      "/projects?type=image",
      "/generate-video/projects"
    ]);
    expect(within(toolsBlock).queryByText("Coming soon")).toBeNull();
  });

  test("The Generate video card describes text-to-video", () => {
    renderWithProviders(<HomePage />);

    const generateVideoLink = within(
      screen.getByRole("region", { name: "Tools" })
    ).getByRole("link", { name: /Generate video/ });

    expect(generateVideoLink).toHaveTextContent(
      "Describe a shot and generate a video clip."
    );
  });

  test("A user who is not a team member also gets the Generate video link", () => {
    localStorage.setItem(FORCE_NON_TEAM_MEMBER_KEY, "true");
    renderWithProviders(<HomePage />);

    expect(
      within(screen.getByRole("region", { name: "Tools" })).getByRole("link", {
        name: /Generate video/
      })
    ).toHaveAttribute("href", "/generate-video/projects");
  });

  test("User sees the YouTube tutorials and Discord cards", () => {
    renderWithProviders(<HomePage />);

    expect(screen.getByText("Check our YouTube tutorials")).toBeVisible();
    expect(screen.getByRole("link", { name: "Open YouTube" })).toHaveAttribute(
      "href",
      "https://www.youtube.com/playlist?list=PLDRNG_57XYmYBCTxohrfF0Ff8G5200Yxx"
    );
    expect(screen.getByRole("link", { name: "Open Discord" })).toBeVisible();
  });

  test("User sees their recent projects, with no Create project tile", async () => {
    mockServer.use(
      http.get("**/projects/homepage/list", () =>
        HttpResponse.json(
          createProjectListData(2, { name: "Test Project", type: "timeline" })
        )
      )
    );

    renderWithProviders(<HomePage />, { queryClient: new QueryClient() });

    const projectTitles = await screen.findAllByText("Test Project");
    expect(projectTitles).toHaveLength(2);
    expect(screen.getByText("My projects")).toBeVisible();
    expect(screen.queryByText("Create project")).toBeNull();
  });

  test("Homepage shows no tutorial slideshow and no newsfeed", async () => {
    renderWithProviders(<HomePage />);
    await screen.findByRole("region", { name: "Tools" });

    expect(screen.queryByRole("link", { name: "Tutorial slide" })).toBeNull();
    expect(screen.queryByText(/Kling 3\.0 is live/)).toBeNull();
  });
});
