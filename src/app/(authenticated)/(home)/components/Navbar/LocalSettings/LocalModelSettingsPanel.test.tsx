import { i18n } from "@config/i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { connectedModelsTabProps } from "@/stories/fixtures/connectedModelsTabProps";
import { createModelSettingsFixture } from "@/stories/fixtures/createModelSettingsFixture";

import { LOCAL_MODEL_LICENSES } from "../../../../../../../desktop/shared/localModelLicenses";
import {
  H3_BRIDGE_REQUIREMENTS_MISSING,
  MINIMAX_H3_BRIDGED_ENCODER_FILENAME,
  MINIMAX_H3_NATIVE_ENCODER_FILENAME,
  MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME
} from "../../../../../../../desktop/shared/minimaxH3EncoderBridge";
import { MINIMAX_H3_SPEEDUPS } from "../../../../../../../desktop/shared/minimaxH3Speedups";

import { LocalSettingsModelsTab } from "./LocalSettingsModelsTab";

describe("LocalModelSettingsPanel", () => {
  let fixture: ReturnType<typeof createModelSettingsFixture>;
  beforeEach(() => {
    void i18n.changeLanguage("en");
    fixture = createModelSettingsFixture();
    Object.defineProperty(window, "mago", {
      configurable: true,
      value: { models: fixture.api }
    });
  });
  afterEach(() => vi.restoreAllMocks());
  const mount = () =>
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <LocalSettingsModelsTab {...connectedModelsTabProps} />
      </QueryClientProvider>
    );
  const selectDomain = async (name: "Text" | "Video" | "Image") => {
    await userEvent.click(
      screen.getByRole("tab", { name: new RegExp(`^${name}`) })
    );
  };
  const openFileList = async () => {
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", { name: /Existing model file/ })
    );
    return screen.findByRole("listbox");
  };
  const selectFile = async (filename: string) => {
    const user = userEvent.setup();
    await openFileList();
    await user.click(
      await screen.findByRole("option", {
        name: (accessibleName) => accessibleName.includes(filename)
      })
    );
  };
  it("shows ready, missing and failed component marks without opening each component", async () => {
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => {
      const snapshot = await inspect(request);
      if (request.model === "minimax") {
        snapshot.components.find((item) => item.role === "audioVae")!.status =
          "missing";
        snapshot.components.find((item) => item.role === "lora")!.problem = {
          status: "error",
          message: "Load failed"
        };
      }
      return snapshot;
    });
    mount();
    await screen.findByLabelText("Model variant");
    await selectDomain("Video");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Component/ }));
    const ready = await screen.findByRole("option", { name: /^Video VAE/ });
    const missing = screen.getByRole("option", { name: /^Audio VAE/ });
    const failed = screen.getByRole("option", { name: /^Speedup LoRA/ });
    expect(
      within(ready).getByLabelText(
        i18n.t("localSettings.statusMark.ready", { label: "Video VAE" })
      )
    ).toBeInTheDocument();
    for (const [option, label] of [
      [missing, "Audio VAE"],
      [failed, "Speedup LoRA"]
    ] as const) {
      expect(
        within(option).getByLabelText(
          i18n.t("localSettings.statusMark.needsAttention", { label })
        )
      ).toBeInTheDocument();
    }
    await user.click(missing);
    expect(screen.getByRole("button", { name: /Component/ })).toHaveTextContent(
      "Audio VAE"
    );
  });
  it("offers a missing recommended file with a download instead of listing it as a local file", async () => {
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => {
      const snapshot = await inspect(request);
      if (request.model === "text") {
        snapshot.components[0].status = "missing";
        snapshot.components[0].path = null;
        snapshot.components[0].recommendedFile.isInstalled = false;
        snapshot.components[0].choices = [
          {
            filename: "other-text-model.safetensors",
            path: "D:/models/other-text-model.safetensors",
            hasPassedModelCheck: false,
            formatCheckOutcome: "untested",
            loadTestOutcome: "untested",
            missingNodes: [],
            latestFileCheck: null,
            sourceUrl: null,
            expectedSha256: null,
            actualSha256: null
          }
        ];
      }
      return snapshot;
    });
    mount();
    const trigger = await screen.findByRole("button", {
      name: /Existing model file/
    });
    expect(trigger).toHaveTextContent("qwen3.8_27b_w4a8.safetensors");
    expect(trigger).toHaveTextContent("Not installed");
    expect(
      screen.getByText("This file is not installed on the ComfyUI host yet.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Download..." })
    ).toBeInTheDocument();
    await selectFile("other-text-model.safetensors");
    expect(
      screen.queryByRole("button", { name: "Download..." })
    ).not.toBeInTheDocument();
    await screen.findByText(
      "Settings saved. Changes apply to the next model load."
    );
    expect(fixture.settings.models.text?.bindings["qwen38-27b-w4a8:main"]).toBe(
      "other-text-model.safetensors"
    );
  });
  it("lists the recommended file once and marks installed and checked files", async () => {
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => {
      const snapshot = await inspect(request);
      if (request.model === "text") {
        const [main] = snapshot.components;
        main.recommendedFile.filename = "QWEN3.8_27B_W4A8.safetensors";
        main.choices = [
          {
            filename: "QWEN3.8_27B_W4A8.safetensors",
            path: "D:/models/QWEN3.8_27B_W4A8.safetensors",
            hasPassedModelCheck: false,
            formatCheckOutcome: "untested",
            loadTestOutcome: "untested",
            missingNodes: [],
            latestFileCheck: null,
            sourceUrl: null,
            expectedSha256: null,
            actualSha256: null
          },
          {
            filename: "custom-main.safetensors",
            path: "D:/models/custom-main.safetensors",
            hasPassedModelCheck: true,
            formatCheckOutcome: "untested",
            loadTestOutcome: "untested",
            missingNodes: [],
            latestFileCheck: null,
            sourceUrl: null,
            expectedSha256: null,
            actualSha256: null
          },
          {
            filename: "wrong-shape.safetensors",
            path: "D:/models/wrong-shape.safetensors",
            hasPassedModelCheck: false,
            formatCheckOutcome: "untested",
            loadTestOutcome: "untested",
            missingNodes: [],
            latestFileCheck: null,
            sourceUrl: null,
            expectedSha256: null,
            actualSha256: null
          }
        ];
      }
      return snapshot;
    });
    mount();
    const list = await openFileList();
    const [recommendedSection, localSection] =
      within(list).getAllByRole("group");
    expect(
      within(recommendedSection).getByText("Recommended model")
    ).toBeInTheDocument();
    expect(
      within(recommendedSection)
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(["✓QWEN3.8_27B_W4A8.safetensors"]);
    expect(within(localSection).getByText("Local files")).toBeInTheDocument();
    expect(
      within(localSection)
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(["✓custom-main.safetensors", "wrong-shape.safetensors"]);
    expect(
      within(recommendedSection).getByLabelText(
        i18n.t("localSettings.statusMark.ready", {
          label: "QWEN3.8_27B_W4A8.safetensors: installed"
        })
      )
    ).toBeInTheDocument();
    expect(
      within(localSection).getByLabelText(
        i18n.t("localSettings.statusMark.ready", {
          label: "custom-main.safetensors: passed a check"
        })
      )
    ).toBeInTheDocument();
  });
  it("keeps a chosen model variant while inspecting another model", async () => {
    mount();
    await screen.findByLabelText("Model variant");
    expect(screen.getByLabelText("Model variant")).toHaveValue("auto");
    fireEvent.change(screen.getByLabelText("Model variant"), {
      target: { value: "qwen38-27b-w4a8" }
    });
    await screen.findByText(
      "Settings saved. Changes apply to the next model load."
    );
    expect(fixture.settings.models.text?.variant).toBe("qwen38-27b-w4a8");
    await selectDomain("Video");
    await screen.findByRole("button", { name: /Component/ });
    expect(screen.getByText("MiniMax H3")).toBeVisible();
    await selectDomain("Text");
    await waitFor(() =>
      expect(screen.getByLabelText("Model variant")).toHaveValue(
        "qwen38-27b-w4a8"
      )
    );
  });
  it("checks a picked file and keeps the file in use when the check fails", async () => {
    mount();
    await screen.findByRole("button", { name: /Existing model file/ });
    for (const removedButton of [
      "Check compatibility",
      "Use this file",
      "Restore recommended"
    ])
      expect(
        screen.queryByRole("button", { name: removedButton })
      ).not.toBeInTheDocument();
    await selectFile("wrong-shape.safetensors");
    const mismatch = await screen.findByText(
      "Tensor shape mismatch against the recommended component"
    );
    expect(mismatch.closest('[role="status"]')).toBeInTheDocument();
    expect(fixture.settings.models.text).toBeUndefined();
    expect(
      screen.getByText("Current file: qwen3.8_27b_w4a8.safetensors")
    ).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByTestId("model-file-details-button"));
    const details = await screen.findByRole("dialog");
    expect(details).toHaveTextContent('"comparedTensors": 0');
    expect(
      within(details).getByRole("button", { name: "Test candidate load" })
    ).toBeInTheDocument();
    expect(
      within(details).getByRole("button", { name: "Compute file hash" })
    ).toBeInTheDocument();
  });
  it("uses a picked file once its check passes and reverts when the recommended file is picked", async () => {
    mount();
    await screen.findByRole("button", { name: /Existing model file/ });
    const checkSpy = vi.spyOn(fixture.api, "check");
    await selectFile("custom-main.safetensors");
    const saved = await screen.findByText(
      "Settings saved. Changes apply to the next model load."
    );
    expect(saved.closest('[role="status"]')?.textContent).toBe(
      "Settings saved. Changes apply to the next model load."
    );
    expect(checkSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "compatibility",
        filename: "custom-main.safetensors"
      })
    );
    expect(fixture.settings.models.text?.variant).toBe("qwen38-27b-w4a8");
    expect(fixture.settings.models.text?.bindings["qwen38-27b-w4a8:main"]).toBe(
      "custom-main.safetensors"
    );
    await screen.findByText("Current file: custom-main.safetensors");
    checkSpy.mockClear();
    await selectFile("qwen3.8_27b_w4a8.safetensors");
    await screen.findByText("Current file: qwen3.8_27b_w4a8.safetensors");
    expect(
      fixture.settings.models.text?.bindings["qwen38-27b-w4a8:main"]
    ).toBeUndefined();
    expect(checkSpy).not.toHaveBeenCalled();
  });
  it("rechecks the current file's format without saving or loading it", async () => {
    const check = vi.spyOn(fixture.api, "check");
    const save = vi.spyOn(fixture.api, "save");
    mount();
    await screen.findByRole("button", { name: "Check model format" });
    await selectFile("custom-main.safetensors");
    await screen.findByText("Current file: custom-main.safetensors");
    const switchCheck = check.mock.calls[0]![0];
    expect(switchCheck).toMatchObject({
      action: "compatibility",
      filename: "custom-main.safetensors",
      role: "main"
    });
    save.mockClear();
    check.mockClear();

    const formatButton = screen.getByRole("button", {
      name: "Check model format"
    });
    expect(formatButton.closest("details")).toBeNull();
    expect(
      within(formatButton.parentElement!).getByText("Model format check passed")
    ).toBeVisible();
    await userEvent.click(formatButton);
    expect(await screen.findByText("Component check passed")).toBeVisible();
    expect(check).toHaveBeenCalledExactlyOnceWith(switchCheck);
    expect(save).not.toHaveBeenCalled();

    const troubleshooting = screen
      .getByText("Troubleshooting")
      .closest("details")!;
    expect(troubleshooting.open).toBe(false);
    await userEvent.click(screen.getByText("Troubleshooting"));
    await userEvent.click(
      within(troubleshooting).getByRole("button", { name: "Test model load" })
    );
    await waitFor(() =>
      expect(check).toHaveBeenLastCalledWith({ ...switchCheck, action: "load" })
    );
    expect(
      await within(troubleshooting).findByText("File load test passed")
    ).toBeVisible();
    expect(
      within(formatButton.parentElement!).getByText("Model format check passed")
    ).toBeVisible();
  });
  it("rechecks the speedup LoRA in use without reselecting its file", async () => {
    const check = vi.spyOn(fixture.api, "check");
    const save = vi.spyOn(fixture.api, "save");
    const snapshot = await fixture.api.inspect({ model: "minimax" });
    const speedup = snapshot.components.find(({ role }) => role === "lora")!;
    mount();
    await screen.findByLabelText("Model variant");
    await selectDomain("Video");
    await userEvent.click(screen.getByRole("button", { name: /Component/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: /^Speedup LoRA/ })
    );
    expect(
      screen.getByText(`Current file: ${speedup.selectedFile}`)
    ).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Check model format" })
    );
    expect(await screen.findByText("Model format check passed")).toBeVisible();
    expect(check).toHaveBeenCalledExactlyOnceWith({
      endpoint: snapshot.endpoint,
      model: "minimax",
      role: "lora",
      action: "compatibility",
      filename: speedup.selectedFile
    });
    expect(save).not.toHaveBeenCalled();
  });
  it("marks an installed PDD preset and targets it when its format check is inconclusive", async () => {
    const pdd = MINIMAX_H3_SPEEDUPS.pdd_acc_8_step.filename;
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => {
      const snapshot = await inspect(request);
      if (request.model === "minimax") {
        const lora = snapshot.components.find((item) => item.role === "lora")!;
        lora.choices.push({
          ...lora.choices[0]!,
          filename: pdd,
          isInstalled: true,
          hasPassedModelCheck: false,
          formatCheckOutcome: "inconclusive"
        });
      }
      return snapshot;
    });
    const check = vi.spyOn(fixture.api, "check").mockResolvedValue({
      status: "unknown",
      message: "Test this candidate with the selected base model."
    });
    const save = vi.spyOn(fixture.api, "save");
    mount();
    await screen.findByLabelText("Model variant");
    await selectDomain("Video");
    await userEvent.click(screen.getByRole("button", { name: /Component/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: /^Speedup LoRA/ })
    );
    const list = await openFileList();
    const option = within(list).getByRole("option", {
      name: /PDD Accelerator/
    });
    expect(
      within(option).getByLabelText(
        i18n.t("localSettings.statusMark.ready", {
          label: i18n.t("modelSettings.fileInstalled", { file: pdd })
        })
      )
    ).toBeVisible();
    await userEvent.click(option);
    await screen.findByText(
      "Test this candidate with the selected base model."
    );
    expect(screen.getByText(`Selected for checking: ${pdd}`)).toBeVisible();
    expect(screen.getByText("Model format check inconclusive")).toBeVisible();
    check.mockClear();
    await userEvent.click(
      screen.getByRole("button", { name: "Check model format" })
    );
    expect(check).toHaveBeenCalledExactlyOnceWith({
      endpoint: "http://127.0.0.1:8188",
      action: "compatibility",
      model: "minimax",
      role: "lora",
      filename: pdd
    });
    expect(save).not.toHaveBeenCalled();
  });
  const pickEncoderWithMissingAdapter = async (
    download = Promise.resolve()
  ) => {
    fixture = createModelSettingsFixture({ isEncoderBridgeOffered: true });
    const downloadRequirement = vi.fn(async () => {
      await download;
      fixture.installEncoderBridgeAdapter();
      return { outcome: "saved" as const, savedTo: "D:/ComfyUI/models" };
    });
    Object.defineProperty(window, "mago", {
      configurable: true,
      value: {
        models: fixture.api,
        localSetup: {
          downloadRequirement,
          acceptedModelLicenseRepos: async () =>
            LOCAL_MODEL_LICENSES.map((license) => license.huggingFaceRepo)
        }
      }
    });
    const check = vi.spyOn(fixture.api, "check");
    mount();
    await screen.findByLabelText("Model variant");
    await selectDomain("Video");
    await userEvent.click(screen.getByRole("button", { name: /Component/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: /^Text encoder/ })
    );
    await selectFile(i18n.t("modelSettings.encoderBridge.label"));
    return { check, downloadRequirement };
  };
  it("keeps the native H3 encoder when it is reselected during the adapter download", async () => {
    const pending = Promise.withResolvers<void>();
    const { check, downloadRequirement } = await pickEncoderWithMissingAdapter(
      pending.promise
    );
    const save = vi.spyOn(fixture.api, "save");
    await userEvent.click(
      await screen.findByRole("button", { name: "Download..." })
    );
    await waitFor(() => expect(downloadRequirement).toHaveBeenCalledOnce());
    await selectFile("qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors");
    await act(async () => {
      pending.resolve();
      await downloadRequirement.mock.results[0].value;
    });
    expect(check).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(fixture.settings.models.minimax?.bindings["int8:encoder"]).toBe(
      MINIMAX_H3_NATIVE_ENCODER_FILENAME
    );
  });
  it("translates a bridge requirement error returned by the desktop after the check", async () => {
    await pickEncoderWithMissingAdapter();
    vi.spyOn(fixture.api, "save").mockRejectedValueOnce(
      new Error(
        `Error invoking remote method: Error: ${H3_BRIDGE_REQUIREMENTS_MISSING}`
      )
    );
    await userEvent.click(
      await screen.findByRole("button", {
        name: i18n.t("localSetup.requirementDownload.download")
      })
    );
    expect(
      await screen.findByText(
        i18n.t("modelSettings.encoderBridge.requirementsMissing")
      )
    ).toBeInTheDocument();
  });
  it("switches the H3 encoder to Qwen3.8 27B only after its adapter is downloaded", async () => {
    const { check, downloadRequirement } =
      await pickEncoderWithMissingAdapter();
    expect(
      screen.getByText(i18n.t("modelSettings.encoderBridge.adapterMissing"))
    ).toBeInTheDocument();
    expect(
      screen.getByText(i18n.t("modelSettings.encoderBridge.hint"))
    ).toBeInTheDocument();
    expect(check).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId("model-file-details-button"));
    await userEvent.click(
      await screen.findByRole("button", { name: "Test candidate load" })
    );
    await waitFor(() => expect(check).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Test candidate load" })
      ).not.toHaveAttribute("aria-disabled", "true")
    );
    await userEvent.keyboard("{Escape}");
    expect(fixture.settings.models.minimax?.bindings["int8:encoder"]).toBe(
      MINIMAX_H3_NATIVE_ENCODER_FILENAME
    );
    await downloadRecommendedFile();
    expect(downloadRequirement).toHaveBeenCalledExactlyOnceWith(
      MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_FILENAME,
      expect.anything()
    );
    await waitFor(() =>
      expect(
        fixture.settings.models.minimax?.bindings["int8:encoder"]
      ).toBeUndefined()
    );
    const installed = await fixture.api.inspect({ model: "minimax" });
    expect(
      installed.components.find((c) => c.role === "encoder")?.selectedFile
    ).toBe(MINIMAX_H3_BRIDGED_ENCODER_FILENAME);
  });
  const mockMissingRecommendedFileDownload = () => {
    let isRecommendedFileDownloaded = false;
    const inspect = fixture.api.inspect;
    const save = fixture.api.save;
    const reportRecommendedFileState = (
      snapshot: Awaited<ReturnType<typeof fixture.api.inspect>>
    ) => {
      snapshot.components[0].recommendedFile.isInstalled =
        isRecommendedFileDownloaded;
      if (!isRecommendedFileDownloaded)
        snapshot.components[0].choices = snapshot.components[0].choices.filter(
          (choice) => choice.filename !== snapshot.components[0].filename
        );
      return snapshot;
    };
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) =>
      reportRecommendedFileState(await inspect(request))
    );
    vi.spyOn(fixture.api, "save").mockImplementation(async (request) =>
      reportRecommendedFileState(await save(request))
    );
    const downloadRequirement = vi.fn(async () => {
      isRecommendedFileDownloaded = true;
      return { outcome: "saved" as const, savedTo: "D:/ComfyUI/models" };
    });
    Object.defineProperty(window, "mago", {
      configurable: true,
      value: {
        models: fixture.api,
        localSetup: {
          downloadRequirement,
          acceptedModelLicenseRepos: async () =>
            LOCAL_MODEL_LICENSES.map((license) => license.huggingFaceRepo)
        }
      }
    });
    return downloadRequirement;
  };
  const downloadRecommendedFile = async () => {
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", { name: "Download..." })
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Download..." })
      ).not.toBeInTheDocument()
    );
  };
  it("uses a downloaded recommended file when no other file was set up", async () => {
    const downloadRequirement = mockMissingRecommendedFileDownload();
    mount();
    await screen.findByText("Current file: qwen3.8_27b_w4a8.safetensors");
    await downloadRecommendedFile();
    expect(downloadRequirement).toHaveBeenCalled();
    expect(
      fixture.settings.models.text?.bindings["qwen38-27b-w4a8:main"]
    ).toBeUndefined();
    const trigger = screen.getByRole("button", {
      name: /Existing model file/
    });
    await waitFor(() => expect(trigger).not.toHaveTextContent("Not installed"));
    expect(trigger).toHaveTextContent("qwen3.8_27b_w4a8.safetensors");
    expect(
      screen.getByText("Current file: qwen3.8_27b_w4a8.safetensors")
    ).toBeInTheDocument();
  });
  it("keeps the file that was set up when the recommended file finishes downloading", async () => {
    const downloadRequirement = mockMissingRecommendedFileDownload();
    mount();
    await screen.findByText("Current file: qwen3.8_27b_w4a8.safetensors");
    await selectFile("custom-main.safetensors");
    await screen.findByText("Current file: custom-main.safetensors");
    await selectFile("qwen3.8_27b_w4a8.safetensors");
    await downloadRecommendedFile();
    expect(downloadRequirement).toHaveBeenCalled();
    expect(fixture.settings.models.text?.bindings["qwen38-27b-w4a8:main"]).toBe(
      "custom-main.safetensors"
    );
    expect(
      screen.getByText("Current file: custom-main.safetensors")
    ).toBeInTheDocument();
  });
  it("downloads the missing Pika 4-step choice while the installed 8-step file stays active", async () => {
    const filename = MINIMAX_H3_SPEEDUPS.pika_flex_4_step.filename;
    const hdFilename = MINIMAX_H3_SPEEDUPS.pika_flex_8_step.filename;
    let installed = false;
    const downloadRequirement = vi.fn(async () => {
      installed = true;
      return { outcome: "saved", savedTo: filename };
    });
    Object.assign(window.mago, {
      localSetup: {
        downloadRequirement,
        acceptedModelLicenseRepos: async () =>
          LOCAL_MODEL_LICENSES.map((license) => license.huggingFaceRepo)
      }
    });
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => {
      const snapshot = await inspect(request);
      if (request.model === "minimax") {
        const lora = snapshot.components.find((item) => item.role === "lora")!;
        lora.choices.push({
          ...lora.choices[0]!,
          filename,
          isInstalled: installed,
          path: installed ? filename : null,
          sourceUrl: `https://example.test/${filename}`
        });
      }
      return snapshot;
    });
    mount();
    await screen.findByLabelText("Model variant");
    await selectDomain("Video");
    await userEvent.click(screen.getByRole("button", { name: /Component/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: /^Speedup LoRA/ })
    );
    expect(
      screen.queryByRole("button", { name: "Download..." })
    ).not.toBeInTheDocument();
    await selectFile(i18n.t("script_project.h3_speedups.pika_flex_4_step"));
    await downloadRecommendedFile();
    expect(downloadRequirement).toHaveBeenCalledExactlyOnceWith(filename, {
      endpoint: "http://127.0.0.1:8188",
      replaceExistingNodePackIn: undefined
    });
    expect(screen.getByText(`Current file: ${hdFilename}`)).toBeVisible();
  });
  it("reverts without a check when the recommended file is installed with different casing", async () => {
    const lowercaseRecommendedFilename = "QWEN3.8_27B_W4A8.safetensors";
    const installRecommendedFileInLowercase = (
      snapshot: Awaited<ReturnType<typeof fixture.api.inspect>>
    ) => {
      const textComponent = snapshot.components[0];
      textComponent.recommendedFile.filename = lowercaseRecommendedFilename;
      textComponent.choices = textComponent.choices.map((choice) =>
        choice.filename === textComponent.filename
          ? { ...choice, filename: lowercaseRecommendedFilename }
          : choice
      );
      return snapshot;
    };
    const inspect = fixture.api.inspect;
    const save = fixture.api.save;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) =>
      request.model === "text"
        ? installRecommendedFileInLowercase(await inspect(request))
        : inspect(request)
    );
    vi.spyOn(fixture.api, "save").mockImplementation(async (request) =>
      request.model === "text"
        ? installRecommendedFileInLowercase(await save(request))
        : save(request)
    );
    mount();
    await screen.findByRole("button", { name: /Existing model file/ });
    await selectFile("custom-main.safetensors");
    await screen.findByText("Current file: custom-main.safetensors");
    const checkSpy = vi.spyOn(fixture.api, "check");
    await selectFile(lowercaseRecommendedFilename);
    await waitFor(() =>
      expect(
        fixture.settings.models.text?.bindings["qwen38-27b-w4a8:main"]
      ).toBeUndefined()
    );
    expect(checkSpy).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole("button", { name: "Check model format" })
    );
    await waitFor(() =>
      expect(checkSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "compatibility",
          filename: lowercaseRecommendedFilename
        })
      )
    );
  });
  it("shows the last check of the picked file next to its details button", async () => {
    mount();
    await screen.findByRole("button", { name: /Existing model file/ });
    expect(
      await screen.findByTestId("model-file-last-check")
    ).toHaveTextContent("Not checked yet");
    await selectFile("custom-main.safetensors");
    await screen.findByText("Current file: custom-main.safetensors");
    await waitFor(() =>
      expect(screen.getByTestId("model-file-last-check").textContent).toMatch(
        /^Last check: compatibility passed, .*2026/
      )
    );
    expect(screen.getByTestId("model-file-last-check").nextElementSibling).toBe(
      screen.getByTestId("model-file-details-button")
    );
  });
  const reportCustomMainLoadTest = (
    readLoadTestOutcome: () => "passed" | "failed" | "untested"
  ) => {
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => {
      const snapshot = await inspect(request);
      const loadTestOutcome = readLoadTestOutcome();
      snapshot.components[0].choices = snapshot.components[0].choices.map(
        (choice) =>
          choice.filename === "custom-main.safetensors"
            ? {
                ...choice,
                hasPassedModelCheck: loadTestOutcome === "passed",
                loadTestOutcome
              }
            : choice
      );
      return snapshot;
    });
  };
  it("uses a picked file once its candidate load test passes after an inconclusive check", async () => {
    let hasLoadTestPassed = false;
    reportCustomMainLoadTest(() => (hasLoadTestPassed ? "passed" : "untested"));
    vi.spyOn(fixture.api, "check").mockImplementation(async (request) => {
      if (request.action !== "load")
        return {
          status: "unknown",
          message: "No comparable reference",
          details: { action: request.action }
        };
      hasLoadTestPassed = true;
      return {
        status: "success",
        message: "Loaded",
        details: { action: "load" }
      };
    });
    const user = userEvent.setup();
    mount();
    await screen.findByRole("button", { name: /Existing model file/ });
    await selectFile("custom-main.safetensors");
    await screen.findByText("No comparable reference");
    expect(
      fixture.settings.models.text?.bindings["qwen38-27b-w4a8:main"]
    ).toBeUndefined();
    await user.click(screen.getByTestId("model-file-details-button"));
    await user.click(
      await screen.findByRole("button", { name: "Test candidate load" })
    );
    await waitFor(() =>
      expect(
        fixture.settings.models.text?.bindings["qwen38-27b-w4a8:main"]
      ).toBe("custom-main.safetensors")
    );
  });
  it("does not check a picked file whose last load test failed", async () => {
    reportCustomMainLoadTest(() => "failed");
    const checkSpy = vi.spyOn(fixture.api, "check");
    mount();
    await screen.findByRole("button", { name: /Existing model file/ });
    await selectFile("custom-main.safetensors");
    expect(
      await screen.findByText(i18n.t("modelSettings.fileFailedLoadTest"))
    ).toBeInTheDocument();
    expect(checkSpy).not.toHaveBeenCalled();
  });
  it("describes the picked file in the details popover and hashes that file", async () => {
    const user = userEvent.setup();
    const checkSpy = vi.spyOn(fixture.api, "check");
    mount();
    await screen.findByRole("button", { name: /Existing model file/ });
    await selectFile("wrong-shape.safetensors");
    await screen.findByText(
      "Tensor shape mismatch against the recommended component"
    );
    await user.click(screen.getByTestId("model-file-details-button"));
    expect(
      await screen.findByText(/^Path: .*wrong-shape\.safetensors$/)
    ).toBeInTheDocument();
    checkSpy.mockClear();
    await user.click(screen.getByRole("button", { name: "Compute file hash" }));
    await waitFor(() =>
      expect(checkSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "hash",
          filename: "wrong-shape.safetensors"
        })
      )
    );
  });
  it("keeps LTX upscaling warnings out of Model Settings", async () => {
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => ({
      ...(await inspect(request)),
      missingUpscaleNodes: [
        {
          name: "LtxTiledSamplerPatch",
          url: "https://github.com/MagoStudio/ComfyUI-MagoNodes",
          installKind: "node",
          status: "missing",
          downloadUrl: "https://example.test/MagoNodes.zip"
        }
      ]
    }));
    mount();
    const files = await screen.findByText("Change file or variant");
    expect(screen.queryByText(/LtxTiledSamplerPatch/)).not.toBeInTheDocument();
    expect(
      files.compareDocumentPosition(screen.getByText("Load settings")) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
  it("lists missing nodes above the files and does not switch to a file that needs them", async () => {
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => {
      const snapshot = await inspect(request);
      const customMain = snapshot.components[0].choices.find(
        (choice) => choice.filename === "custom-main.safetensors"
      );
      if (customMain)
        customMain.missingNodes = [
          {
            name: "UnetLoaderGGUF",
            url: "https://github.com/city96/ComfyUI-GGUF",
            installKind: "node",
            status: "missing",
            downloadUrl: "https://example.test/ComfyUI-GGUF.zip"
          }
        ];
      return snapshot;
    });
    const checkSpy = vi.spyOn(fixture.api, "check");
    mount();
    await screen.findByRole("button", { name: /Existing model file/ });
    expect(screen.queryByTestId("missing-model-nodes")).not.toBeInTheDocument();
    await selectFile("custom-main.safetensors");
    const missingNodes = await screen.findByTestId("missing-model-nodes");
    expect(missingNodes).toHaveTextContent(
      "Missing ComfyUI nodes for custom-main.safetensors"
    );
    expect(missingNodes).toHaveTextContent("Missing nodes: UnetLoaderGGUF");
    expect(
      within(missingNodes).getByRole("link", { name: "ComfyUI-GGUF" })
    ).toBeInTheDocument();
    expect(
      within(missingNodes).getByRole("button", {
        name: "Download and install..."
      })
    ).toBeInTheDocument();
    const filesHeading = screen.getByText("Change file or variant");
    expect(
      missingNodes.compareDocumentPosition(filesHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(checkSpy).not.toHaveBeenCalled();
    expect(fixture.settings.models.text).toBeUndefined();
    expect(
      within(
        screen.getByRole("button", { name: /Existing model file/ })
      ).queryByLabelText(
        i18n.t("localSettings.statusMark.ready", {
          label: "custom-main.safetensors: passed a check"
        })
      )
    ).not.toBeInTheDocument();
  });
  it("saves the ComfyUI memory policy", async () => {
    mount();
    await screen.findByRole("button", { name: /Existing model file/ });
    await selectDomain("Video");
    await screen.findByRole("button", { name: /Component/ });
    fireEvent.click(screen.getByText("Load settings"));
    expect(await screen.findByLabelText("ComfyUI memory policy")).toHaveValue(
      "auto"
    );
    fireEvent.change(screen.getByLabelText("ComfyUI memory policy"), {
      target: { value: "low-vram" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Save load settings" }));
    await screen.findByText(
      "Saved. Restart ComfyUI when idle to apply the server memory policy."
    );
    expect(fixture.settings.memoryPolicy).toBe("low-vram");
  });
  it("restores GGUF load controls only for Q3 and Q5", async () => {
    mount();
    const variant = await screen.findByLabelText(
      i18n.t("modelSettings.variant")
    );
    fireEvent.change(variant, { target: { value: "qwen38-27b-q3" } });
    fireEvent.click(
      await screen.findByText(i18n.t("modelSettings.loadHeading"))
    );
    const getField = (field: string) =>
      screen.getByLabelText(i18n.t("modelSettings." + field));
    fireEvent.change(
      await screen.findByLabelText(i18n.t("modelSettings.loadMode")),
      { target: { value: "custom" } }
    );
    fireEvent.change(getField("gpuLayers"), { target: { value: "7" } });
    fireEvent.change(getField("context"), { target: { value: "8192" } });
    fireEvent.change(getField("batch"), { target: { value: "256" } });
    fireEvent.click(getField("memoryMap"));
    fireEvent.click(getField("cacheOffload"));
    fireEvent.click(
      screen.getByRole("button", { name: i18n.t("modelSettings.saveLoad") })
    );
    const saved = {
      mode: "custom",
      gpuLayers: 7,
      context: 8192,
      batch: 256,
      offloadCache: false,
      memoryMap: true
    };
    await waitFor(() =>
      expect(fixture.settings.models.text?.text).toEqual(saved)
    );
    fireEvent.change(variant, { target: { value: "qwen38-27b-w4a8" } });
    await screen.findByLabelText(i18n.t("modelSettings.encoderDevice"));
    expect(
      screen.queryByLabelText(i18n.t("modelSettings.loadMode"))
    ).not.toBeInTheDocument();
    fireEvent.change(variant, { target: { value: "qwen38-27b-q5" } });
    expect(
      await screen.findByLabelText(i18n.t("modelSettings.gpuLayers"))
    ).toHaveValue(7);
    expect(fixture.settings.models.text?.text).toEqual(saved);
  });
  it("saves an installed native H3 encoder on a remote host without a Python check", async () => {
    const inspect = fixture.api.inspect;
    vi.spyOn(fixture.api, "inspect").mockImplementation(async (request) => {
      const snapshot = await inspect(request);
      snapshot.local = false;
      snapshot.python = null;
      const native = snapshot.components
        .find((c) => c.role === "encoder")
        ?.choices.find(
          (file) => file.filename === MINIMAX_H3_NATIVE_ENCODER_FILENAME
        );
      if (native) native.isInstalled = true;
      return snapshot;
    });
    const check = vi.spyOn(fixture.api, "check");
    mount();
    await screen.findByLabelText(i18n.t("modelSettings.variant"));
    await selectDomain("Video");
    await userEvent.click(screen.getByRole("button", { name: /Component/ }));
    await userEvent.click(
      await screen.findByRole("option", { name: /^Text encoder/ })
    );
    await selectFile(MINIMAX_H3_NATIVE_ENCODER_FILENAME);
    await waitFor(() =>
      expect(fixture.settings.models.minimax?.bindings["int8:encoder"]).toBe(
        MINIMAX_H3_NATIVE_ENCODER_FILENAME
      )
    );
    expect(check).not.toHaveBeenCalled();
  });
  it("offers the ComfyUI memory policy and text encoder device for the text model", async () => {
    mount();
    await screen.findByRole("button", { name: /Existing model file/ });
    fireEvent.click(screen.getByText("Load settings"));
    expect(await screen.findByLabelText("ComfyUI memory policy")).toHaveValue(
      "auto"
    );
    fireEvent.change(screen.getByLabelText("Text encoder device"), {
      target: { value: "cpu" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Save load settings" }));
    await waitFor(() =>
      expect(fixture.settings.models.text?.encoderDevice).toBe("cpu")
    );
  });
});
