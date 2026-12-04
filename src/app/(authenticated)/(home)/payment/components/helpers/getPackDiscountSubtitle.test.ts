import { i18n } from "@config/i18n";
import { expect, test } from "vitest";

import { getPackDiscountSubtitle } from "./getPackDiscountSubtitle";

test("shows the pack discount sent by the backend", () => {
  expect(getPackDiscountSubtitle({ discount: 64 }, i18n.t)).toBe(
    "–64% pack discount"
  );
});

test("shows no subtitle for a pack without a discount", () => {
  expect(getPackDiscountSubtitle({ discount: 0 }, i18n.t)).toBeUndefined();
});
