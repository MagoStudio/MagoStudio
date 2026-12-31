import { ClerkRuntimeError } from "@clerk/react/errors";

import type { MagoDesktopApi } from "../../desktop/shared/contracts";

const REDIRECT_URL = "mago://auth/";
const REDIRECT_ACTION = "auth";
const ATTEMPT_PARAMETER = "mago_sign_in_attempt";
const CALLBACK_TIMEOUT_MS = 600_000;

export const SIGN_IN_TIMED_OUT_CODE = "mago_browser_sign_in_timed_out";
export const SIGN_IN_CANCELLED_CODE = "mago_browser_sign_in_cancelled";
export const SIGN_IN_REPLACED_CODE = "mago_browser_sign_in_replaced";

interface PendingSignIn {
  attemptId: string;
  resolve: (result: { callbackUrl: string }) => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
}

const buildRedirectUrl = (params: Record<string, string>): string => {
  const redirectUrl = new URL(REDIRECT_URL);
  for (const [name, value] of Object.entries(params)) {
    redirectUrl.searchParams.set(name, value);
  }
  return redirectUrl.href;
};

export const createSystemBrowserOAuthTransport = (options: {
  onDeepLink: MagoDesktopApi["account"]["onDeepLink"];
  openInSystemBrowser: (url: string) => void;
}) => {
  let latestAttemptId = "";
  let pendingSignIn: PendingSignIn | null = null;

  const listeners = new Set<() => void>();

  const setPendingSignIn = (next: PendingSignIn | null) => {
    pendingSignIn = next;
    listeners.forEach((listener) => listener());
  };

  const takePendingSignIn = (): PendingSignIn | null => {
    const taken = pendingSignIn;
    if (!taken) return null;
    clearTimeout(taken.timeout);
    setPendingSignIn(null);
    return taken;
  };

  options.onDeepLink(({ action, params }) => {
    if (action !== REDIRECT_ACTION || !pendingSignIn) return;
    const linkBelongsToPendingSignIn =
      params[ATTEMPT_PARAMETER] === pendingSignIn.attemptId;
    if (!linkBelongsToPendingSignIn) return;
    takePendingSignIn()?.resolve({ callbackUrl: buildRedirectUrl(params) });
  });

  return {
    getRedirectUrl: (): string => {
      latestAttemptId = crypto.randomUUID();
      return buildRedirectUrl({ [ATTEMPT_PARAMETER]: latestAttemptId });
    },
    open: (url: URL): Promise<{ callbackUrl: string }> => {
      takePendingSignIn()?.reject(
        new ClerkRuntimeError("Sign-in was replaced by a newer attempt.", {
          code: SIGN_IN_REPLACED_CODE
        })
      );
      return new Promise((resolve, reject) => {
        setPendingSignIn({
          attemptId: latestAttemptId,
          resolve,
          reject,
          timeout: setTimeout(() => {
            takePendingSignIn()?.reject(
              new ClerkRuntimeError("Sign-in in the browser timed out.", {
                code: SIGN_IN_TIMED_OUT_CODE
              })
            );
          }, CALLBACK_TIMEOUT_MS)
        });
        options.openInSystemBrowser(url.href);
      });
    },
    cancel: (): void => {
      takePendingSignIn()?.reject(
        new ClerkRuntimeError("Sign-in in the browser was cancelled.", {
          code: SIGN_IN_CANCELLED_CODE
        })
      );
    },
    isWaitingForBrowser: (): boolean => pendingSignIn !== null,
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
};

export type SystemBrowserOAuthTransport = ReturnType<
  typeof createSystemBrowserOAuthTransport
>;
