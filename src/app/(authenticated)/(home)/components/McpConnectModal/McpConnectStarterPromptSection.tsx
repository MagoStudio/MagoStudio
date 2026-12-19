import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { Text } from "@components/Text";
import { useCopyToClipboard } from "@hooks/useCopyToClipboard";
import { useTranslation } from "react-i18next";

export function McpConnectStarterPromptSection() {
  const { t } = useTranslation();
  const { copyToClipboard, message: copyFeedbackMessage } =
    useCopyToClipboard();
  const starterPrompt = t("mcp_connect.starter_prompt.label");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Text variant="sm" weight="medium" color="glyph-primary">
          {t("mcp_connect.prompt_title.label")}
        </Text>
        <IconActionButton
          size="xs"
          variant="transparent"
          aria-label={t("mcp_connect.copy_prompt.label")}
          icon={<Icon iconSet="16" iconName="copy" />}
          onPress={() => void copyToClipboard(starterPrompt)}
        />
      </div>
      <Text variant="xs" color="glyph-secondary">
        {t("mcp_connect.prompt_hint.label")}
      </Text>
      <div className="rounded-lg border border-glyph-stroke p-3 max-h-56 overflow-y-auto scrollbar-custom">
        <Text
          variant="sm"
          color="glyph-secondary"
          whiteSpace="pre-wrap"
          data-testid="mcp-connect-starter-prompt"
        >
          {starterPrompt}
        </Text>
      </div>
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
