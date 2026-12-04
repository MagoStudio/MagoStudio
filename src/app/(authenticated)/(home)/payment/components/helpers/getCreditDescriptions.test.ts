import { i18n } from "@config/i18n";
import { expect, test } from "vitest";

import { getCreditDescriptions } from "./getCreditDescriptions";

test.each([
  [
    10_000,
    1_000,
    ["10 videos (5 seconds, 720p, 24fps)", "52 images", "€0.20 per second"]
  ],
  [
    30_000,
    2_500,
    ["30 videos (5 seconds, 720p, 24fps)", "157 images", "€0.17 per second"]
  ],
  [
    90_000,
    5_500,
    ["90 videos (5 seconds, 720p, 24fps)", "473 images", "€0.12 per second"]
  ]
])(
  "describes a %i-credit pack priced %i cents from the shared estimate basis",
  (credits, price, expectedDescriptions) => {
    expect(
      getCreditDescriptions(i18n.t, { credits, price, currency: "eur" })
    ).toEqual(expectedDescriptions);
  }
);

test("uses the pack currency symbol", () => {
  expect(
    getCreditDescriptions(i18n.t, {
      credits: 10_000,
      price: 1_000,
      currency: "usd"
    })[2]
  ).toBe("$0.20 per second");
});

test("formats large counts with thousands separators", () => {
  expect(
    getCreditDescriptions(i18n.t, {
      credits: 300_000,
      price: 10_000,
      currency: "eur"
    }).slice(0, 2)
  ).toEqual(["300 videos (5 seconds, 720p, 24fps)", "1,578 images"]);
});

test("uses the singular for one video", () => {
  expect(
    getCreditDescriptions(i18n.t, {
      credits: 1_000,
      price: 100,
      currency: "eur"
    })
  ).toEqual([
    "1 video (5 seconds, 720p, 24fps)",
    "5 images",
    "€0.20 per second"
  ]);
});

test("uses the singular for one image", () => {
  expect(
    getCreditDescriptions(i18n.t, { credits: 190, price: 100, currency: "eur" })
  ).toEqual(["0 videos (5 seconds, 720p, 24fps)", "1 image"]);
});

test("omits the price per second when the pack buys no full video", () => {
  expect(
    getCreditDescriptions(i18n.t, { credits: 500, price: 100, currency: "eur" })
  ).toEqual(["0 videos (5 seconds, 720p, 24fps)", "2 images"]);
});
