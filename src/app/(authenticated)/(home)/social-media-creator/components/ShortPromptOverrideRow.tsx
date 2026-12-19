import { GhostButton } from "@components/GhostButton";
import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

type Props = {
  promptLabel: string;
  isPromptEdited: boolean;
  isEditDisabled: boolean;
  onEditPress: () => void;
  testId: string;
};

export const ShortPromptOverrideRow: React.FC<Props> = ({
  promptLabel,
  isPromptEdited,
  isEditDisabled,
  onEditPress,
  testId
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex w-56 items-center gap-2" data-testid={testId}>
      <Text variant="sm" color="glyph-primary" className="flex-1">
        {promptLabel}
      </Text>
      <Text
        variant="xs"
        color={isPromptEdited ? "glyph-primary" : "glyph-tertiary"}
        data-testid={`${testId}-status`}
      >
        {isPromptEdited
          ? t("social_media_creator.promptOverrides.isEdited")
          : t("social_media_creator.promptOverrides.isDefault")}
      </Text>
      <GhostButton
        size="sm"
        colorScheme="stroke"
        isDisabled={isEditDisabled}
        onPress={onEditPress}
        data-testid={`${testId}-edit`}
      >
        {t("social_media_creator.promptOverrides.edit")}
      </GhostButton>
    </div>
  );
};
