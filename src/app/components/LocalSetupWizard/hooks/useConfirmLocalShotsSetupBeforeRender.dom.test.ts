import { i18n } from "@config/i18n";
import { toastNotificationsAtom } from "@store/atoms/toastAtom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import { createElement, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MINIMAX_H3_STEP_LORAS } from "../../../../../desktop/shared/minimaxH3StepLoras";

import { useConfirmLocalShotsSetupBeforeRender } from "./useConfirmLocalShotsSetupBeforeRender";

const scriptSetupStatus = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  Object.assign(window, { mago: { comfy: { scriptSetupStatus } } });
});

const renderConfirmation = () => {
  const store = createStore();
  const queryClient = new QueryClient();
  const { result } = renderHook(() => useConfirmLocalShotsSetupBeforeRender(), {
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(
        Provider,
        { store },
        createElement(
          I18nextProvider,
          { i18n },
          createElement(QueryClientProvider, { client: queryClient }, children)
        )
      )
  });
  return {
    result,
    readToastMessages: () =>
      store.get(toastNotificationsAtom).map((toast) => toast.message)
  };
};

describe("useConfirmLocalShotsSetupBeforeRender", () => {
  it("probes ComfyUI without the cache and confirms a ready setup", async () => {
    scriptSetupStatus.mockResolvedValue({
      ready: true,
      models: [],
      optionalStepLoras: [
        { name: MINIMAX_H3_STEP_LORAS[4].loraFile, status: "installed" }
      ]
    });
    const { result, readToastMessages } = renderConfirmation();

    let isConfirmed = false;
    await act(async () => {
      isConfirmed = await result.current.confirmLocalShotsSetupBeforeRender(4);
    });

    expect(isConfirmed).toBe(true);
    expect(scriptSetupStatus).toHaveBeenCalledWith({ forceRefresh: true });
    expect(readToastMessages()).toEqual([]);
  });

  it("explains why the render did not start when the setup is incomplete", async () => {
    scriptSetupStatus.mockResolvedValue({
      ready: false,
      models: [],
      optionalStepLoras: [
        { name: MINIMAX_H3_STEP_LORAS[4].loraFile, status: "installed" }
      ]
    });
    const { result, readToastMessages } = renderConfirmation();

    let isConfirmed = true;
    await act(async () => {
      isConfirmed = await result.current.confirmLocalShotsSetupBeforeRender(4);
    });

    expect(isConfirmed).toBe(false);
    expect(readToastMessages()).toEqual([
      i18n.t("localSetup.localRenderBlocked.setupUnfinished")
    ]);
  });

  it("shows the failure when the check cannot reach ComfyUI", async () => {
    scriptSetupStatus.mockRejectedValue(new Error("ComfyUI is unavailable"));
    const { result, readToastMessages } = renderConfirmation();

    let isConfirmed = true;
    await act(async () => {
      isConfirmed = await result.current.confirmLocalShotsSetupBeforeRender(4);
    });

    expect(isConfirmed).toBe(false);
    expect(readToastMessages()).toEqual(["ComfyUI is unavailable"]);
  });

  it("reports the check as running until it settles", async () => {
    const pendingSetupStatus = Promise.withResolvers<unknown>();
    scriptSetupStatus.mockReturnValue(pendingSetupStatus.promise);
    const { result } = renderConfirmation();

    let confirmation: Promise<boolean> = Promise.resolve(false);
    act(() => {
      confirmation = result.current.confirmLocalShotsSetupBeforeRender(4);
    });
    await waitFor(() =>
      expect(result.current.isConfirmingLocalShotsSetup).toBe(true)
    );
    pendingSetupStatus.resolve({
      ready: true,
      models: [],
      optionalStepLoras: [
        { name: MINIMAX_H3_STEP_LORAS[4].loraFile, status: "installed" }
      ]
    });
    await act(async () => {
      await confirmation;
    });
    await waitFor(() =>
      expect(result.current.isConfirmingLocalShotsSetup).toBe(false)
    );
  });
});
