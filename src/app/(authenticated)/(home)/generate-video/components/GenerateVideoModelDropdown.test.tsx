import { RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE } from "@domains/scriptProject/constants";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { GenerateVideoModelDropdown } from "./GenerateVideoModelDropdown";

describe("GenerateVideoModelDropdown", () => {
  it("shows Model inside the button, then the models as one flat list", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <GenerateVideoModelDropdown
        model={RUNMUX_SEEDANCE_2_5_FLASH_SHOT_RENDER_ENGINE}
        onModelChange={vi.fn()}
      />
    );

    const modelDropdownButton = screen.getByRole("button", { name: /Model/ });
    expect(modelDropdownButton).toHaveTextContent("Model");
    expect(modelDropdownButton).toHaveTextContent("Seedance 2.5 Flash");

    await user.click(modelDropdownButton);

    expect(
      (await screen.findAllByRole("option")).map((option) => option.textContent)
    ).toEqual([
      "Seedance 2.5 Flash",
      "Seedance 2.5",
      "MiniMax H3 Max",
      "HappyWan",
      "Seedance 2.5 Flash · First/Last frame",
      "Seedance 2.5 · First/Last frame"
    ]);
  });
});
