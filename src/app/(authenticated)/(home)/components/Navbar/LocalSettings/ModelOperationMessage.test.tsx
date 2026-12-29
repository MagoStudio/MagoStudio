import { i18n } from "@config/i18n";
import { render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { ModelOperationMessage } from "./ModelOperationMessage";

afterEach(async () => {
  await i18n.changeLanguage("en");
});

it.each(["en", "sv"])(
  "translates compatibility and load results in %s",
  async (locale) => {
    await i18n.changeLanguage(locale);
    const { rerender } = render(
      <ModelOperationMessage message="TEXT_MODEL_COMPATIBLE" />
    );
    expect(
      screen.getByText(i18n.t("modelSettings.probe.textModelCompatible"))
    ).toBeInTheDocument();
    rerender(<ModelOperationMessage message="TEXT_MODEL_SHAPE_MISMATCH" />);
    expect(
      screen.getByText(i18n.t("modelSettings.probe.textModelShapeMismatch"))
    ).toBeInTheDocument();
    rerender(<ModelOperationMessage message="GGUF_LOAD_PASSED" />);
    expect(
      screen.getByText(i18n.t("modelSettings.probe.ggufLoadPassed"))
    ).toBeInTheDocument();
    rerender(<ModelOperationMessage message="Python error" />);
    expect(screen.getByText("Python error")).toBeInTheDocument();
  }
);
