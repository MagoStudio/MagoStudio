import { CloudRenderLockTooltip } from "@app/components/CloudRenderLock/CloudRenderLockTooltip";
import { CloseButton } from "@components/CloseButton";
import { GhostButton } from "@components/GhostButton";
import { OverlayDialog } from "@components/OverlayDialog";
import { Text } from "@components/Text";
import { Textarea } from "@components/Textarea";
import { useCloudRenderLockReason } from "@domains/cloud/useCloudRenderLockReason";
import { useSoundtrackPromptEnhancer } from "@domains/scriptProject/useSoundtrackPromptEnhancer";
import { clampSoundtrackDurationSeconds } from "@domains/scriptProject/utils/clampSoundtrackDurationSeconds";
import { formatCutTimecode } from "@domains/scriptProject/utils/formatCutTimecode";
import { SHOT_FPS } from "@domains/scriptProject/utils/snapShotFrames";
import { ProjectSoundtrack, SoundtrackVersion } from "@schemas/scriptProject";
import { useTranslation } from "react-i18next";

import { GenerateRunButton } from "../GenerateRunButton";

import { SoundtrackPromptTips } from "./SoundtrackPromptTips";
import { SoundtrackVersionList } from "./SoundtrackVersionList";

const SOUNDTRACK_DIALOG_MAX_WIDTH_PX = 640;

type Props = {
  projectId: string;
  soundtrack: ProjectSoundtrack;
  isOpen: boolean;
  draftSoundtrackPrompt: string;
  isSoundtrackComposeSubmitting: boolean;
  pinnedSoundtrackVersionId: string | null;
  chosenSoundtrackGainDb: number | null;
  onDraftSoundtrackPromptChange: (draftSoundtrackPrompt: string) => void;
  onGenerateSoundtrack: () => void;
  onPinSoundtrackVersion: (soundtrackVersionId: string | null) => void;
  onDownloadSoundtrackVersion: (soundtrackVersion: SoundtrackVersion) => void;
  onDeleteSoundtrackVersion?: (soundtrackVersion: SoundtrackVersion) => void;
  onClose: () => void;
};

