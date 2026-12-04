import { FieldSelect } from "@components/Form/Fields/FieldSelect";
import React, { useCallback } from "react";
import { Key } from "react-aria-components/Breadcrumbs";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { Img2ImgSchema, ModelSchemaMap, Img2ImgType } from "./schemas";
import { buildImg2ImgFormValuesForModel } from "./utils/buildImg2ImgFormValuesForModel";

const ALL_MODEL_OPTIONS = Object.values(ModelSchemaMap).map((model) => ({
  label: model.label,
  key: model.value,
  description: model.description
}));

type Props = {
  availableModels?: Img2ImgType["model"][];
};

export const ModelSelector: React.FC<Props> = ({ availableModels }) => {
  const { t } = useTranslation();
  const { reset, getValues, trigger } = useFormContext<Img2ImgType>();

  const visibleOptions = availableModels
    ? ALL_MODEL_OPTIONS.filter((option) => availableModels.includes(option.key))
    : ALL_MODEL_OPTIONS;

  const handleModelChange = useCallback(
    (newModel: Key | Key[] | null) => {
      if (!newModel || Array.isArray(newModel)) return;
      const selectedModel = Img2ImgSchema.parse({
        model: String(newModel)
      }).model;
      reset(buildImg2ImgFormValuesForModel(getValues(), selectedModel));
      void trigger();
    },
    [reset, getValues, trigger]
  );

  return (
    <FieldSelect
      name="model"
      items={visibleOptions}
      label={t("titles.model.label")}
      tooltip={t("titles.model.description")}
      onChange={handleModelChange}
    />
  );
};
