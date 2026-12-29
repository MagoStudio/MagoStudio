import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

const subscribeToNetwork = (onNetworkChange: () => void) =>
  onlineManager.subscribe(onNetworkChange);
const readIsNetworkOnline = () => onlineManager.isOnline();
const readIsNetworkOnlineOnServer = () => true;

export const useIsNetworkOnline = (): boolean =>
  useSyncExternalStore(
    subscribeToNetwork,
    readIsNetworkOnline,
    readIsNetworkOnlineOnServer
  );
