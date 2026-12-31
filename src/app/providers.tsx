"use client";

import { BrowserSignInDialogHost } from "@app/components/BrowserSignInDialog/BrowserSignInDialogHost";
import { CloudReadyBoundary } from "@app/components/CloudReady/CloudReadyBoundary";
import { ComfyLaunchDialogHost } from "@app/components/ComfyLaunchDialog/ComfyLaunchDialogHost";
import { DocumentLanguageSync } from "@app/components/DocumentLanguageSync";
import { LibraryHealth } from "@app/components/LibraryHealth";
import { LocalSetupInProgressDialog } from "@app/components/LocalSetupWizard/LocalSetupInProgressDialog";
import { LocalSetupWizardHost } from "@app/components/LocalSetupWizard/LocalSetupWizardHost";
import { SignInGateBoundary } from "@app/components/SignInGate/SignInGate";
import { ClerkProvider } from "@clerk/react";
import { ui } from "@clerk/ui";
import { dark } from "@clerk/ui/themes";
import { MaintenanceGuard } from "@components/MaintenanceGuard";
import { ToastPile } from "@components/Toast/ToastPile";
import { i18n } from "@config/i18n";
import { getQueryClient } from "@config/queryClient";
import { isOPFSSupported } from "@domains/asset/utils/opfs/featureDetection";
import { CreateProjectDestinationDialogHost } from "@home/components/dashboard/CreateProjectDestinationDialog/CreateProjectDestinationDialogHost";
import { identityMode } from "@platform/identity";
import { QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { I18nextProvider } from "react-i18next";
import { useIsClient } from "usehooks-ts";

import { TextModelWorker } from "@/domains/prompt/TextModelWorker";
import { openExternalUrl } from "@/platform/cloudAccount";
import { createNativeClerkRequestHooks } from "@/platform/nativeClerkRequestHooks";
import { SessionFocusTouch } from "@/platform/SessionFocusTouch";
import {
  createSystemBrowserOAuthTransport,
  SIGN_IN_CANCELLED_CODE,
  SIGN_IN_REPLACED_CODE,
  SIGN_IN_TIMED_OUT_CODE
} from "@/platform/systemBrowserOAuthTransport";

const CLERK_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_PUBLISHABLE_KEY || "";

const desktopAccount =
  typeof window === "undefined" ? undefined : window.mago?.account;
const usesNativeClerkClient =
  identityMode === "cloud" && desktopAccount !== undefined;
const systemBrowserOAuthTransport = usesNativeClerkClient
  ? createSystemBrowserOAuthTransport({
      onDeepLink: desktopAccount.onDeepLink,
      openInSystemBrowser: openExternalUrl
    })
  : undefined;

if (usesNativeClerkClient) {
  Object.assign(window, createNativeClerkRequestHooks(desktopAccount));
}

if (typeof window !== "undefined") {
  void isOPFSSupported();
}

export default function Providers({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const queryClient = getQueryClient();

  const isClient = useIsClient();
  if (!isClient) {
    return null;
  }

  const content = (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <DocumentLanguageSync />
        <LibraryHealth>
          <SignInGateBoundary>
            <MaintenanceGuard>{children}</MaintenanceGuard>
          </SignInGateBoundary>
          <TextModelWorker />
          <ToastPile />
          <LocalSetupWizardHost />
          <ComfyLaunchDialogHost />
          <CreateProjectDestinationDialogHost />
          <LocalSetupInProgressDialog />
          {systemBrowserOAuthTransport && (
            <BrowserSignInDialogHost transport={systemBrowserOAuthTransport} />
          )}
        </LibraryHealth>
      </I18nextProvider>
    </QueryClientProvider>
  );

  // Offline mode never mounts ClerkProvider, so clerk-js is never fetched and
  // the app makes no network request at all. Identity comes from the local
  // stand-in instead; see src/platform/identity.tsx. First launch is not
  // offline: the gate shows Clerk's own sign-in form, so clerk-js does load
  // before the user has chosen.
  if (identityMode !== "cloud") return content;

  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      afterSignOutUrl="/"
      signInFallbackRedirectUrl="/"
      standardBrowser={!usesNativeClerkClient}
      __internal_oauthTransport={systemBrowserOAuthTransport}
      localization={{
        unstable__errors: {
          // @ts-expect-error -- Clerk looks messages up by any error code, but types only its own
          [SIGN_IN_TIMED_OUT_CODE]: i18n.t("signInGate.browserSignInTimedOut"),
          [SIGN_IN_CANCELLED_CODE]: i18n.t("signInGate.browserSignInCancelled"),
          [SIGN_IN_REPLACED_CODE]: i18n.t("signInGate.browserSignInReplaced")
        }
      }}
      // Both carried over from the cloud web app's providers.tsx, and both were
      // lost in the strip-down. `theme: dark` is what makes Clerk render dark
      // natively -- every step of every flow, not just the two start steps the
      // `.cl-*` rules in globals.css happen to cover -- and `ui` is the
      // component set those rules are written against.
      ui={ui}
      appearance={{ theme: dark }}
    >
      {usesNativeClerkClient && <SessionFocusTouch />}
      <CloudReadyBoundary>{content}</CloudReadyBoundary>
    </ClerkProvider>
  );
}
