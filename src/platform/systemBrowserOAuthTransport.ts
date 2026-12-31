import type { MagoDesktopApi } from "../../desktop/shared/contracts";

const REDIRECT_URL = "mago://auth/";
const REDIRECT_ACTION = "auth";
const ATTEMPT_PARAMETER = "mago_sign_in_attempt";
const CALLBACK_TIMEOUT_MS = 180_000;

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

  const takePendingSignIn = (): PendingSignIn | null => {
    const taken = pendingSignIn;
    pendingSignIn = null;
    if (taken) clearTimeout(taken.timeout);
    return taken;
  };

  options.onDeepLink(({ action, params }) => {
    if (action !== REDIRECT_ACTION || !pendingSignIn) return;
    const returnedAttemptId = params[ATTEMPT_PARAMETER];
    const linkBelongsToAnotherAttempt =
      returnedAttemptId !== undefined &&
      returnedAttemptId !== pendingSignIn.attemptId;
    if (linkBelongsToAnotherAttempt) return;
    takePendingSignIn()?.resolve({ callbackUrl: buildRedirectUrl(params) });
  });

  return {
    getRedirectUrl: (): string => {
      latestAttemptId = crypto.randomUUID();
      return buildRedirectUrl({ [ATTEMPT_PARAMETER]: latestAttemptId });
    },
    open: (url: URL): Promise<{ callbackUrl: string }> => {
      takePendingSignIn()?.reject(
        new Error("Sign-in was replaced by a newer attempt.")
      );
      return new Promise((resolve, reject) => {
        pendingSignIn = {
          attemptId: latestAttemptId,
          resolve,
          reject,
          timeout: setTimeout(() => {
            takePendingSignIn()?.reject(
              new Error("Sign-in in the browser timed out.")
            );
          }, CALLBACK_TIMEOUT_MS)
        };
        options.openInSystemBrowser(url.href);
      });
    }
  };
};
