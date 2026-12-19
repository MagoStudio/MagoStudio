import { describe, expect, it } from "vitest";

import { buildNewShortIdeaFromPreviousChat } from "./buildNewShortIdeaFromPreviousChat";

const EARLIER_CHANGES_HEADING = "Changes I asked for before:";
const buildRefusedChangeLine = (change: string) =>
  `The change I want: ${change}`;

describe("buildNewShortIdeaFromPreviousChat", () => {
  it("keeps the first idea and adds the refused change", () => {
    expect(
      buildNewShortIdeaFromPreviousChat({
        previousShortIdea: "A cat detective",
        earlierChangeRequests: [],
        refusedChangeRequest: "Make it 1 minute",
        earlierChangesHeading: EARLIER_CHANGES_HEADING,
        buildRefusedChangeLine
      })
    ).toBe("A cat detective\n\nThe change I want: Make it 1 minute");
  });

  it("lists the changes asked for earlier in the previous chat", () => {
    expect(
      buildNewShortIdeaFromPreviousChat({
        previousShortIdea: "A cat detective",
        earlierChangeRequests: ["Make the coat red", "Rain in scene 2"],
        refusedChangeRequest: "Next episode",
        earlierChangesHeading: EARLIER_CHANGES_HEADING,
        buildRefusedChangeLine
      })
    ).toBe(
      "A cat detective\n\nChanges I asked for before:\n- Make the coat red\n- Rain in scene 2\n\nThe change I want: Next episode"
    );
  });

  it("does not repeat the refused change among the earlier ones", () => {
    expect(
      buildNewShortIdeaFromPreviousChat({
        previousShortIdea: "A cat detective",
        earlierChangeRequests: ["Make the coat red", "Next episode"],
        refusedChangeRequest: "Next episode",
        earlierChangesHeading: EARLIER_CHANGES_HEADING,
        buildRefusedChangeLine
      })
    ).toBe(
      "A cat detective\n\nChanges I asked for before:\n- Make the coat red\n\nThe change I want: Next episode"
    );
  });

  it("leaves out empty requests", () => {
    expect(
      buildNewShortIdeaFromPreviousChat({
        previousShortIdea: "A cat detective",
        earlierChangeRequests: ["  ", ""],
        refusedChangeRequest: "Next episode",
        earlierChangesHeading: EARLIER_CHANGES_HEADING,
        buildRefusedChangeLine
      })
    ).toBe("A cat detective\n\nThe change I want: Next episode");
  });
});
