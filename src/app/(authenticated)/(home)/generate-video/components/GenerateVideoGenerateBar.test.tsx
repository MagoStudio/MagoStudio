import { onlineManager } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { GenerateVideoGenerateBar } from "./GenerateVideoGenerateBar";

vi.mock("@/platform/localDesktop", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/platform/localDesktop")>()),
  isLocalApp: true
}));
vi.mock("@domains/payment/useBalance", () => ({
  useBalance: () => ({ data: undefined })
}));

const signOut = vi.fn();
const stubAccountMode = (mode: "cloud" | "offline") =>
  vi.stubGlobal("mago", { account: { mode, signOut } });

const renderBar = (isRenderedInMagoCloud: boolean) =>
  renderWithProviders(
    <GenerateVideoGenerateBar
      isRenderedInMagoCloud={isRenderedInMagoCloud}
      estimatedCredits={0}
      isGenerateBlocked={false}
      isGeneratingVideo={false}
      onGenerate={vi.fn()}
    />,
    { withAppProviders: true }
  );
const findGenerateButton = () =>
  screen.findByRole("button", { name: "Generate the video" });

beforeEach(() => signOut.mockReset().mockResolvedValue(undefined));
afterEach(() => {
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
});

it("asks a signed-out user to sign in before a cloud render", async () => {
  stubAccountMode("offline");
  renderBar(true);
  expect(await findGenerateButton()).toBeDisabled();
  await userEvent.click(
    screen.getByRole("button", { name: "Sign in to Mago cloud" })
  );
  expect(signOut).toHaveBeenCalledOnce();
});

it("locks a cloud render without offering sign-in while the network is down", async () => {
  stubAccountMode("cloud");
  onlineManager.setOnline(false);
  renderBar(true);
  expect(await findGenerateButton()).toBeDisabled();
  expect(screen.getByRole("tooltip")).toHaveTextContent("You are offline");
  expect(
    screen.queryByRole("button", { name: "Sign in to Mago cloud" })
  ).not.toBeInTheDocument();
});

it("keeps a local render available while signed out and offline", async () => {
  stubAccountMode("offline");
  onlineManager.setOnline(false);
  renderBar(false);
  expect(await findGenerateButton()).toBeEnabled();
  expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
});
