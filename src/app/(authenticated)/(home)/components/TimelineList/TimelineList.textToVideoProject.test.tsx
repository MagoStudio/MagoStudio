import { QueryClient } from "@tanstack/react-query";
import { screen, within } from "@testing-library/react";
import { createClip } from "@tests/factories/clip";
import { createLayer } from "@tests/factories/layer";
import { createProject } from "@tests/factories/project";
import { createShot } from "@tests/factories/shot";
import { mockServer } from "@tests/fixtures/handlers";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { LayerType } from "@/schemas/layer";
import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { TimelineList } from ".";

const VIDEO_PROJECT_ID = "video-project-1";
const SHOT_ID = "shot-1";

vi.mock("next/navigation", () => ({
  useSearchParams: () =>
    new URLSearchParams({ projectId: VIDEO_PROJECT_ID, timelineId: SHOT_ID }),
  usePathname: () => "/generate-video/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() })
}));

const serveVideoProjectWithShotLayers = (
  layers: ReturnType<typeof createLayer>[]
) => {
  mockServer.use(
    http.get(`**/projects/${VIDEO_PROJECT_ID}`, () =>
      HttpResponse.json(
        createProject({
          id: VIDEO_PROJECT_ID,
          type: "text_to_video",
          timelines: [
            createShot({ id: SHOT_ID, project_id: VIDEO_PROJECT_ID, layers })
          ]
        })
      )
    )
  );
};

const renderTimelineList = () =>
  renderWithProviders(<TimelineList />, {
    queryClient: new QueryClient(),
    withAppProviders: true
  });

describe("TimelineList on a Text to Video Project", () => {
  it("lists every generated video as a track, with no input-video row", async () => {
    serveVideoProjectWithShotLayers([
      createLayer({
        name: "Seedance 2.5 Flash take",
        type: LayerType.RENDER,
        timeline_id: SHOT_ID,
        layer_order: 1,
        clips: [createClip()]
      }),
      createLayer({
        name: "Seedance 2.5 take",
        type: LayerType.RENDER,
        timeline_id: SHOT_ID,
        layer_order: 2,
        clips: [createClip()]
      })
    ]);
    renderTimelineList();

    const trackList = await screen.findByRole("grid", {
      name: "Timeline all tracks"
    });
    expect(within(trackList).getAllByRole("row")).toHaveLength(2);
    expect(
      within(trackList).getByText("Seedance 2.5 Flash take")
    ).toBeInTheDocument();
    expect(
      within(trackList).getByText("Seedance 2.5 take")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(
      within(trackList).queryByRole("button", { name: "Pin track" })
    ).toBeNull();
    expect(
      within(trackList).queryByRole("button", { name: "Use track as input" })
    ).toBeNull();
  });

  it("shows an empty Shot as an empty track list, not as skeletons", async () => {
    serveVideoProjectWithShotLayers([]);
    renderTimelineList();

    const trackList = await screen.findByRole("grid", {
      name: "Timeline all tracks"
    });
    expect(within(trackList).queryAllByRole("row")).toHaveLength(0);
  });
});
