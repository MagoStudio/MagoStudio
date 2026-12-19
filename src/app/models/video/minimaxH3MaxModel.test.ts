import { describe, expect, it } from "vitest";

import { minimaxH3MaxModel } from "./minimaxH3MaxModel";
import { VideoEngine } from "./types";

const FPS = 24;
const FIVE_SECONDS_FRAME_RANGE = [0, 5 * FPS];

describe("MiniMax H3 Max text-to-video model", () => {
  it("sends image and audio tags in MiniMax's Image N / Audio N wording", () => {
    const wireSettings = minimaxH3MaxModel.formatValuesForBackend?.(
      {
        mago_engine: VideoEngine.minimax_h3_max,
        prompt: "@Image1 sings @Audio1, then @audio2",
        durationInSeconds: 5
      },
      { frameRange: FIVE_SECONDS_FRAME_RANGE, fps: FPS, sources: [] }
    );

    expect(wireSettings).toMatchObject({
      prompt: "Image 1 sings Audio 1, then Audio 2"
    });
  });
});
