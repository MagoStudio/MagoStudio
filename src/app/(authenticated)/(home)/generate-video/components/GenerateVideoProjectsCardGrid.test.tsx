import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createProjectListData } from "@tests/factories/projectList";
import { mockServer } from "@tests/fixtures/handlers";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { GenerateVideoProjectsCardGrid } from "./GenerateVideoProjectsCardGrid";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/generate-video/projects/"
}));

const listTextToVideoProjects = () => {
  const requestedProjectTypes: (string | null)[] = [];
  mockServer.use(
    http.get("**/projects/homepage/list", ({ request }) => {
      requestedProjectTypes.push(new URL(request.url).searchParams.get("type"));
      const [untitledTextToVideoProject] = createProjectListData(1, {
        id: "video-project-1",
        name: "Untitled_01",
        total_renders: 3,
        type: "text_to_video"
      }).items;
      const [renamedTextToVideoProject] = createProjectListData(1, {
        id: "video-project-2",
        name: "Neon alley chase",
        total_renders: 1,
        type: "text_to_video"
      }).items;
      return HttpResponse.json({
        ...createProjectListData(0),
        items: [untitledTextToVideoProject, renamedTextToVideoProject]
      });
    })
  );
  return { requestedProjectTypes };
};

describe("GenerateVideoProjectsCardGrid", () => {
  it("lists Create a video first, then the user's video projects", async () => {
    const { requestedProjectTypes } = listTextToVideoProjects();
    renderWithProviders(<GenerateVideoProjectsCardGrid />);

    expect(
      await screen.findByRole("button", { name: /Untitled_01/ })
    ).toHaveTextContent("3 videos");
    expect(
      screen.getAllByRole("button").map((button) => button.textContent)
    ).toEqual([
      expect.stringContaining("Create a video"),
      expect.stringContaining("Untitled_01"),
      expect.stringContaining("Neon alley chase")
    ]);
    expect(requestedProjectTypes).toContain("text_to_video");
  });

  it("creates a text_to_video project from Create a video, then opens it", async () => {
    listTextToVideoProjects();
    const createdProjectTypes: unknown[] = [];
    mockServer.use(
      http.post("**/projects", async ({ request }) => {
        const body = (await request.json()) as { type?: unknown };
        createdProjectTypes.push(body.type);
        return HttpResponse.json(
          { id: "new-video-project", name: "Untitled", timelines: [] },
          { status: 201 }
        );
      })
    );
    const user = userEvent.setup();
    renderWithProviders(<GenerateVideoProjectsCardGrid />);

    await user.click(
      screen.getByTestId("generate-video-projects-create-video")
    );

    await vi.waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        "/generate-video/?projectId=new-video-project"
      )
    );
    expect(createdProjectTypes).toEqual(["text_to_video"]);
  });

  it("opens the clicked project from its card", async () => {
    listTextToVideoProjects();
    const user = userEvent.setup();
    renderWithProviders(<GenerateVideoProjectsCardGrid />);

    await user.click(
      await screen.findByRole("button", { name: /Neon alley chase/ })
    );

    expect(router.push).toHaveBeenCalledWith(
      "/generate-video/?projectId=video-project-2"
    );
  });
});
