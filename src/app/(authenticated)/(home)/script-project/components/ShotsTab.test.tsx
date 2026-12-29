import "@config/i18n";
import { IsReferenceImageUploadingProvider } from "@context/IsReferenceImageUploading";
import {
  RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE,
  RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
} from "@domains/scriptProject/constants";
import { BulkRendersRunSchema } from "@schemas/bulkRendersRun";
import {
  ProjectStateSchema,
  ShotGenerateResultSchema
} from "@schemas/scriptProject";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createProject } from "@tests/factories/project";
import { expect, it, vi } from "vitest";

import { queryKeys } from "@/queryKeys";

import { ShotsTab } from "./ShotsTab";

const { submit, shotRow } = vi.hoisted(() => ({
  submit: vi.fn(),
  shotRow: vi.fn((_props: unknown) => null)
}));
vi.mock("@domains/scriptProject/api/postGenerateProjectShots", () => ({
  postGenerateProjectShots: submit
}));
vi.mock("@domains/scriptProject/api/getProjectCut", () => ({
  getProjectCut: async () => ({ shots: [], hidden_shots: [], missing: [] })
}));
vi.mock("@domains/project/api/updateProject", () => ({
  updateProject: async () => undefined
}));
vi.mock("./ShotRow", () => ({ ShotRow: shotRow }));
vi.mock("./SequenceTimeline", () => ({ SequenceTimeline: () => null }));

it("uses the displayed Flash resolution for both the dry run and the submitted render after an engine change", async () => {
  submit.mockResolvedValue(
    ShotGenerateResultSchema.parse({
      would_run: [1],
      would_run_timeline_ids: ["scene"],
      skipped: [],
      blocked: [],
      plan_id: null
    })
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  const project = createProject({
    origin: "cloud",
    settings: {
      rangeMin: 0,
      rangeMax: 96,
      output_size: [1080, 1920],
      shot_engine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
    }
  });
  const key = queryKeys.project.byId(project.id);
  client.setQueryData(key, project);
  const state = ProjectStateSchema.parse({
    project_id: project.id,
    keys: [],
    shots: [{ timeline_id: "scene", shot_index: 0, sequence_id: 1 }]
  });
  const toolbar = document.createElement("div");
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <IsReferenceImageUploadingProvider>
        <ShotsTab
          projectId={project.id}
          projectState={state}
          scenesView="video"
          tabToolbarContainer={toolbar}
          storyboardSheetGroups={[]}
          renderingShotTimelineIds={new Set()}
          failedShotTimelineIds={new Set()}
          canRender
          onRunStarted={vi.fn()}
        />
      </IsReferenceImageUploadingProvider>
    </QueryClientProvider>
  );
  try {
    document.body.append(toolbar);
    await waitFor(() =>
      expect(submit).toHaveBeenCalledWith(
        expect.objectContaining({ isDryRun: true, outputSize: [1080, 1920] })
      )
    );
    fireEvent.change(
      screen.getByTestId("script-project-shot-engine").querySelector("select")!,
      { target: { value: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE } }
    );
    await waitFor(() =>
      expect(submit).toHaveBeenCalledWith(
        expect.objectContaining({ isDryRun: true, outputSize: [720, 1280] })
      )
    );
    expect(
      screen.getByTestId("script-project-resolution").querySelector("button")
    ).toHaveTextContent("720p");
    const generate = screen.getByTestId("script-project-generate-shots");
    await waitFor(() => expect(generate).toBeEnabled());
    fireEvent.click(generate);
    await waitFor(() =>
      expect(submit).toHaveBeenCalledWith(
        expect.objectContaining({
          isDryRun: false,
          outputSize: [720, 1280],
          videoSettings: expect.objectContaining({
            engine: RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE
          })
        })
      )
    );
  } finally {
    unmount();
    toolbar.remove();
    client.clear();
  }
});

it("never prices a paused local Shot from the Cloud engine fallback", async () => {
  submit.mockResolvedValue(
    ShotGenerateResultSchema.parse({
      would_run: [],
      skipped: [],
      blocked: [],
      plan_id: null
    })
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  const project = createProject({ origin: "local" });
  client.setQueryData(queryKeys.project.byId(project.id), project);
  const state = ProjectStateSchema.parse({
    project_id: project.id,
    keys: [],
    shots: [
      { timeline_id: "scene", shot_index: 0, sequence_id: 1, duration_s: 5 }
    ]
  });
  const pausedRun = BulkRendersRunSchema.parse({
    id: "local-run",
    status: "PAUSED"
  });
  const pausedShotRuns = new Map([
    [
      "scene",
      {
        pausedRun,
        pausedShotCountInRun: 1,
        isRunPausedForInsufficientBalance: false
      }
    ]
  ]);
  shotRow.mockClear();
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <IsReferenceImageUploadingProvider>
        <ShotsTab
          projectId={project.id}
          projectState={state}
          scenesView="video"
          tabToolbarContainer={null}
          storyboardSheetGroups={[]}
          renderingShotTimelineIds={new Set()}
          failedShotTimelineIds={new Set()}
          pausedShotRuns={pausedShotRuns}
          canRender
          onRunStarted={vi.fn()}
        />
      </IsReferenceImageUploadingProvider>
    </QueryClientProvider>
  );
  try {
    await waitFor(() =>
      expect(shotRow.mock.calls.at(-1)?.[0]).toEqual(
        expect.objectContaining({
          pausedShotRun: pausedShotRuns.get("scene"),
          estimatedCreditsToFinishByPausedRunId: new Map()
        })
      )
    );
  } finally {
    unmount();
    client.clear();
  }
});

it("offers no free Scene preview on a cloud project", async () => {
  submit.mockClear();
  submit.mockResolvedValue(
    ShotGenerateResultSchema.parse({
      would_run: [1],
      would_run_timeline_ids: ["scene"],
      skipped: [],
      blocked: [],
      plan_id: null
    })
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  const project = createProject({
    origin: "cloud",
    settings: {
      rangeMin: 0,
      rangeMax: 96,
      shot_engine: RUNMUX_SEEDANCE_2_5_SHOT_RENDER_ENGINE
    }
  });
  client.setQueryData(queryKeys.project.byId(project.id), project);
  const state = ProjectStateSchema.parse({
    project_id: project.id,
    keys: [],
    shots: [{ timeline_id: "scene", shot_index: 0, sequence_id: 1 }]
  });
  const toolbar = document.createElement("div");
  document.body.append(toolbar);
  shotRow.mockClear();
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <IsReferenceImageUploadingProvider>
        <ShotsTab
          projectId={project.id}
          projectState={state}
          scenesView="video"
          tabToolbarContainer={toolbar}
          storyboardSheetGroups={[]}
          renderingShotTimelineIds={new Set()}
          failedShotTimelineIds={new Set()}
          canRender
          onRunStarted={vi.fn()}
        />
      </IsReferenceImageUploadingProvider>
    </QueryClientProvider>
  );
  try {
    await waitFor(() =>
      expect(screen.getByTestId("script-project-generate-shots")).toBeEnabled()
    );
    expect(screen.queryByTestId("script-project-preview-shots")).toBeNull();
    expect(shotRow.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({ onPressPreviewScene: undefined })
    );
  } finally {
    unmount();
    toolbar.remove();
    client.clear();
  }
});
