import { IMAGE_UPLOAD_LIMITS } from "@utils/image/imageUploadLimits";

export const IMAGE_UPLOADER_LIMITS_CONFIG = {
  maxFileSizeBytes: IMAGE_UPLOAD_LIMITS.maxFileSizeBytes,
  minDimension: IMAGE_UPLOAD_LIMITS.minDimension,
  maxDimension: IMAGE_UPLOAD_LIMITS.maxDimension,
  errorKeyTooSmall: "upload_button_image_input_too_small",
  errorKeyTooBig: "upload_button_image_input_too_big"
};
