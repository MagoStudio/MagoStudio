import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { Popover } from "@components/Popover";
import { Text } from "@components/Text";
import {
  CHAT_PROMPT_PLACEHOLDERS,
  ChatPromptPlaceholder,
  SHORT_CROP_ASPECT_OPTIONS,
  SHORT_FINAL_RESOLUTION_OPTIONS,
  SHORT_RENDER_ASPECT_OPTIONS,
  SHORT_RENDER_RESOLUTION_OPTIONS
} from "@domains/shorts/constants";
import { listChangedShortPrompts } from "@domains/shorts/utils/listChangedShortPrompts";
import {
  SHORT_PROMPT_KEYS,
  ShortPromptDefaults,
  ShortPromptKey,
  ShortPromptOverrides,
  ShortRenderSettings
} from "@schemas/short";
import { useState } from "react";
import { DialogTrigger } from "react-aria-components/Dialog";
import { useTranslation } from "react-i18next";

import { chatInputIconClassName } from "./chatInputIconClassName";
import {
  RequiredPromptPlaceholder,
  ShortPromptEditorDialog
} from "./ShortPromptEditorDialog";
import { ShortPromptOverrideRow } from "./ShortPromptOverrideRow";
import { ShortRenderSettingDropdown } from "./ShortRenderSettingDropdown";

type Props = {
  isSettingsPanelOpen: boolean;
  setIsSettingsPanelOpen: (open: boolean) => void;
  chosenShortRenderSettings: ShortRenderSettings;
  onChange: (nextShortRenderSettings: ShortRenderSettings) => void;
  shortPromptDefaults: ShortPromptDefaults | undefined;
  haveShortPromptDefaultsFailedToLoad: boolean;
  editedShortPrompts: ShortPromptOverrides;
  onEditedShortPromptsChange: (
    nextEditedShortPrompts: ShortPromptOverrides
  ) => void;
};

