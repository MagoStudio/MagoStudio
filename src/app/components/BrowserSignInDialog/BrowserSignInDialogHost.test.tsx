import { i18n } from "@config/i18n";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { expect, it } from "vitest";

import {
  createSystemBrowserOAuthTransport,
  SIGN_IN_CANCELLED_CODE
} from "@/platform/systemBrowserOAuthTransport";

import { BrowserSignInDialogHost } from "./BrowserSignInDialogHost";

it("shows while the browser sign-in is pending and cancels it", async () => {
  const transport = createSystemBrowserOAuthTransport({
    onDeepLink: () => () => undefined,
    openInSystemBrowser: () => undefined
  });
  render(
    <I18nextProvider i18n={i18n}>
      <BrowserSignInDialogHost transport={transport} />
    </I18nextProvider>
  );
  expect(screen.queryByRole("dialog")).toBeNull();

  let rejection: Promise<void> | undefined;
  act(() => {
    transport.getRedirectUrl();
    rejection = expect(
      transport.open(new URL("https://accounts.google.com/"))
    ).rejects.toMatchObject({ code: SIGN_IN_CANCELLED_CODE });
  });
  await userEvent.click(await screen.findByRole("button", { name: "Cancel" }));

  await rejection;
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
