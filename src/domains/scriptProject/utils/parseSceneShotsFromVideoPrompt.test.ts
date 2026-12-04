import { ShotDialogueTurn } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { buildEmptySceneShotDraft } from "./buildEmptySceneShotDraft";
import { buildVideoPromptFromSceneShots } from "./buildVideoPromptFromSceneShots";
import {
  SceneShotLayout,
  parseSceneShotsFromVideoPrompt
} from "./parseSceneShotsFromVideoPrompt";

const dialogueTurn = (speaker: string, line: string): ShotDialogueTurn => ({
  speaker,
  line,
  speaker_token: null,
  language: null
});

describe("parseSceneShotsFromVideoPrompt", () => {
  it("reads a prompt without shot headings as one shot", () => {
    expect(
      parseSceneShotsFromVideoPrompt({
        timeline_id: "scene",
        duration_s: 5,
        video_prompt: "Ruby runs home.",
        dialogue: [dialogueTurn("RUBY", "Wait!")]
      })
    ).toEqual({
      textBeforeShots: "",
      textAfterShots: "",
      shots: [
        {
          draftId: "scene-1",
          durationSeconds: "5",
          framing: "",
          cameraMovement: "",
          description: "Ruby runs home.",
          dialogue: "RUBY: Wait!"
        }
      ]
    });
  });

  it("splits shot headings into timing, framing, description, camera and dialogue", () => {
    const layout = parseSceneShotsFromVideoPrompt({
      timeline_id: "scene",
      duration_s: 8,
      video_prompt:
        "They are mid-conversation.\n[Shot 1] (0-4.9s) Close-up on her hands. She grips her knees. The camera holds steady with no added movement. HER (V.O. ): {{line:1}}\n[Shot 2] (4.9-8s) Medium close-up. Her expression reveals horror. Camera: slow push in.\nStyle: cel animation.",
      dialogue: [dialogueTurn("HER (V.O. )", "Yesterday, I died.")]
    });

    expect(layout.textBeforeShots).toBe("They are mid-conversation.");
    expect(layout.textAfterShots).toBe("Style: cel animation.");
    expect(layout.shots).toEqual([
      {
        draftId: "scene-1",
        durationSeconds: "4.9",
        framing: "Close-up on her hands",
        cameraMovement: "The camera holds steady with no added movement",
        description: "She grips her knees.",
        dialogue: "HER (V.O. ): Yesterday, I died."
      },
      {
        draftId: "scene-2",
        durationSeconds: "3.1",
        framing: "Medium close-up",
        cameraMovement: "slow push in",
        description: "Her expression reveals horror.",
        dialogue: ""
      }
    ]);
  });

  it("keeps a mention of the camera inside the action in the description", () => {
    const layout = parseSceneShotsFromVideoPrompt({
      timeline_id: "scene",
      duration_s: 10.8,
      video_prompt:
        "[Shot 1] (0-5.9s) Medium. From behind Alice's shoulder, Ben faces the camera, his hands empty.\n[Shot 2] (5.9-10.8s) Two-shot. From behind Alice's shoulder, Ben faces the camera. The camera move: slow push in.",
      dialogue: []
    });

    expect(
      layout.shots.map(({ framing, cameraMovement, description }) => ({
        framing,
        cameraMovement,
        description
      }))
    ).toEqual([
      {
        framing: "Medium",
        cameraMovement: "",
        description:
          "From behind Alice's shoulder, Ben faces the camera, his hands empty."
      },
      {
        framing: "Two-shot",
        cameraMovement: "slow push in",
        description: "From behind Alice's shoulder, Ben faces the camera."
      }
    ]);
  });

  it.each([
    ["a lowercase label", "She turns. camera: slow push in.", "slow push in"],
    ["after a closing quote", 'Ben says "Go." Camera: Static.', "Static"],
    ["after two spaces", "He waits.  Camera: Static.", "Static"],
    ["after a bare line break", "Ruby runs home\nCamera: Static", "Static"],
    [
      "with a decimal in it",
      "Ben waits. The camera move: dolly 1.5 m forward.",
      "dolly 1.5 m forward"
    ]
  ])("reads a camera sentence %s", (_, videoPrompt, cameraMovement) => {
    const layout = parseSceneShotsFromVideoPrompt({
      timeline_id: "scene",
      duration_s: 5,
      video_prompt: videoPrompt,
      dialogue: []
    });

    expect(layout.shots[0]?.cameraMovement).toBe(cameraMovement);
  });

  it("reads back a camera movement typed as a sentence about the camera", () => {
    const layout: SceneShotLayout = {
      textBeforeShots: "",
      textAfterShots: "",
      shots: [
        {
          ...buildEmptySceneShotDraft("scene-1"),
          durationSeconds: "5",
          cameraMovement: "The camera pans left",
          description: "She sits."
        }
      ]
    };

    const { videoPrompt } = buildVideoPromptFromSceneShots(layout, []);
    const reparsed = parseSceneShotsFromVideoPrompt({
      timeline_id: "scene",
      duration_s: 5,
      video_prompt: videoPrompt,
      dialogue: []
    });

    expect(reparsed.shots[0]).toMatchObject({
      cameraMovement: "The camera pans left",
      description: "She sits."
    });
  });

  it("gives dialogue no shot refers to the first shot", () => {
    const layout = parseSceneShotsFromVideoPrompt({
      timeline_id: "scene",
      duration_s: 4,
      video_prompt: "[Shot 1] (0-4s) Wide. Rooftop.",
      dialogue: [dialogueTurn("HER", "Hello.")]
    });

    expect(layout.shots[0]?.dialogue).toBe("HER: Hello.");
  });
});
