import { onlineManager } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { CloudProjectUnavailableBanner } from "./CloudProjectUnavailableBanner";

const project = vi.hoisted(() => ({ origin: "cloud" }));
vi.mock("@/platform/localDesktop", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/platform/localDesktop")>()),
  isLocalApp: true
}));
vi.mock("@domains/project/useSelectedProjectId", () => ({
  useSelectedProjectId: () => "project"
}));
vi.mock("@domains/project/useProject", () => ({
  useProject: () => ({ data: project.origin })
}));

afterEach(() => {
  project.origin = "cloud";
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
});

it("offers sign-in on a cloud project opened while signed out", () => {
  vi.stubGlobal("mago", { account: { mode: "offline" } });
  renderWithProviders(<CloudProjectUnavailableBanner />);
  expect(screen.getByRole("alert")).toHaveTextContent(
    "You are not signed in to Mago cloud"
  );
  expect(
    screen.getByRole("button", { name: "Sign in to Mago cloud" })
  ).toBeVisible();
});

it("says the user is offline when the network drops", () => {
  vi.stubGlobal("mago", { account: { mode: "cloud" } });
  onlineManager.setOnline(false);
  renderWithProviders(<CloudProjectUnavailableBanner />);
  expect(screen.getByRole("alert")).toHaveTextContent("You are offline");
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it.each([
  { origin: "local", mode: "offline" },
  { origin: "cloud", mode: "cloud" }
])("stays hidden for a $origin project in $mode mode", ({ origin, mode }) => {
  project.origin = origin;
  vi.stubGlobal("mago", { account: { mode } });
  renderWithProviders(<CloudProjectUnavailableBanner />);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
