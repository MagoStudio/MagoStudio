import { FieldFileDropZone } from "@components/Form/Fields/FieldFileDropZone";
import { FieldPromptWithEnhance } from "@components/Form/Fields/FieldPromptWithEnhance";
import React from "react";
import { useTranslation } from "react-i18next";

/** No quality control: the backend pins quality and reasoning to high for this model. No mask
 * upload either: fal applies a mask on this endpoint destructively (the kept area renders black). */
export const GptImage26Form: React.FC<{
  model: "gpt_image_2_6" | "gpt_image_2_5_azure";
}> = ({ model }) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4">
      <FieldPromptWithEnhance
        name="prompt"
        label={t("img2imgForms.common.prompt.label")}
        tooltip={t(`img2imgForms.${model}.prompt.tooltip`)}
      />
      <FieldFileDropZone
        name="referenceImages"
        text={t("img2imgForms.common.image_style_reference.upload_text")}
        label={t("img2imgForms.common.image_style_reference.label")}
        tooltip={t("img2imgForms.common.image_style_reference.tooltip")}
        maxFileUpload={9}
      />
    </div>
  );
};
