import { expect, it } from "vitest";

import { combineModelSetupStatuses } from "./combineModelSetupStatuses";

it("needs attention when any model needs attention", () => {
  expect(combineModelSetupStatuses([true, false, null])).toBe(false);
});

it("is ready when one model is ready and none needs attention", () => {
  expect(combineModelSetupStatuses([null, true])).toBe(true);
});

it("stays unknown when no model has a status", () => {
  expect(combineModelSetupStatuses([null, null])).toBeNull();
});
