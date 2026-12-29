import { onlineManager } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const platform = vi.hoisted(() => ({ isLocalApp: true }));
vi.mock("@/platform/localDesktop", () => ({
  get isLocalApp() {
    return platform.isLocalApp;
  }
}));

import { useCloudRenderLockReason } from "./useCloudRenderLockReason";
import { useMagoCloudUnavailableReason } from "./useMagoCloudUnavailableReason";

beforeEach(() => {
  platform.isLocalApp = true;
  onlineManager.setOnline(true);
});
afterEach(() => {
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
});

const stubAccountMode = (mode: "cloud" | "offline") =>
  vi.stubGlobal("mago", { account: { mode } });

it("reports signed-out in offline mode", () => {
  stubAccountMode("offline");
  const { result } = renderHook(() => useMagoCloudUnavailableReason());
  expect(result.current).toBe("signed-out");
});

it("follows the network while signed in", () => {
  stubAccountMode("cloud");
  const { result } = renderHook(() => useMagoCloudUnavailableReason());
  expect(result.current).toBeNull();
  act(() => onlineManager.setOnline(false));
  expect(result.current).toBe("no-network");
  act(() => onlineManager.setOnline(true));
  expect(result.current).toBeNull();
});

it("reports nothing in the web app", () => {
  platform.isLocalApp = false;
  onlineManager.setOnline(false);
  const { result } = renderHook(() => useMagoCloudUnavailableReason());
  expect(result.current).toBeNull();
});

it("never locks a local render", () => {
  stubAccountMode("offline");
  onlineManager.setOnline(false);
  const { result } = renderHook(() =>
    useCloudRenderLockReason({ isRenderedInMagoCloud: false })
  );
  expect(result.current).toBeNull();
});
