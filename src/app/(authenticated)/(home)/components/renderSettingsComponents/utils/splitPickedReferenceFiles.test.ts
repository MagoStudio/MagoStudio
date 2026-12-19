import { describe, expect, it } from "vitest";

import { splitPickedReferenceFiles } from "./splitPickedReferenceFiles";

const facePng = new File(["x"], "face.png", { type: "image/png" });
const chorusMp3 = new File(["x"], "chorus.mp3", { type: "audio/mpeg" });
const lineWav = new File(["x"], "line.wav", { type: "audio/wav" });

describe("splitPickedReferenceFiles", () => {
  it("sends an MP3 to the clips and a PNG to the images", () => {
    expect(
      splitPickedReferenceFiles({
        pickedFiles: [facePng, chorusMp3, lineWav],
        isAudioIntakeOffered: true
      })
    ).toEqual({ imageFiles: [facePng], audioFiles: [chorusMp3, lineWav] });
  });

  it("keeps every file on the image path when audio is not offered", () => {
    expect(
      splitPickedReferenceFiles({
        pickedFiles: [facePng, chorusMp3],
        isAudioIntakeOffered: false
      })
    ).toEqual({ imageFiles: [facePng, chorusMp3], audioFiles: [] });
  });
});
