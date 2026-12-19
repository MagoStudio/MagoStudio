import {
  Img2ImgType,
  ModelSchemaMap
} from "@home/components/Navbar/Img2ImgModalV2/schemas";

const TEXT_TO_IMAGE_RENDER_MODEL_SUFFIX = "_t2i";

const isImg2ImgModel = (model: string): model is Img2ImgType["model"] =>
  model in ModelSchemaMap;

export const resolveImageRenderModelLabel = (
  renderModel: string | undefined,
  t: (key: string) => string
): string | undefined => {
  if (!renderModel) return undefined;
  const modelWithoutTextToImageSuffix = renderModel.endsWith(
    TEXT_TO_IMAGE_RENDER_MODEL_SUFFIX
  )
    ? renderModel.slice(0, -TEXT_TO_IMAGE_RENDER_MODEL_SUFFIX.length)
    : renderModel;
  return isImg2ImgModel(modelWithoutTextToImageSuffix)
    ? t(ModelSchemaMap[modelWithoutTextToImageSuffix].labelKey)
    : renderModel;
};