export const ShortRenderSettingsPopover: React.FC<Props> = ({
  isSettingsPanelOpen,
  setIsSettingsPanelOpen,
  chosenShortRenderSettings,
  onChange,
  shortPromptDefaults,
  haveShortPromptDefaultsFailedToLoad,
  editedShortPrompts,
  onEditedShortPromptsChange
}) => {
  const { t } = useTranslation();
  const renderSettingsLabel = t(
    "social_media_creator.renderSettings.ariaLabel"
  );
  const [promptKeyBeingEdited, setPromptKeyBeingEdited] =
    useState<ShortPromptKey | null>(null);
  const closePromptEditorAndReturnToSettingsPanel = () => {
    setPromptKeyBeingEdited(null);
    setIsSettingsPanelOpen(true);
  };
  const promptLabels: Record<ShortPromptKey, string> = {
    chat: t("social_media_creator.promptOverrides.prompts.chat"),
    story: t("social_media_creator.promptOverrides.prompts.story"),
    casting: t("social_media_creator.promptOverrides.prompts.casting")
  };
  const chatPromptPlaceholderMeanings: Record<ChatPromptPlaceholder, string> = {
    "{story_rules}": t(
      "social_media_creator.promptOverrides.placeholders.storyRules"
    ),
    "{state}": t("social_media_creator.promptOverrides.placeholders.state")
  };
  const requiredPlaceholdersByPromptKey: Record<
    ShortPromptKey,
    RequiredPromptPlaceholder[]
  > = {
    chat: CHAT_PROMPT_PLACEHOLDERS.map((placeholder) => ({
      placeholder,
      meaning: chatPromptPlaceholderMeanings[placeholder]
    })),
    story: [],
    casting: []
  };
  const promptNotesByPromptKey: Record<ShortPromptKey, string | undefined> = {
    chat: undefined,
    story: t("social_media_creator.promptOverrides.storyPromptNote"),
    casting: undefined
  };
  const changedShortPrompts = shortPromptDefaults
    ? listChangedShortPrompts({ editedShortPrompts, shortPromptDefaults })
    : {};
  const isPromptEdited = (promptKey: ShortPromptKey) =>
    changedShortPrompts[promptKey] !== undefined;

  return (
    <>
      <DialogTrigger
        isOpen={isSettingsPanelOpen}
        onOpenChange={setIsSettingsPanelOpen}
      >
        <IconActionButton
          aria-label={renderSettingsLabel}
          icon={
            <Icon iconSet="24" iconName="render-settings" className="size-4" />
          }
          className={chatInputIconClassName}
          data-testid="short-render-settings"
        />
        <Popover
          placement="bottom"
          isNonModal={false}
          variant="neutral"
          aria-label={renderSettingsLabel}
        >
          <div
            className="flex flex-col items-start gap-3"
            data-testid="short-render-settings-panel"
          >
            <ShortRenderSettingDropdown
              label={t("social_media_creator.renderSettings.renderAspect")}
              options={SHORT_RENDER_ASPECT_OPTIONS}
              value={chosenShortRenderSettings.render_aspect}
              onChange={(renderAspect) =>
                onChange({
                  ...chosenShortRenderSettings,
                  render_aspect: renderAspect
                })
              }
              testId="short-render-settings-render-aspect"
            />
            <ShortRenderSettingDropdown
              label={t("social_media_creator.renderSettings.renderResolution")}
              options={SHORT_RENDER_RESOLUTION_OPTIONS}
              value={chosenShortRenderSettings.render_resolution}
              onChange={(renderResolution) =>
                onChange({
                  ...chosenShortRenderSettings,
                  render_resolution: renderResolution
                })
              }
              testId="short-render-settings-render-resolution"
            />
            <ShortRenderSettingDropdown
              label={t("social_media_creator.renderSettings.crop")}
              options={SHORT_CROP_ASPECT_OPTIONS}
              value={chosenShortRenderSettings.crop_aspect}
              labelForNoValue={t("social_media_creator.renderSettings.noCrop")}
              onChange={(cropAspect) =>
                onChange({
                  ...chosenShortRenderSettings,
                  crop_aspect: cropAspect
                })
              }
              testId="short-render-settings-crop"
            />
            <ShortRenderSettingDropdown
              label={t("social_media_creator.renderSettings.finalResolution")}
              options={SHORT_FINAL_RESOLUTION_OPTIONS}
              value={chosenShortRenderSettings.final_resolution}
              labelForNoValue={t(
                "social_media_creator.renderSettings.noUpscale"
              )}
              onChange={(finalResolution) =>
                onChange({
                  ...chosenShortRenderSettings,
                  final_resolution: finalResolution
                })
              }
              testId="short-render-settings-final-resolution"
            />
            <Text variant="sm" weight="medium" color="glyph-secondary">
              {t("social_media_creator.promptOverrides.heading")}
            </Text>
            {haveShortPromptDefaultsFailedToLoad && (
              <Text
                variant="xs"
                color="glyph-error"
                className="w-56"
                data-testid="short-prompt-overrides-load-failed"
              >
                {t("social_media_creator.promptOverrides.loadFailed")}
              </Text>
            )}
            {SHORT_PROMPT_KEYS.map((promptKey) => (
              <ShortPromptOverrideRow
                key={promptKey}
                promptLabel={promptLabels[promptKey]}
                isPromptEdited={isPromptEdited(promptKey)}
                isEditDisabled={shortPromptDefaults === undefined}
                onEditPress={() => {
                  setIsSettingsPanelOpen(false);
                  setPromptKeyBeingEdited(promptKey);
                }}
                testId={`short-prompt-override-${promptKey}`}
              />
            ))}
          </div>
        </Popover>
      </DialogTrigger>
      {promptKeyBeingEdited !== null && shortPromptDefaults !== undefined && (
        <ShortPromptEditorDialog
          promptLabel={promptLabels[promptKeyBeingEdited]}
          savedPromptText={
            editedShortPrompts[promptKeyBeingEdited] ??
            shortPromptDefaults[promptKeyBeingEdited]
          }
          defaultPromptText={shortPromptDefaults[promptKeyBeingEdited]}
          requiredPlaceholders={
            requiredPlaceholdersByPromptKey[promptKeyBeingEdited]
          }
          promptNote={promptNotesByPromptKey[promptKeyBeingEdited]}
          onSave={(nextPromptText) => {
            onEditedShortPromptsChange({
              ...editedShortPrompts,
              [promptKeyBeingEdited]: nextPromptText
            });
            closePromptEditorAndReturnToSettingsPanel();
          }}
          onClose={closePromptEditorAndReturnToSettingsPanel}
          testId={`short-prompt-editor-${promptKeyBeingEdited}`}
        />
      )}
    </>
  );
};
