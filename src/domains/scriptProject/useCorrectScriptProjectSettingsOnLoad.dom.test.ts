import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  saveProjectSettingsPatchAsync,
  loadedProject,
  projectPlans,
  subscription,
  signedInUser
} = vi.hoisted(() => ({
  saveProjectSettingsPatchAsync: vi.fn(),
  loadedProject: { value: undefined as unknown },
  projectPlans: {
    data: [] as { status: string; input_settings?: { timeline_ids: null } }[],
    isSuccess: true,
    isFetchedAfterMount: true,
    fetchStatus: "idle"
  },
  subscription: { value: undefined as unknown },
  signedInUser: { email: "" }
}));

vi.mock("./useSaveProjectSettingsPatch", () => ({
  useSaveProjectSettingsPatch: () => ({
    project: loadedProject.value,
    saveProjectSettingsPatchAsync
  })
}));
vi.mock("@domains/plan/usePlans", () => ({
  usePlans: vi.fn(() => projectPlans)
}));
vi.mock("@domains/payment/useCurrentSubscription", () => ({
  useCurrentSubscription: () => subscription.value
}));
vi.mock("@platform/identity", () => ({
  useUser: () => ({
    isLoaded: true,
    user: { emailAddresses: [{ emailAddress: signedInUser.email }] }
  })
}));

import { usePlans } from "@domains/plan/usePlans";

import { useCorrectScriptProjectSettingsOnLoad } from "./useCorrectScriptProjectSettingsOnLoad";

const directorProject = (overrides: Record<string, unknown> = {}) => ({
  id: "project-1",
  type: "script_to_shots",
  origin: "cloud",
  settings: { shot_engine: "happy_wan" },
  ...overrides
});

const openDirectorProject = ({ isRunActive = false } = {}) =>
  renderHook(() =>
    useCorrectScriptProjectSettingsOnLoad("project-1", isRunActive)
  );

describe("useCorrectScriptProjectSettingsOnLoad", () => {
  beforeEach(() => {
    saveProjectSettingsPatchAsync.mockReset().mockResolvedValue(undefined);
    loadedProject.value = directorProject();
    projectPlans.data = [];
    projectPlans.isSuccess = true;
    projectPlans.isFetchedAfterMount = true;
    projectPlans.fetchStatus = "idle";
    subscription.value = { subscriptionType: "free", subscription: undefined };
    signedInUser.email = "customer@example.com";
  });

  it("turns Safety on in a cloud project and saves it once", () => {
    const { rerender } = openDirectorProject();
    rerender();

    expect(saveProjectSettingsPatchAsync).toHaveBeenCalledOnce();
    expect(saveProjectSettingsPatchAsync).toHaveBeenCalledWith({
      safe_mode: true
    });
  });

  it("replaces a retired engine in a cloud project", () => {
    loadedProject.value = directorProject({
      settings: { shot_engine: "seedance_2_5", safe_mode: true }
    });
    openDirectorProject();

    expect(saveProjectSettingsPatchAsync).toHaveBeenCalledWith({
      shot_engine: "runmux_seedance_2_5"
    });
  });

  it("leaves a local project alone", () => {
    loadedProject.value = directorProject({ origin: "local" });
    openDirectorProject();

    expect(usePlans).toHaveBeenLastCalledWith({
      projectId: "project-1",
      enabled: false
    });
    expect(saveProjectSettingsPatchAsync).not.toHaveBeenCalled();
  });

  it("waits for a scenario plan from another tab even without a Timeline list", () => {
    projectPlans.data = [
      { status: "RUNNING", input_settings: { timeline_ids: null } }
    ];
    const { rerender } = openDirectorProject();
    expect(usePlans).toHaveBeenLastCalledWith({
      projectId: "project-1",
      enabled: true
    });
    expect(saveProjectSettingsPatchAsync).not.toHaveBeenCalled();

    projectPlans.data = [
      { status: "COMPLETED", input_settings: { timeline_ids: null } }
    ];
    rerender();
    expect(saveProjectSettingsPatchAsync).toHaveBeenCalledOnce();
  });

  it("leaves the project alone while the subscription is unknown, as when signed out", () => {
    subscription.value = {
      subscriptionType: undefined,
      subscription: undefined
    };
    openDirectorProject();

    expect(saveProjectSettingsPatchAsync).not.toHaveBeenCalled();
  });

  it("waits for fresh cloud history even when an empty list is cached", () => {
    projectPlans.isFetchedAfterMount = false;
    const { rerender } = openDirectorProject();
    expect(saveProjectSettingsPatchAsync).not.toHaveBeenCalled();

    projectPlans.isFetchedAfterMount = true;
    projectPlans.isSuccess = false;
    rerender();
    expect(saveProjectSettingsPatchAsync).not.toHaveBeenCalled();

    projectPlans.isSuccess = true;
    projectPlans.fetchStatus = "fetching";
    rerender();
    expect(saveProjectSettingsPatchAsync).not.toHaveBeenCalled();

    projectPlans.fetchStatus = "idle";
    projectPlans.data = [{ status: "RUNNING" }];
    rerender();
    expect(saveProjectSettingsPatchAsync).not.toHaveBeenCalled();

    projectPlans.data = [{ status: "COMPLETED" }];
    rerender();
    expect(saveProjectSettingsPatchAsync).toHaveBeenCalledOnce();
  });

  it("leaves the project alone while a run is active", () => {
    openDirectorProject({ isRunActive: true });

    expect(saveProjectSettingsPatchAsync).not.toHaveBeenCalled();
  });
});
