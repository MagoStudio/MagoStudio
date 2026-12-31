import { useSyncExternalStore } from "react";

import type { SystemBrowserOAuthTransport } from "@/platform/systemBrowserOAuthTransport";

import { BrowserSignInDialog } from "./BrowserSignInDialog";

export const BrowserSignInDialogHost = ({
  transport
}: {
  transport: Pick<
    SystemBrowserOAuthTransport,
    "cancel" | "isWaitingForBrowser" | "subscribe"
  >;
}) => {
  const isWaitingForBrowser = useSyncExternalStore(
    transport.subscribe,
    transport.isWaitingForBrowser
  );
  if (!isWaitingForBrowser) return null;
  return <BrowserSignInDialog onCancel={transport.cancel} />;
};
