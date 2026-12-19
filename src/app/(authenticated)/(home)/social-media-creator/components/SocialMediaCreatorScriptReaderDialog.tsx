import { GhostButton } from "@components/GhostButton";
import { Icon } from "@components/Icon";
import { OverlayDialog } from "@components/OverlayDialog";
import { Switch } from "@components/Switch";
import { Switcher } from "@components/Switcher";
import { Text } from "@components/Text";
import { parseShortScript } from "@domains/socialMediaCreator/utils/parseShortScript";
import { useCopyToClipboard } from "@hooks/useCopyToClipboard";
import { useState } from "react";
import { Heading } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { SocialMediaCreatorScriptReadableView } from "./SocialMediaCreatorScriptReadableView";

type Props = {
  script: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

type ScriptView = "readable" | "full";

const READER_MAX_WIDTH_PX = 760;

export const SocialMediaCreatorScriptReaderDialog: React.FC<Props> = ({
  script,
  isOpen,
  onOpenChange
}) => {
  const { t } = useTranslation();
  const [scriptView, setScriptView] = useState<ScriptView>("readable");
  const [isCameraShown, setIsCameraShown] = useState(false);
  const { copyToClipboard, message } = useCopyToClipboard();
  const parsedScript = parseShortScript(script);

  return (
    <OverlayDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size={{ mode: "hug", maxWidthPx: READER_MAX_WIDTH_PX }}
    >
      <div
        data-testid="short-script-reader"
        className="flex max-h-[85vh] w-full flex-col gap-4 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading slot="title">
            <Text component="span" variant="lg" color="glyph-primary">
              {parsedScript.title ||
                t("social_media_creator.manual.script.fullScript")}
            </Text>
          </Heading>
          <div className="flex flex-wrap items-center gap-2">
            <Switcher<ScriptView>
              ariaLabel={t("social_media_creator.manual.script.readable")}
              options={[
                {
                  value: "readable",
                  label: t("social_media_creator.manual.script.readable")
                },
                {
                  value: "full",
                  label: t("social_media_creator.manual.script.fullScript")
                }
              ]}
              isOptionSelected={(option) => option.value === scriptView}
              onOptionClick={(option) => setScriptView(option.value)}
            />
            {scriptView === "readable" && (
              <Switch
                label={t("social_media_creator.manual.script.camera")}
                isSelected={isCameraShown}
                onChange={setIsCameraShown}
              />
            )}
            <GhostButton
              data-testid="short-script-copy"
              colorScheme="white"
              onPress={() => void copyToClipboard(script)}
            >
              <span className="flex items-center gap-1">
                <Icon iconSet="16" iconName="copy" />
                {t("social_media_creator.manual.script.copy")}
              </span>
            </GhostButton>
            <GhostButton
              data-testid="short-script-close"
              colorScheme="white"
              onPress={() => onOpenChange(false)}
            >
              {t("social_media_creator.manual.script.close")}
            </GhostButton>
          </div>
        </div>
        {message && (
          <div role="status">
            <Text component="p" variant="sm" color="glyph-secondary">
              {message.text}
            </Text>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-custom">
          {scriptView === "readable" ? (
            <SocialMediaCreatorScriptReadableView
              parsedScript={parsedScript}
              isCameraShown={isCameraShown}
            />
          ) : (
            <pre
              data-testid="short-script-full"
              className="rounded-lg bg-element-primary p-4 font-screenplay text-sm break-words whitespace-pre-wrap text-glyph-primary"
            >
              {script}
            </pre>
          )}
        </div>
      </div>
    </OverlayDialog>
  );
};
