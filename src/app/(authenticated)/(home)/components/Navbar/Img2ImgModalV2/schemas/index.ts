import { z } from "zod";

import { GptImage26Schema, GptImage25AzureSchema } from "./gptImage26.schema";
import { Nanobanana2Schema } from "./nanobanana2.schema";
import { NanobananaProSchema } from "./nanobananaPro.schema";
import { QwenSchema } from "./qwen.schema";
import { Seedream5ProSchema } from "./seedream5Pro.schema";

export const Img2ImgSchema = z.discriminatedUnion("model", [
  Seedream5ProSchema,
  NanobananaProSchema,
  Nanobanana2Schema,
  QwenSchema,
  GptImage26Schema,
  GptImage25AzureSchema
]);
export type Img2ImgType = z.infer<typeof Img2ImgSchema>;

export const DEFAULT_IMAGE_EDIT_MODEL = "gpt_image_2_5_azure";

export const MAX_IMAGE_REFERENCE_UPLOADS = 9;

interface ImageModelDescriptor {
  labelKey: string;
  value: Img2ImgType["model"];
  descriptionKey: string;
}

export const ModelSchemaMap: Record<
  Img2ImgType["model"],
  ImageModelDescriptor
> = {
  nanobanana_pro: {
    labelKey: "image_model_picker.nanobanana_pro.label",
    value: "nanobanana_pro",
    descriptionKey: "image_model_picker.edit.description"
  },
  gpt_image_2_6: {
    labelKey: "script_project.sheet_render_model_gpt_image_2_6_t2i.label",
    value: "gpt_image_2_6",
    descriptionKey: "image_model_picker.edit.description"
  },
  gpt_image_2_5_azure: {
    labelKey: "script_project.sheet_render_model_gpt_image_2_5_azure_t2i.label",
    value: "gpt_image_2_5_azure",
    descriptionKey: "image_model_picker.edit.description"
  },
  seedream_5_pro: {
    labelKey: "image_model_picker.seedream_5_pro.label",
    value: "seedream_5_pro",
    descriptionKey: "image_model_picker.edit_or_stylize.description"
  },
  qwen: {
    labelKey: "image_model_picker.qwen.label",
    value: "qwen",
    descriptionKey: "image_model_picker.edit.description"
  },
  nanobanana_2: {
    labelKey: "image_model_picker.nanobanana_2.label",
    value: "nanobanana_2",
    descriptionKey: "image_model_picker.edit.description"
  }
};
