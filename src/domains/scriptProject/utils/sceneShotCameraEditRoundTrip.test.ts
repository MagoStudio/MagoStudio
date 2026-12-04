import { ShotDialogueTurn, ShotState } from "@schemas/scriptProject";
import { describe, expect, it } from "vitest";

import { parseSceneShotsFromVideoPrompt } from "./parseSceneShotsFromVideoPrompt";
import { resolveSceneShotDraftEdits } from "./resolveSceneShotDraftEdits";

type SavedScene = Pick<
  ShotState,
  "timeline_id" | "duration_s" | "video_prompt" | "dialogue"
>;

const dialogueTurn = (speaker: string, line: string): ShotDialogueTurn => ({
  speaker,
  line,
  speaker_token: null,
  language: null
});

const savedScenes: { name: string; scene: SavedScene; editedShot: number }[] = [
  {
    name: "a plain prompt with no camera",
    scene: {
      timeline_id: "scene",
      duration_s: 5,
      video_prompt: "Ruby runs home.",
      dialogue: [dialogueTurn("RUBY", "Wait!")]
    },
    editedShot: 0
  },
  {
    name: "a plain prompt with a Camera label",
    scene: {
      timeline_id: "scene",
      duration_s: 5,
      video_prompt: "Ruby runs home. Camera: Static.",
      dialogue: []
    },
    editedShot: 0
  },
  {
    name: "a plain prompt with the backend's steady camera",
    scene: {
      timeline_id: "scene",
      duration_s: 5,
      video_prompt:
        "Ruby runs home. The camera holds steady with no added movement.",
      dialogue: []
    },
    editedShot: 0
  },
  {
    name: "a generated multi-shot prompt, first shot",
    scene: {
      timeline_id: "scene",
      duration_s: 8,
      video_prompt:
        "They are mid-conversation.\n[Shot 1] (0-4.9s) Close-up on her hands. She grips her knees. The camera holds steady with no added movement. HER: {{line:1}}\n[Shot 2] (4.9-8s) Medium close-up. Her expression reveals horror. The camera move: slow push in. HIM: {{line:2}}\nStyle: cel animation.",
      dialogue: [
        dialogueTurn("HER", "Yesterday, I died."),
        dialogueTurn("HIM", "You look fine.")
      ]
    },
    editedShot: 0
  },
  {
    name: "a generated multi-shot prompt, last shot",
    scene: {
      timeline_id: "scene",
      duration_s: 8,
      video_prompt:
        "[Shot 1] (0-4.9s) Wide. Rooftop at dawn. Camera: Static.\n[Shot 2] (4.9-8s) Medium close-up. Her expression reveals horror. HER: {{line:1}}\nStyle: cel animation.",
      dialogue: [dialogueTurn("HER", "Yesterday, I died.")]
    },
    editedShot: 1
  },
  {
    name: "an action that mentions the camera",
    scene: {
      timeline_id: "scene",
      duration_s: 10.8,
      video_prompt:
        "[Shot 1] (0-5.9s) Medium. From behind Alice's shoulder, Ben faces the camera, his hands empty.\n[Shot 2] (5.9-10.8s) Two-shot. Ben faces the camera. The camera move: slow push in.",
      dialogue: []
    },
    editedShot: 1
  }
];

const cameraEdits = [
  "Slow push in",
  "The camera pans left",
  "the camera tracks her to the door",
  "Pan left, then tilt up!",
  "Dolly 1.5 m forward",
  "Whip pan. Then hold.",
  "Pan left\ntilt up",
  "camera: static",
  "Handheld, she glances at the camera",
  "The camera holds steady with no added movement",
  ""
];

const asReadBackCameraMovement = (cameraMovement: string) =>
  cameraMovement
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "")
    .replace(/[.!?]+\s+(?=\S)/g, "; ")
    .trim();

const saveScene = (
  scene: SavedScene,
  layout: ReturnType<typeof parseSceneShotsFromVideoPrompt>
): SavedScene => {
  const { unsavedEdits } = resolveSceneShotDraftEdits({
    shot: scene,
    sceneShotLayout: layout
  });
  return {
    ...scene,
    video_prompt: unsavedEdits.videoPrompt ?? scene.video_prompt,
    dialogue: unsavedEdits.dialogue ?? scene.dialogue,
    duration_s: unsavedEdits.durationSeconds ?? scene.duration_s
  };
};

const configurations = savedScenes.flatMap((savedScene) =>
  cameraEdits.map((cameraEdit) => ({ ...savedScene, cameraEdit }))
);

describe("editing a shot's camera, then saving and reloading", () => {
  it.each(configurations)(
    "$name, camera $cameraEdit",
    ({ scene, editedShot, cameraEdit }) => {
      const loaded = parseSceneShotsFromVideoPrompt(scene);
      const edited = {
        ...loaded,
        shots: loaded.shots.map((shot, shotIndex) =>
          shotIndex === editedShot
            ? { ...shot, cameraMovement: cameraEdit }
            : shot
        )
      };

      const saved = saveScene(scene, edited);
      const reloaded = parseSceneShotsFromVideoPrompt(saved);

      expect(reloaded.textBeforeShots).toBe(loaded.textBeforeShots);
      expect(reloaded.textAfterShots).toBe(loaded.textAfterShots);
      expect(reloaded.shots).toHaveLength(loaded.shots.length);
      reloaded.shots.forEach((reloadedShot, shotIndex) => {
        const loadedShot = edited.shots[shotIndex]!;
        expect(reloadedShot.description).toBe(loadedShot.description);
        expect(reloadedShot.framing).toBe(loadedShot.framing);
        expect(reloadedShot.dialogue).toBe(loadedShot.dialogue);
        expect(asReadBackCameraMovement(reloadedShot.cameraMovement)).toBe(
          asReadBackCameraMovement(loadedShot.cameraMovement)
        );
      });
      expect(
        resolveSceneShotDraftEdits({ shot: saved, sceneShotLayout: reloaded })
          .unsavedEdits
      ).toEqual({});
    }
  );
});
