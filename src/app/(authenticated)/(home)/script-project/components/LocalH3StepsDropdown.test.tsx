import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";

import { LocalH3StepsDropdown } from "./LocalH3StepsDropdown";

const openDropdown = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(
    within(screen.getByTestId("script-project-local-h3-steps")).getByRole(
      "button"
    )
  );

describe("LocalH3StepsDropdown", () => {
  test("marks every step LoRA that is not installed", async () => {
    const user = userEvent.setup();
    render(
      <LocalH3StepsDropdown
        steps="pika_flex_8_step"
        isDisabled={false}
        isStepLoraInstalled={(steps) => steps === "pika_flex_8_step"}
        onChange={vi.fn()}
      />
    );

    await openDropdown(user);

    expect(screen.getAllByRole("option")).toHaveLength(5);
    expect(
      screen.getByRole("option", { name: /minimax_turbo_4_step/ })
    ).toBeVisible();
    expect(
      screen.getByRole("option", { name: /pdd_acc_8_step/ })
    ).toBeVisible();
    expect(
      within(
        screen.getByRole("option", {
          name: /h3_speedups.pika_flex_2_step/
        })
      ).getByText("script_project.local_h3_steps_not_installed.label")
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("option", {
          name: /h3_speedups.pika_flex_4_step/
        })
      ).getByText("script_project.local_h3_steps_not_installed.label")
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("option", {
          name: /h3_speedups.pika_flex_8_step/
        })
      ).queryByText("script_project.local_h3_steps_not_installed.label")
    ).not.toBeInTheDocument();
  });

  test("still lets the user pick a step LoRA that is not installed", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <LocalH3StepsDropdown
        steps="pika_flex_8_step"
        isDisabled={false}
        isStepLoraInstalled={(steps) => steps === "pika_flex_8_step"}
        onChange={onChange}
      />
    );

    await openDropdown(user);
    await user.click(
      screen.getByRole("option", {
        name: /h3_speedups.pika_flex_4_step/
      })
    );

    expect(onChange).toHaveBeenCalledWith("pika_flex_4_step");
  });
});
