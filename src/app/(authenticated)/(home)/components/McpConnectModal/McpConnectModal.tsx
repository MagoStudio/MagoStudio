import { Modal } from "@components/Modal";
import { Text } from "@components/Text";
import { useMcpConnectModal } from "@hooks/useMcpConnectModal";
import { useTranslation } from "react-i18next";

import { McpConnectServerUrlSection } from "./McpConnectServerUrlSection";
import { McpConnectStarterPromptSection } from "./McpConnectStarterPromptSection";

const CONNECT_STEP_KEYS = [
  "mcp_connect.steps.open_connectors.label",
  "mcp_connect.steps.paste_url.label",
  "mcp_connect.steps.sign_in.label"
] as const;

export function McpConnectModal() {
  const { t } = useTranslation();
  const { isMcpConnectModalOpen, close } = useMcpConnectModal();

  if (!isMcpConnectModalOpen) return null;

  return (
    <Modal
      open={isMcpConnectModalOpen}
      onClose={close}
      title={t("mcp_connect.title.label")}
      width="sm"
    >
      <div className="flex flex-col gap-5 overflow-y-auto max-h-[60vh] pr-3 scrollbar-custom">
        <Text variant="sm" color="glyph-secondary">
          {t("mcp_connect.intro.label")}
        </Text>
        <McpConnectServerUrlSection />
        <div className="flex flex-col gap-2">
          <Text variant="sm" weight="medium" color="glyph-primary">
            {t("mcp_connect.steps_title.label")}
          </Text>
          <ol className="flex flex-col gap-1 list-decimal pl-5 text-glyph-secondary">
            {CONNECT_STEP_KEYS.map((stepKey) => (
              <li key={stepKey}>
                <Text component="span" variant="sm" color="glyph-secondary">
                  {t(stepKey)}
                </Text>
              </li>
            ))}
          </ol>
          <Text variant="xs" color="glyph-tertiary">
            {t("mcp_connect.account_note.label")}
          </Text>
        </div>
        <McpConnectStarterPromptSection />
      </div>
    </Modal>
  );
}
