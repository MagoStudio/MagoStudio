import { GhostButton } from "@components/GhostButton";
import { MainButton } from "@components/MainButton";
import { OverlayDialog } from "@components/OverlayDialog";
import { Text } from "@components/Text";
import { Textarea } from "@components/Textarea";
import { listMissingPromptPlaceholders } from "@domains/shorts/utils/listMissingPromptPlaceholders";
import { useToast } from "@store/useToast";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export type RequiredPromptPlaceholder = {
  placeholder: string;
  meaning: string;
};

type Props = {
  promptLabel: string;
  savedPromptText: string;
  defaultPromptText: string;
  requiredPlaceholders: RequiredPromptPlaceholder[];
  promptNote: string | undefined;
  onSave: (nextPromptText: string) => void;
  onClose: () => void;
  testId: string;
};

export const ShortPromptEditorDialog: React.FC<Props> = ({
  promptLabel,
  savedPromptText,
  defaultPromptText,
  requiredPlaceholders,
  promptNote,
  onSave,
  onClose,
  testId
}) => {
  const { t, i18n } = useTranslation();
  const { showToast, hideToast } = useToast();
  const [discardWarningToastId, setDiscardWarningToastId] = useState<
    string | null
  >(null);
  const [promptDraft, setPromptDraft] = useState(savedPromptText);
  const missingPlaceholders = listMissingPromptPlaceholders({
    promptText: promptDraft,
    requiredPlaceholders: requiredPlaceholders.map(
      (requiredPlaceholder) => requiredPlaceholder.placeholder
    )
  });
  const isPromptDraftEmpty = promptDraft.trim().length === 0;
  const isPromptDraftSavable =
    !isPromptDraftEmpty && missingPlaceholders.length === 0;
  const isPromptDraftChanged = promptDraft !== savedPromptText;
  const closeAfterConfirmingDiscardOfChangedDraft = () => {
    if (!isPromptDraftChanged) {
      onClose();
      return;
    }
    setDiscardWarningToastId(
      showToast({
        message: t("social_media_creator.promptOverrides.discardWarning"),
        showTimer: false,
        autoDismiss: false,
        onCancel: onClose,
        onCancelText: t("social_media_creator.promptOverrides.discard"),
        onSubmitText: t("social_media_creator.promptOverrides.keepEditing"),
        cancelActionAppearance: "danger",
        submitActionAppearance: "neutral"
      })
    );
  };
  const hideDiscardWarning = () => {
    if (discardWarningToastId !== null) hideToast(discardWarningToastId);
  };

  return (
    <OverlayDialog
      isOpen
      isDismissableByOutsideClick={false}
      onOpenChange={(isOpen) => {
        if (!isOpen) closeAfterConfirmingDiscardOfChangedDraft();
      }}
      size={{ mode: "inset", insetXPx: 32, insetYPx: 56 }}
    >
      <div
        className="flex h-full flex-col gap-3 p-4"
        data-testid={`${testId}-dialog`}
      >
        <Text variant="md" weight="medium" color="glyph-primary">
          {t("social_media_creator.promptOverrides.editorTitle", {
            prompt: promptLabel
          })}
        </Text>
        {promptNote !== undefined && (
          <Text
            variant="sm"
            color="glyph-secondary"
            data-testid={`${testId}-note`}
          >
            {promptNote}
          </Text>
        )}
        {requiredPlaceholders.length > 0 && (
          <div className="flex flex-col gap-1">
            <Text variant="sm" color="glyph-secondary">
              {t("social_media_creator.promptOverrides.placeholdersHeading")}
            </Text>
            {requiredPlaceholders.map((requiredPlaceholder) => (
              <Text
                key={requiredPlaceholder.placeholder}
                variant="sm"
                color="glyph-secondary"
              >
                <Text component="span" variant="sm" color="glyph-primary">
                  {requiredPlaceholder.placeholder}
                </Text>{" "}
                {t("social_media_creator.promptOverrides.placeholderMeaning", {
                  meaning: requiredPlaceholder.meaning
                })}
              </Text>
            ))}
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col *:min-h-0 *:flex-1">
          <Textarea
            aria-label={promptLabel}
            data-testid={`${testId}-textarea`}
            className="min-h-0 flex-1 font-mono"
            resize="none"
            severity={isPromptDraftSavable ? undefined : "error"}
            value={promptDraft}
            onChange={(event) => setPromptDraft(event.target.value)}
          />
        </div>
        {isPromptDraftEmpty && (
          <Text
            variant="sm"
            color="glyph-error"
            data-testid={`${testId}-empty`}
          >
            {t("social_media_creator.promptOverrides.emptyPrompt")}
          </Text>
        )}
        {!isPromptDraftEmpty && missingPlaceholders.length > 0 && (
          <Text
            variant="sm"
            color="glyph-error"
            data-testid={`${testId}-missing-placeholders`}
          >
            {t("social_media_creator.promptOverrides.missingPlaceholders", {
              placeholders: new Intl.ListFormat(i18n.language, {
                type: "conjunction"
              }).format(missingPlaceholders)
            })}
          </Text>
        )}
        <div className="flex items-center justify-between gap-2">
          <GhostButton
            colorScheme="stroke"
            onPress={() => setPromptDraft(defaultPromptText)}
            data-testid={`${testId}-restore-default`}
          >
            {t("social_media_creator.promptOverrides.restoreDefault")}
          </GhostButton>
          <div className="flex items-center gap-2">
            <GhostButton
              colorScheme="stroke"
              onPress={() => {
                hideDiscardWarning();
                onClose();
              }}
              data-testid={`${testId}-cancel`}
            >
              {t("social_media_creator.promptOverrides.cancel")}
            </GhostButton>
            <MainButton
              colorScheme="secondary"
              isDisabled={!isPromptDraftSavable}
              onPress={() => {
                hideDiscardWarning();
                onSave(promptDraft);
              }}
              data-testid={`${testId}-save`}
            >
              {t("social_media_creator.promptOverrides.save")}
            </MainButton>
          </div>
        </div>
      </div>
    </OverlayDialog>
  );
};
