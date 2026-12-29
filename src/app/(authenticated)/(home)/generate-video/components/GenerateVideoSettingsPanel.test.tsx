import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import {
  GENERATE_VIDEO_FORM_DEFAULT_VALUES,
  GenerateVideoFormValues
} from "../utils/generateVideoFormSchema";

import { GenerateVideoSettingsPanel } from "./GenerateVideoSettingsPanel";

const { selectedModel } = vi.hoisted(() => ({
  selectedModel: { value: "minimax_h3_local" }
}));

vi.mock("../hooks/useGenerateVideoFormValues", () => ({
  useGenerateVideoFormValues: () => ({
    generateVideoFormValues: {
      ...GENERATE_VIDEO_FORM_DEFAULT_VALUES,
      model: selectedModel.value as GenerateVideoFormValues["model"]
    },
    canCreateDraft: false,
    defaultPrompt: "",
    updateGenerateVideoFormValues: vi.fn()
  })
}));

it.each([
  { model: "minimax_h3_local", isSafetyShown: false },
  { model: "runmux_seedance_2_5_flash", isSafetyShown: true }
])(
  "shows Safety for $model: $isSafetyShown",
  async ({ model, isSafetyShown }) => {
    selectedModel.value = model;
    renderWithProviders(<GenerateVideoSettingsPanel />, {
      withAppProviders: true
    });

    expect(await screen.findByText("Resolution")).toBeInTheDocument();
    expect(screen.queryAllByText("Safety").length > 0).toBe(isSafetyShown);
  }
);
