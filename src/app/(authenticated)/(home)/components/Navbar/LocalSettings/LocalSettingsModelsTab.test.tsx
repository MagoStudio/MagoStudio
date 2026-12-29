import { i18n } from "@config/i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { connectedModelsTabProps } from "@/stories/fixtures/connectedModelsTabProps";
import { createModelSettingsFixture } from "@/stories/fixtures/createModelSettingsFixture";

import type { ModelOperationResult } from "../../../../../../../desktop/shared/modelSettings";

import { LocalSettingsModelsTab } from "./LocalSettingsModelsTab";

describe("LocalSettingsModelsTab", () => {
  let fixture: ReturnType<typeof createModelSettingsFixture>;
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    fixture = createModelSettingsFixture();
    Object.defineProperty(window, "mago", {
      configurable: true,
      value: { models: fixture.api }
    });
  });
  const mount = (
    overrides: Partial<ComponentProps<typeof LocalSettingsModelsTab>> = {}
  ) =>
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <LocalSettingsModelsTab {...connectedModelsTabProps} {...overrides} />
      </QueryClientProvider>
    );
  const readTabNames = (tabList: HTMLElement) =>
    within(tabList)
      .getAllByRole("tab")
      .map((tab) => tab.textContent?.replace("✓", ""));
  const openDomain = (name: string) =>
    userEvent.click(screen.getByRole("tab", { name: new RegExp(`^${name}`) }));

  it("opens on Text with the Qwen family above the text provider", () => {
    mount();
    const [domainTabs, familyTabs] = screen.getAllByRole("tablist");
    expect(readTabNames(domainTabs)).toEqual(["Text", "Video", "Image"]);
    expect(readTabNames(familyTabs)).toEqual(["Qwen"]);
    expect(
      familyTabs.compareDocumentPosition(screen.getByRole("radiogroup")) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("offers only MiniMax under Video and hides the text provider there", async () => {
    mount();
    await openDomain("Video");
    expect(readTabNames(screen.getAllByRole("tablist")[1])).toEqual([
      "MiniMax"
    ]);
    expect(screen.getByText("MiniMax H3")).toBeVisible();
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Model$/ })
    ).not.toBeInTheDocument();
  });

  it("offers FLUX and Qwen under Image and a model list only for Qwen", async () => {
    mount();
    await openDomain("Image");
    expect(readTabNames(screen.getAllByRole("tablist")[1])).toEqual([
      "FLUX",
      "Qwen"
    ]);
    expect(screen.getByText("FLUX 2 Klein")).toBeVisible();
    await userEvent.click(screen.getByRole("tab", { name: /^Qwen/ }));
    await userEvent.click(screen.getByRole("button", { name: /Model$/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: /^Qwen Image Edit 2511/ })
    );
    expect(
      await screen.findByText("Current file: Qwen-Image-Edit-2511-Q5_K_M.gguf")
    ).toBeVisible();
  });

  it("keeps every domain visible and asks for a connection without ComfyUI", async () => {
    const inspect = vi.spyOn(fixture.api, "inspect");
    mount({ comfyConnectionReady: null });
    expect(screen.getByRole("radiogroup")).toBeVisible();
    for (const domain of ["Video", "Image"]) {
      await openDomain(domain);
      expect(
        screen.getByText(i18n.t("localSettings.hints.connectComfyFirst"))
      ).toBeVisible();
    }
    expect(inspect).not.toHaveBeenCalled();
  });

  it("marks an unselected domain whose model needs attention", async () => {
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => {
      const snapshot = await inspect(request);
      if (request.model === "minimax")
        snapshot.components[0].status = "missing";
      return snapshot;
    });
    mount();
    const attentionLabel = i18n.t("localSettings.tabs.needsAttention");
    const videoTab = screen.getByRole("tab", { name: /^Video/ });
    expect(
      await within(videoTab).findByLabelText(attentionLabel)
    ).toBeVisible();
    await openDomain("Video");
    expect(
      within(screen.getByRole("tab", { name: /^Video/ })).queryByLabelText(
        attentionLabel
      )
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("tab", { name: /^MiniMax/ })).getByLabelText(
        i18n.t("localSettings.statusMark.needsAttention", { label: "MiniMax" })
      )
    ).toBeVisible();
  });

  const reportMissingTextModel = () => {
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => {
      const snapshot = await inspect(request);
      if (request.model === "text") {
        snapshot.components[0].status = "missing";
        snapshot.modelProblem = { status: "error", message: "Load failed" };
      }
      return snapshot;
    });
  };
  const queryTextAttentionDot = () =>
    within(screen.getByRole("tab", { name: /^Text/ })).queryByLabelText(
      i18n.t("localSettings.tabs.needsAttention")
    );

  it("marks Text from another domain when the text provider is not ready", async () => {
    mount({ textModelReady: false });
    expect(queryTextAttentionDot()).not.toBeInTheDocument();
    await openDomain("Video");
    expect(queryTextAttentionDot()).toBeVisible();
  });

  it("does not mark Text for a broken local model while Cloud works", async () => {
    reportMissingTextModel();
    mount({ textModelProvider: "cloud", textModelReady: true });
    expect(
      await within(screen.getByRole("tab", { name: /^Qwen/ })).findByLabelText(
        i18n.t("localSettings.statusMark.needsAttention", { label: "Qwen" })
      )
    ).toBeVisible();
    await openDomain("Video");
    expect(queryTextAttentionDot()).not.toBeInTheDocument();
  });

  it("locks the other tabs while a check runs", async () => {
    const pendingCheck = Promise.withResolvers<ModelOperationResult>();
    vi.spyOn(fixture.api, "check").mockReturnValue(pendingCheck.promise);
    mount();
    await openDomain("Image");
    await userEvent.click(
      await screen.findByRole("button", { name: "Check model format" })
    );
    for (const name of [/^Text/, /^Video/, /^Qwen/])
      expect(screen.getByRole("tab", { name })).toHaveAttribute(
        "aria-disabled",
        "true"
      );
    expect(screen.getByRole("tab", { name: /^Image/ })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    pendingCheck.resolve({ status: "success", message: "Checked" });
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: /^Text/ })).not.toHaveAttribute(
        "aria-disabled",
        "true"
      )
    );
  });

  it("stays on the selected domain when the endpoint changes", async () => {
    const queryClient = new QueryClient();
    const tabWithEndpoint = (comfyEndpoint: string) => (
      <QueryClientProvider client={queryClient}>
        <LocalSettingsModelsTab
          {...connectedModelsTabProps}
          comfyEndpoint={comfyEndpoint}
        />
      </QueryClientProvider>
    );
    const { rerender } = render(tabWithEndpoint("http://127.0.0.1:8188"));
    await openDomain("Video");
    rerender(tabWithEndpoint("http://127.0.0.1:8189"));
    expect(screen.getByRole("tab", { name: /^Video/ })).toHaveAttribute(
      "aria-selected",
      "true"
    );
  });
});
