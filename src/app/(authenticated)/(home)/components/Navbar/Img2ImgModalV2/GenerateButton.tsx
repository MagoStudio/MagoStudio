import { CloudRenderLockTooltip } from "@app/components/CloudRenderLock/CloudRenderLockTooltip";
import { CreditCoin } from "@components/CreditCoin";
import { MainButton } from "@components/MainButton";
import { Message } from "@components/Message";
import { FIVE_MINUTES_IN_MS } from "@config/constants";
import { useCloudRenderLockReason } from "@domains/cloud/useCloudRenderLockReason";
import { useIsOnboardingActive } from "@domains/onboarding/useIsOnboardingActive";
import { useIsOnboardingImageCapReached } from "@domains/onboarding/useIsOnboardingImageCapReached";
import { useBalance } from "@domains/payment/useBalance";
import { useInputTrackFrameSrc } from "@domains/track/useInputTrackFrameSrc";
import { useFloating, offset } from "@floating-ui/react";
import { useFloatingRefCallbacks } from "@hooks/useFloatingRefCallbacks";
import { useTimeoutAlert } from "@hooks/useTimeoutAlert";
import { useAtomValue } from "jotai";
import React, { useRef } from "react";
import { useFormState, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { isLocalApp } from "@/platform/localDesktop";
import {
  imageRenderTarget,
  resolveImageRenderProvider
} from "@/platform/renderTarget";

import { PaymentAlertAddCredits } from "../../PaymentAlertAddCredits";

import { getAdapter } from "./adapters";
import { drawMaskActiveAtom } from "./DrawMask/drawMaskAtom";
import { Img2ImgType } from "./schemas";
import { Seedream5ProType } from "./schemas/seedream5Pro.schema";
import { hasImg2ImgInputImage } from "./utils/hasImg2ImgInputImage";

const OFFSET = 20;

type GenerateButtonProps = {
  label?: string;
  currentFrame: number;
};

export const GenerateButton: React.FC<GenerateButtonProps> = ({
  label,
  currentFrame
}) => {
  const { t } = useTranslation();
  const { isSubmitting, isValid } = useFormState();
  const { data: balanceData } = useBalance();
  const { refs, floatingStyles } = useFloating({
    placement: "top",
    middleware: [offset(OFFSET)]
  });
  const { setReferenceElement, setFloatingElement } =
    useFloatingRefCallbacks(refs);
  const containerRef = useRef<HTMLElement | null>(null);
  const values = useWatch<Img2ImgType>() as Img2ImgType;
  const isOnboardingActive = useIsOnboardingActive();
  const onboardingCapReached = useIsOnboardingImageCapReached();
  const { inputTrackFrameSrc, error: inputTrackFrameError } =
    useInputTrackFrameSrc({
      frameNumber: currentFrame,
      enabled: values.frameType === "video"
    });
  const maskLayerDataUrl = useWatch<Seedream5ProType, "maskLayerDataUrl">({
    name: "maskLayerDataUrl"
  });
  const maskedFrameSrc = useWatch<Seedream5ProType, "maskedFrameSrc">({
    name: "maskedFrameSrc"
  });
  const isInputImageUnresolved = !hasImg2ImgInputImage({
    frameType: values.frameType,
    maskLayerDataUrl,
    maskedFrameSrc,
    inputTrackFrameSrc
  });
  const isInputFrameLoadErrored =
    Boolean(inputTrackFrameError) && isInputImageUnresolved;

  const adapter = getAdapter(values);
  const isLocalRender =
    isLocalApp && resolveImageRenderProvider(values.model) === "local-comfy";
  const generationCost = Math.ceil(adapter.computeCost(values));
  const userCreditsCount = balanceData?.amount || 0;
  const hasEnoughCreditsForImg2img = userCreditsCount >= generationCost;

  const shouldShowAddCreditsAlert = useTimeoutAlert({
    alertKey: "creditsAlertDismissedTime",
    timeoutMs: FIVE_MINUTES_IN_MS,
    shouldShowCondition:
      !isLocalRender && !isOnboardingActive && !hasEnoughCreditsForImg2img
  });

  const isDrawMaskActive = useAtomValue(drawMaskActiveAtom);

  const paymentGatesDisabled =
    !isLocalRender &&
    (isOnboardingActive ? onboardingCapReached : !hasEnoughCreditsForImg2img);

  const isOnboardingPromptEmpty = isOnboardingActive && !values.prompt?.trim();

  const cloudRenderLockReason = useCloudRenderLockReason({
    isRenderedInMagoCloud: imageRenderTarget(values.model) === "cloud"
  });
  const isGenerateButtonDisabled =
    !!cloudRenderLockReason ||
    paymentGatesDisabled ||
    isSubmitting ||
    !isValid ||
    isDrawMaskActive ||
    isOnboardingPromptEmpty ||
    isInputImageUnresolved;

  return (
    <div
      className="relative flex-1"
      ref={(node) => {
        setReferenceElement(node);
        containerRef.current = node;
      }}
    >
      <CloudRenderLockTooltip cloudRenderLockReason={cloudRenderLockReason}>
        <MainButton
          data-testid="generate-button"
          isDisabled={isGenerateButtonDisabled}
          fullWidth
          loading={isSubmitting}
          type="submit"
          aria-label="Generate image"
        >
          {label ?? t("actions.generate_image.label")}
          {!isLocalRender && !isOnboardingActive && (
            <CreditCoin
              count={generationCost}
              isFree={generationCost === 0}
              disabled={isGenerateButtonDisabled}
              marginLeft
              color={paymentGatesDisabled ? "glyph-error" : "glyph-primary"}
              icon={paymentGatesDisabled ? "out" : "default"}
            />
          )}
        </MainButton>
      </CloudRenderLockTooltip>
      {isDrawMaskActive && (
        <Message variant="warning" placement="top" anchorRef={containerRef}>
          {t("img2imgForms.draw_mask.save_mask_to_continue")}
        </Message>
      )}
      {isInputFrameLoadErrored && (
        <Message variant="error" placement="top" anchorRef={containerRef}>
          {t("img2imgForms.common.input_frame_loading_error.label")}
        </Message>
      )}
      {shouldShowAddCreditsAlert && (
        <PaymentAlertAddCredits
          floatingStyles={floatingStyles}
          ref={setFloatingElement}
          variant="img2img"
        />
      )}
    </div>
  );
};
