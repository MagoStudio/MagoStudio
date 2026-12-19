import { mcpConnectModalOpenAtom } from "@store/atoms";
import { useAtom } from "jotai";

export const useMcpConnectModal = () => {
  const [isMcpConnectModalOpen, setIsMcpConnectModalOpen] = useAtom(
    mcpConnectModalOpenAtom
  );

  const open = () => setIsMcpConnectModalOpen(true);
  const close = () => setIsMcpConnectModalOpen(false);

  return { isMcpConnectModalOpen, open, close };
};
