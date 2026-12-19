import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { Input } from "@components/Input";
import { Text } from "@components/Text";
import { buildMcpServerUrl } from "@domains/mcp/utils/buildMcpServerUrl";
import { useCopyToClipboard } from "@hooks/useCopyToClipboard";
import { useTranslation } from "react-i18next";

import { API_URL } from "@/lib/backend-api-client";

export function McpConnectServerUrlSection() {
  const { t } = useTranslation();
  const { copyToClipboard, message: copyFeedbackMessage } =
    useCopyToClipboard();
  const mcpServerUrl = buildMcpServerUrl(API_URL);

  return (
    <div className="flex flex-col gap-2">
      <Text variant="sm" weight="medium" color="glyph-primary">
        {t("mcp_connect.server_url.label")}
      </Text>
      <Input
        readOnly
        value={mcpServerUrl}
        aria-label={t("mcp_connect.server_url.label")}
        selectAllTextOnFocus
        endButton={
          <IconActionButton
            size="xs"
            variant="transparent"
            aria-label={t("mcp_connect.copy_server_url.label")}
            icon={<Icon iconSet="16" iconName="copy" />}
            onPress={() => void copyToClipboard(mcpServerUrl)}
          />
        }
      />
      {copyFeedbackMessage && (
        <Text
          variant="xs"
          color={
            copyFeedbackMessage.variant === "error"
              ? "glyph-error"
              : "glyph-secondary"
          }
        >
          {copyFeedbackMessage.text}
        </Text>
      )}
    </div>
  );
}
