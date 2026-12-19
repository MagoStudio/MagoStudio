import { SetupMagoStudioButton } from "@app/components/LocalSetupWizard/SetupMagoStudioButton";
import { MainButton } from "@components/MainButton";
import { FREE_STORY_IMAGE_MODEL } from "@domains/shorts/localStories";
import { useTranslation } from "react-i18next";

import type { useSocialMediaCreatorShortChat } from "../useSocialMediaCreatorShortChat";

type Chat = ReturnType<typeof useSocialMediaCreatorShortChat>;
const localName = (model: string) =>
  model === "flux2_klein_4b_q8_local"
    ? "FLUX.2 Klein 4B"
    : model === "flux2_klein_9b_q8_local"
      ? "FLUX.2 Klein 9B"
      : "Qwen Image";
export function StoryImageAccess({
  choice,
  model,
  textModel
}: {
  choice: Chat["imageChoice"];
  model: Chat["localImageModel"];
  textModel: Chat["textModel"];
}) {
  const { t } = useTranslation();
  const cloud = model === FREE_STORY_IMAGE_MODEL;
  return (
    <div className="flex flex-col items-center gap-2 text-center text-xs text-glyph-secondary">
      {model && (
        <span>
          {t("social_media_creator.localModels", {
            textModel: textModel.isRoutePending
              ? "…"
              : textModel.route === "cloud"
                ? "Mago Cloud"
                : "Qwen",
            imageModel: cloud
              ? t(
                  "script_project.sheet_render_model_gpt_image_2_5_azure_t2i.label"
                )
              : localName(model)
          })}
        </span>
      )}
      {choice.show && (
        <>
          {!cloud && <span>{t("social_media_creator.chooseStoryImages")}</span>}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {choice.local && model !== choice.local && (
              <MainButton
                size="sm"
                colorScheme="secondary"
                isDisabled={choice.switchingImages}
                onPress={() => void choice.chooseImages(choice.local!)}
              >
                {localName(choice.local)}
              </MainButton>
            )}
            {choice.local !== "qwen_image_2512_local" && (
              <div>
                <SetupMagoStudioButton
                  pinTooltip={false}
                  requiredLocalInstall={{
                    kind: "model-group",
                    modelGroupId: "qwen-image"
                  }}
                />
              </div>
            )}
            {!cloud && (
              <MainButton
                colorScheme="secondary"
                isDisabled={choice.switchingImages}
                onPress={() => void choice.chooseImages(FREE_STORY_IMAGE_MODEL)}
              >
                {t(
                  choice.signedIn
                    ? "social_media_creator.useFreeStoryImages"
                    : "script_project.text_access_sign_in.label"
                )}
              </MainButton>
            )}
          </div>
          {choice.imageAccessError && (
            <span role="alert">
              {t("social_media_creator.imageChoiceFailed")}
            </span>
          )}
        </>
      )}
    </div>
  );
}
