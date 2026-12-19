import { describe, expect, it } from "vitest";

import { ShortSchema } from "@/schemas/short";

const baseApproval = {
  scenes: [1, 2, 3],
  seconds: 30,
  estimated_usd: 4.2,
  reason: null
};

const buildShortResponse = (approval: Record<string, unknown>) => ({
  project_id: "project-1",
  name: "A short",
  prompt: "A heist on a train",
  source: "prompt",
  script: null,
  target_duration_s: 30,
  warnings: [],
  pipeline: {
    plan_id: null,
    stage: "scenes",
    status: "awaiting_approval",
    error: null
  },
  cast: [],
  scenes: [],
  approval,
  final: null
});

describe("ShortSchema approval", () => {
  it("keeps the backend's estimated_credits", () => {
    const short = ShortSchema.parse(
      buildShortResponse({ ...baseApproval, estimated_credits: 1512 })
    );

    expect(short.approval?.estimated_credits).toBe(1512);
  });

  it("parses an approval from a backend that sends no estimated_credits", () => {
    const short = ShortSchema.parse(buildShortResponse(baseApproval));

    expect(short.approval?.estimated_credits).toBeUndefined();
  });

  it("rejects a fractional estimated_credits", () => {
    const parseResult = ShortSchema.safeParse(
      buildShortResponse({ ...baseApproval, estimated_credits: 15.5 })
    );

    expect(parseResult.success).toBe(false);
  });
});

const storyArc = {
  hook: "A stranger boards",
  inciting_incident: "The safe is empty",
  rising_action: "The guard suspects her",
  climax: "She jumps off the bridge"
};

describe("ShortSchema story arcs and exports", () => {
  it("parses a short from a backend that sends no arcs or exports", () => {
    const short = ShortSchema.parse(buildShortResponse(baseApproval));

    expect(short.arcs).toBeUndefined();
    expect(short.exports).toBeUndefined();
  });

  it("keeps every story arc and export with their chat message ids", () => {
    const short = ShortSchema.parse({
      ...buildShortResponse(baseApproval),
      arcs: [
        { arc: storyArc, message_id: null, created_at: null },
        { arc: storyArc, message_id: "message-4", created_at: "2026-12-10" }
      ],
      exports: [
        {
          asset_id: "asset-1",
          plan_id: null,
          variant: null,
          url: "https://signed.example/old-video.mp4",
          thumbnail_url: null,
          message_id: null,
          created_at: null
        },
        {
          asset_id: "asset-2",
          plan_id: "plan-2",
          variant: "vertical",
          url: "https://signed.example/video.mp4",
          thumbnail_url: "https://signed.example/thumb.jpg",
          message_id: "message-6",
          created_at: "2026-12-10"
        }
      ]
    });

    expect(short.arcs?.map((entry) => entry.message_id)).toEqual([
      null,
      "message-4"
    ]);
    expect(short.exports?.map((entry) => entry.thumbnail_url)).toEqual([
      null,
      "https://signed.example/thumb.jpg"
    ]);
  });
});

describe("ShortSchema upscale", () => {
  const upscale = {
    status: "available",
    final_resolution: "720p",
    output_size: [720, 1280],
    seconds: 23,
    estimated_usd: 0.23,
    estimated_credits: 470
  };

  it("keeps the upscale offered on the finished video", () => {
    const short = ShortSchema.parse({
      ...buildShortResponse(baseApproval),
      upscale
    });

    expect(short.upscale).toEqual({
      status: "available",
      final_resolution: "720p",
      estimated_credits: 470
    });
  });

  it("parses a short from a backend that sends no upscale", () => {
    const short = ShortSchema.parse(buildShortResponse(baseApproval));

    expect(short.upscale).toBeUndefined();
  });

  it("drops an upscale it cannot read instead of failing the short", () => {
    const short = ShortSchema.parse({
      ...buildShortResponse(baseApproval),
      upscale: { ...upscale, status: "queued" }
    });

    expect(short.upscale).toBeNull();
  });

  it("keeps the upscale stage apart from the export stage", () => {
    const short = ShortSchema.parse({
      ...buildShortResponse(baseApproval),
      pipeline: {
        plan_id: "plan-1",
        stage: "upscale",
        status: "running",
        error: null
      }
    });

    expect(short.pipeline.stage).toBe("upscale");
  });
});
