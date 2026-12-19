import { CreditCoin } from "@components/CreditCoin";
import { MainButton } from "@components/MainButton";
import { useBalance } from "@domains/payment/useBalance";
import { toFixed } from "@utils/priceHelper";
import { useTranslation } from "react-i18next";

import { GenerateVideoNotEnoughCreditsAlert } from "./GenerateVideoNotEnoughCreditsAlert";

type Props = {
  estimatedCredits: number;
  isGenerateBlocked: boolean;
  isGeneratingVideo: boolean;
  onGenerate: () => void;
};

export const GenerateVideoGenerateBar: React.FC<Props> = ({
  estimatedCredits,
  isGenerateBlocked,
  isGeneratingVideo,
  onGenerate
}) => {
  const { t } = useTranslation();
  const { data: balance } = useBalance();

  const userLacksCreditsForThisVideo =
    balance !== undefined && balance.amount < estimatedCredits;
  const isNotEnoughCreditsAlertShown = userLacksCreditsForThisVideo;
  const isGenerateButtonDisabled = isGenerateBlocked || isGeneratingVideo;

  return (
    <div className="relative h-fit w-full shrink-0 border-t border-glyph-invert-main bg-surface-secondary-opacity-90">
      {isNotEnoughCreditsAlertShown && (
        <div className="w-full p-3 pb-1">
          <GenerateVideoNotEnoughCreditsAlert />
        </div>
      )}
      <div className="relative p-3">
        <MainButton
          isDisabled={isGenerateButtonDisabled}
          loading={isGeneratingVideo}
          fullWidth
          onPress={onGenerate}
          aria-label={t("generate_video_page.generate.ariaLabel")}
        >
          {t("generate_video_page.generate.label")}
          <CreditCoin
            count={toFixed(estimatedCredits)}
            isFree={estimatedCredits === 0}
            disabled={isGenerateButtonDisabled}
            marginLeft
            monochrome
          />
        </MainButton>
      </div>
    </div>
  );
};