export const SoundtrackDialog: React.FC<Props> = ({
  projectId,
  soundtrack,
  isOpen,
  draftSoundtrackPrompt,
  isSoundtrackComposeSubmitting,
  pinnedSoundtrackVersionId,
  chosenSoundtrackGainDb,
  onDraftSoundtrackPromptChange,
  onGenerateSoundtrack,
  onPinSoundtrackVersion,
  onDownloadSoundtrackVersion,
  onDeleteSoundtrackVersion,
  onClose
}) => {
  const { t } = useTranslation();
  const doesCutHaveLength = soundtrack.default_duration_s > 0;
  const isSoundtrackPromptTooLong =
    draftSoundtrackPrompt.length > soundtrack.max_prompt_chars;
  const hasSoundtrackVersions = soundtrack.versions.length > 0;
  const soundtrackDurationSeconds = clampSoundtrackDurationSeconds({
    cutDurationSeconds: soundtrack.default_duration_s,
    minSeconds: soundtrack.min_duration_s,
    maxSeconds: soundtrack.max_duration_s
  });
  const cutSecondsBeyondSoundtrackMaximum =
    soundtrack.default_duration_s - soundtrack.max_duration_s;
  const doesCutExceedSoundtrackMaximumDuration =
    cutSecondsBeyondSoundtrackMaximum > 0;

  const {
    enhancePrompt,
    undoEnhancePrompt,
    canUndoEnhancePrompt,
    isEnhancingPrompt
  } = useSoundtrackPromptEnhancer({
    projectId,
    prompt: draftSoundtrackPrompt,
    durationSeconds: doesCutHaveLength ? soundtrackDurationSeconds : null,
    onPromptChange: onDraftSoundtrackPromptChange
  });

  const cloudRenderLockReason = useCloudRenderLockReason({
    isRenderedInMagoCloud: true
  });
  const isGenerateSoundtrackDisabled =
    !!cloudRenderLockReason ||
    draftSoundtrackPrompt.trim() === "" ||
    isSoundtrackPromptTooLong ||
    !doesCutHaveLength ||
    isEnhancingPrompt ||
    isSoundtrackComposeSubmitting;

  const generateSoundtrackAndClose = () => {
    if (isGenerateSoundtrackDisabled) return;
    onGenerateSoundtrack();
    onClose();
  };

  return (
    <OverlayDialog
      isOpen={isOpen}
      onOpenChange={(nextIsOpen) => {
        if (!nextIsOpen) onClose();
      }}
      size={{ mode: "hug", maxWidthPx: SOUNDTRACK_DIALOG_MAX_WIDTH_PX }}
      className="w-full overflow-hidden"
    >
      <div className="relative flex max-h-[80vh] w-full flex-col py-3 pr-1.5">
        <div className="absolute right-4 top-4 z-10">
          <CloseButton onPress={onClose} />
        </div>
        <div className="flex min-h-0 w-full flex-col gap-6 overflow-y-auto py-3 pl-6 pr-[18px] scrollbar-custom">
          <form
            className="flex w-full shrink-0 flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              generateSoundtrackAndClose();
            }}
            data-testid="script-project-soundtrack-prompt-dialog"
          >
            <div className="flex flex-col gap-1 pr-8">
              <Text component="h4" variant="lg" weight="semibold">
                {t("script_project.soundtrack_prompt_dialog.title")}
              </Text>
              <SoundtrackPromptTips />
            </div>

            <div className="flex flex-col gap-2">
              <Textarea
                autoFocus
                className="h-54"
                resize="none"
                value={draftSoundtrackPrompt}
                placeholder={t("script_project.soundtrack_prompt.placeholder")}
                aria-label={t("script_project.soundtrack_prompt.label")}
                disabled={isEnhancingPrompt}
                readOnly={isEnhancingPrompt}
                severity={isSoundtrackPromptTooLong ? "error" : undefined}
                onChange={(event) =>
                  onDraftSoundtrackPromptChange(event.target.value)
                }
                onKeyDown={(event) => {
                  const isSubmitShortcut =
                    event.key === "Enter" && (event.metaKey || event.ctrlKey);
                  if (!isSubmitShortcut) return;
                  event.preventDefault();
                  generateSoundtrackAndClose();
                }}
                data-testid="script-project-soundtrack-prompt"
              />
              <div className="flex items-center gap-2">
                <GhostButton
                  onPress={() => void enhancePrompt()}
                  loading={isEnhancingPrompt}
                  isDisabled={isEnhancingPrompt || isSoundtrackPromptTooLong}
                  data-testid="soundtrack-enhance-prompt"
                >
                  {t("actions.optimize_prompt.label")}
                </GhostButton>
                {canUndoEnhancePrompt && (
                  <GhostButton
                    onPress={undoEnhancePrompt}
                    isDisabled={isEnhancingPrompt}
                  >
                    {t("actions.undo.label")}
                  </GhostButton>
                )}
                <Text
                  component="span"
                  variant="xs"
                  color={
                    isSoundtrackPromptTooLong ? "glyph-error" : "glyph-tertiary"
                  }
                  className="ml-auto"
                  data-testid="soundtrack-prompt-char-count"
                >
                  {t("script_project.soundtrack.prompt.char_count.label", {
                    count: draftSoundtrackPrompt.length,
                    max: soundtrack.max_prompt_chars
                  })}
                </Text>
              </div>
            </div>

            {doesCutExceedSoundtrackMaximumDuration && (
              <Text
                variant="xs"
                color="glyph-error"
                data-testid="soundtrack-duration-exceeds-maximum"
              >
                {t("script_project.soundtrack.duration.exceeds_maximum.label", {
                  max: formatCutTimecode(soundtrack.max_duration_s * SHOT_FPS),
                  missing: formatCutTimecode(
                    cutSecondsBeyondSoundtrackMaximum * SHOT_FPS
                  )
                })}
              </Text>
            )}

            <div className="flex">
              <CloudRenderLockTooltip
                cloudRenderLockReason={cloudRenderLockReason}
              >
                <GenerateRunButton
                  label={t("script_project.generate_soundtrack_button.label")}
                  countLabel=""
                  cost={{ kind: "credits", amount: soundtrack.credits }}
                  isDisabled={isGenerateSoundtrackDisabled}
                  isPending={isSoundtrackComposeSubmitting}
                  onPress={generateSoundtrackAndClose}
                  testId="script-project-generate-soundtrack-submit"
                />
              </CloudRenderLockTooltip>
            </div>
          </form>

          {hasSoundtrackVersions && (
            <section
              className="flex flex-col gap-3 border-t border-element-primary pt-6"
              data-testid="script-project-soundtrack-versions"
            >
              <div className="flex flex-col gap-1">
                <Text variant="md" weight="semibold">
                  {t("script_project.soundtrack_versions_section.title")}
                </Text>
                <Text variant="sm" color="glyph-secondary" lineHeight="relaxed">
                  {t("script_project.soundtrack_versions_section.description")}
                </Text>
              </div>
              <SoundtrackVersionList
                soundtrackVersionsOldestFirst={soundtrack.versions}
                pinnedSoundtrackVersionId={pinnedSoundtrackVersionId}
                currentCutDurationSeconds={soundtrack.default_duration_s}
                playbackGainDb={chosenSoundtrackGainDb}
                onPinSoundtrackVersion={onPinSoundtrackVersion}
                onDownloadSoundtrackVersion={onDownloadSoundtrackVersion}
                onDeleteSoundtrackVersion={onDeleteSoundtrackVersion}
              />
            </section>
          )}
        </div>
      </div>
    </OverlayDialog>
  );
};
