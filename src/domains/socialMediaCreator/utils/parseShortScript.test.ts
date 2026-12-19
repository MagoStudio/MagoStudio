import { describe, expect, it } from "vitest";

import { parseShortScript } from "./parseShortScript";

const SCRIPT = `The Imp of Yule

Specs: 30 s, 10 shots

Logline: On Christmas Eve, Krampus's black cat sabotages his duties.

Environments:
- Krampus Workshop: timber beams, a roaring hearth.

Characters:
- Krampus: towering horned beast.
- Cat: sleek black kitten.

Assets:
- Lump of Coal: a fist-sized chunk of coal.

Style:
Whimsical dark fairytale stop-motion aesthetic.
Tactile wool and cold stone textures.

INT. KRAMPUS WORKSHOP — NIGHT

Dialogue scene. Krampus frame-left, Cat frame-right.

[Shot 1] (0-1,5s) Extreme close-up, camera by the workbench facing the hearth, eye level. @Krampus's clawed hand sets down @Lump of Coal. Static.
[Shot 2] (1,5-4s) Close-up, camera behind Cat's shoulder facing Krampus, over-the-shoulder. @Krampus points one finger toward @Cat. Slow push-in.
KRAMPUS (deep guttural rumble, gruff): "Coal in the sack, imp."
`;

describe("parseShortScript", () => {
  const parsed = parseShortScript(SCRIPT);

  it("reads the title, specs and logline", () => {
    expect(parsed.title).toBe("The Imp of Yule");
    expect(parsed.specs).toBe("30 s, 10 shots");
    expect(parsed.logline).toContain("black cat sabotages");
  });

  it("reads the places, characters and objects with their descriptions", () => {
    expect(parsed.cast).toEqual([
      {
        name: "Krampus Workshop",
        kind: "place",
        description: "timber beams, a roaring hearth."
      },
      {
        name: "Krampus",
        kind: "character",
        description: "towering horned beast."
      },
      { name: "Cat", kind: "character", description: "sleek black kitten." },
      {
        name: "Lump of Coal",
        kind: "object",
        description: "a fist-sized chunk of coal."
      }
    ]);
  });

  it("keeps the style block's lines", () => {
    expect(parsed.style).toEqual([
      "Whimsical dark fairytale stop-motion aesthetic.",
      "Tactile wool and cold stone textures."
    ]);
  });

  it("splits each shot into camera, action, movement and its dialogue", () => {
    expect(parsed.scenes).toHaveLength(1);
    expect(parsed.scenes[0].place).toBe("KRAMPUS WORKSHOP");
    expect(parsed.scenes[0].timeOfDay).toBe("NIGHT");
    const [first, second] = parsed.scenes[0].shots;
    expect(first).toEqual({
      startS: "0",
      endS: "1,5",
      camera:
        "Extreme close-up, camera by the workbench facing the hearth, eye level",
      movement: "Static",
      action: "@Krampus's clawed hand sets down @Lump of Coal.",
      lines: []
    });
    expect(second.movement).toBe("Slow push-in");
    expect(second.lines).toEqual([
      {
        speaker: "KRAMPUS",
        delivery: "deep guttural rumble, gruff",
        text: "Coal in the sack, imp."
      }
    ]);
  });

  it("reads a script with no header as scenes only", () => {
    const bare = parseShortScript(
      "Untitled\n\nEXT. BEACH — DAY\n\n[Shot 1] (0-2s) Wide shot. Waves roll in."
    );
    expect(bare.cast).toEqual([]);
    expect(bare.scenes[0].shots[0].action).toBe("Waves roll in.");
  });
});

describe("parseShortScript with the variants writers produce", () => {
  it("keeps dialogue from accented or dotted names and curly quotes", () => {
    const parsed = parseShortScript(
      [
        "T",
        "",
        "INT. CAFÉ - NIGHT",
        "",
        "[Shot 1] (0-2s) Close-up. @Zoé smiles. Static.",
        "ZOÉ (soft): “Bonjour.”",
        'DR. MILES (dry): "Sit."'
      ].join("\n")
    );
    expect(parsed.scenes[0].place).toBe("CAFÉ");
    expect(parsed.scenes[0].timeOfDay).toBe("NIGHT");
    expect(parsed.scenes[0].shots[0].lines).toEqual([
      { speaker: "ZOÉ", delivery: "soft", text: "Bonjour." },
      { speaker: "DR. MILES", delivery: "dry", text: "Sit." }
    ]);
  });

  it("reads a scene heading written with a hyphen as its own scene", () => {
    const parsed = parseShortScript(
      "T\n\nINT. KITCHEN - NIGHT\n\n[Shot 1] (0-2s) Wide. A. Static.\n\nEXT. ROOF – DAWN\n\n[Shot 1] (0-2s) Wide. B. Static."
    );
    expect(parsed.scenes.map((scene) => scene.place)).toEqual([
      "KITCHEN",
      "ROOF"
    ]);
  });
});
