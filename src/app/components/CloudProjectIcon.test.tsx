import { screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { CloudProjectIcon } from "./CloudProjectIcon";

vi.mock("@/platform/localDesktop", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/platform/localDesktop")>()),
  isLocalApp: true
}));
afterEach(() => vi.unstubAllGlobals());

it.each([
  { mode: "cloud", label: "Project origin: cloud", isRed: false },
  {
    mode: "offline",
    label: "Cloud project. You are not signed in to Mago cloud.",
    isRed: true
  }
])("labels the icon in $mode mode", ({ mode, label, isRed }) => {
  vi.stubGlobal("mago", { account: { mode } });
  renderWithProviders(<CloudProjectIcon />);
  const icon = screen.getByRole("img", { name: label });
  expect(icon.classList.contains("text-glyph-error")).toBe(isRed);
});
