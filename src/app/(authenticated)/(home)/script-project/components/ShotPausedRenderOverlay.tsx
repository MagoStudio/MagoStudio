import { CreditCoin } from "@components/CreditCoin";
import { MainButton } from "@components/MainButton";
import { Text } from "@components/Text";
import { useCancelPausedShotRunWithConfirmation } from "@domains/scriptProject/useCancelPausedShotRunWithConfirmation";
import { useResumePausedShotRun } from "@domains/scriptProject/useResumePausedShotRun";
import { PausedShotRun } from "@domains/scriptProject/utils/collectPausedShotRuns";
import { useTranslation } from "react-i18next";

type Props = {
  projectId: string;
  pausedShotRun: PausedShotRun;
  estimatedCreditsToFinishPausedRun: number | undefined;
  testIdSuffix: string | number;
};

export const ShotPausedRenderOverlay: React.FC<Props> = ({
  projectId,
  pausedShotRun,
  estimatedCreditsToFinishPausedRun,
  testIdSuffix
}) => {
  const { t } = useTranslation();
  const { pausedRun, pausedShotCountInRun } = pausedShotRun;
  const isPausedRunPriceKnown = estimatedCreditsToFinishPausedRun !== undefined;
  const { resumePausedShotRun, isResumingPausedShotRun } =
    useResumePausedShotRun({
      projectId,
      pausedRunId: pausedRun.id,
      estimatedCreditsToFinishPausedRun
    });
  const { requestCancelPausedShotRun, isCancellingPausedShotRun } =
    useCancelPausedShotRunWithConfirmation({
      projectId,
      pausedRunId: pausedRun.id,
      pausedShotCountInRun
    });

  return (
    <div className="@container absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[rgba(0,0,0,0.35)] p-2">
      <Text
        variant="xs"
        weight="medium"
        color="glyph-primary-on-pic"
        className="text-center"
        data-testid={`shot-render-paused-${testIdSuffix}`}
      >
        {pausedShotRun.isRunPausedForInsufficientBalance
          ? t("script_project.shot_render_paused_for_credits.label")
          : t("script_project.shot_render_paused.label")}
      </Text>
      {isPausedRunPriceKnown && (
        <CreditCoin
          className="@min-[220px]:hidden"
          color="glyph-primary-on-pic"
          count={estimatedCreditsToFinishPausedRun}
          isFree={estimatedCreditsToFinishPausedRun === 0}
          monochrome
        />
      )}
      <div className="flex flex-col items-stretch gap-1.5 @min-[220px]:flex-row @min-[220px]:items-center">
        <MainButton
          size="sm"
          colorScheme="secondary"
          loading={isResumingPausedShotRun}
          isDisabled={isCancellingPausedShotRun}
          onPress={resumePausedShotRun}
          data-testid={`shot-resume-paused-render-${testIdSuffix}`}
        >
          <span className="flex items-center gap-1.5">
            <Text component="span" variant="sm" color="inherit">
              {t("script_project.resume_paused_shot_button.label", {
                count: pausedShotCountInRun
              })}
            </Text>
            {isPausedRunPriceKnown && (
              <CreditCoin
                className="hidden @min-[220px]:inline-flex"
                count={estimatedCreditsToFinishPausedRun}
                isFree={estimatedCreditsToFinishPausedRun === 0}
                marginLeft
                monochrome
              />
            )}
          </span>
        </MainButton>
        <MainButton
          size="sm"
          variant="outlined"
          colorScheme="onColor"
          loading={isCancellingPausedShotRun}
          isDisabled={isResumingPausedShotRun}
          onPress={requestCancelPausedShotRun}
          data-testid={`shot-cancel-paused-render-${testIdSuffix}`}
        >
          {t("script_project.cancel_paused_shot_button.label")}
        </MainButton>
      </div>
    </div>
  );
};
