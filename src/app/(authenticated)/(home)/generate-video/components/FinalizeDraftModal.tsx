import { CreditCoin } from "@components/CreditCoin";
import { MainButton } from "@components/MainButton";
import { Modal } from "@components/Modal";
import { Text } from "@components/Text";
import { useDraftRenderOptions } from "@domains/renders/useDraftRenderOptions";
import { getTrackRenderSettings } from "@domains/track/utils/getTrackRenderSettings";
import { SelectInput } from "@home/components/renderSettingsComponents/SelectInput";
import { Layer } from "@schemas/layer";
import { toFixed } from "@utils/priceHelper";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useFinalizeDraft } from "../hooks/useFinalizeDraft";
import { estimateFinalizeDraftCredits } from "../utils/estimateFinalizeDraftCredits";

type Props = {
  draftTrack: Layer;
  onClose: () => void;
};

export const FinalizeDraftModal: React.FC<Props> = ({
  draftTrack,
  onClose
}) => {
  const { t } = useTranslation();
  const {
    data: draftRenderOptions,
    isError,
    isFetching,
    refetch
  } = useDraftRenderOptions();
  const finalResolutions = draftRenderOptions?.final_resolutions ?? [];
  const [chosenFinalResolution, setChosenFinalResolution] = useState<
    string | undefined
  >(undefined);
  const finalResolution = chosenFinalResolution ?? finalResolutions[0];
  const { finalizeDraft, isFinalizingDraft } = useFinalizeDraft({
    draftTrack,
    onFinalizeSettled: onClose
  });

  const estimatedFinalCredits = finalResolution
    ? estimateFinalizeDraftCredits({
        draftRenderSettings: getTrackRenderSettings(draftTrack),
        finalResolution
      })
    : undefined;
  const isFinalizeButtonDisabled = !finalResolution || isFinalizingDraft;

  return (
    <Modal
      centeredTitle
      onClose={onClose}
      open
      preventOutsideClick={isFinalizingDraft}
      title={t("generate_video_page.finalize_draft.title")}
      width="sm"
    >
      <div className="flex flex-col gap-4">
        <Text color="glyph-secondary" select="none" variant="sm">
          {t("generate_video_page.finalize_draft.description")}
        </Text>
        {isError && !draftRenderOptions ? (
          <div role="alert">
            <Text variant="sm" color="glyph-secondary">
              {t("generate_video_page.finalize_draft.error.options")}
            </Text>
            <MainButton
              variant="outlined"
              colorScheme="onColor"
              isDisabled={isFetching}
              onPress={() => void refetch()}
            >
              {t("actions.retry.label")}
            </MainButton>
          </div>
        ) : (
          <SelectInput
            key="finalResolution"
            name="finalResolution"
            label={t("generate_video_page.finalize_draft.resolution.label")}
            ariaLabel={t("generate_video_page.finalize_draft.resolution.label")}
            labelCaption=""
            tooltip=""
            value={finalResolution}
            defaultValue={finalResolutions[0]}
            setValue={(nextFinalResolution) => {
              if (typeof nextFinalResolution === "string") {
                setChosenFinalResolution(nextFinalResolution);
              }
            }}
            options={finalResolutions.map((resolutionId) => ({
              value: resolutionId,
              label: resolutionId
            }))}
            isDisabled={isFinalizingDraft}
          />
        )}
        <div className="flex items-center justify-end gap-4">
          <MainButton
            variant="outlined"
            colorScheme="onColor"
            isDisabled={isFinalizingDraft}
            onPress={onClose}
          >
            {t("actions.cancel.label")}
          </MainButton>
          <MainButton
            colorScheme="secondary"
            isDisabled={isFinalizeButtonDisabled}
            loading={isFinalizingDraft}
            onPress={() => {
              if (finalResolution) void finalizeDraft(finalResolution);
            }}
          >
            {t("generate_video_page.finalize_draft.confirm.label")}
            {estimatedFinalCredits !== undefined && (
              <CreditCoin
                count={toFixed(estimatedFinalCredits)}
                isFree={estimatedFinalCredits === 0}
                disabled={isFinalizeButtonDisabled}
                marginLeft
                monochrome
              />
            )}
          </MainButton>
        </div>
      </div>
    </Modal>
  );
};
