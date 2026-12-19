import { useIsReferenceImageUploading } from "@context/IsReferenceImageUploading";
import { deleteImageAsset } from "@domains/asset/api/deleteImageAsset";
import { ImageAssetResponse } from "@domains/asset/api/interface";
import { useUploadAssetToS3 } from "@domains/asset/data/useUploadAssetToS3";
import { useCreateImageAsset } from "@domains/asset/useCreateImageAsset";
import { cacheSet } from "@domains/asset/utils/cacheStorage";
import { useQueryClient } from "@tanstack/react-query";
import { getImageDimensions, getImageExtension } from "@utils";
import { resizeImageFromFile } from "@utils/image/resizeImage";
import { useState } from "react";

import { queryKeys } from "@/queryKeys";

const THUMBNAIL_MAX_SIDE_PX = 1024;
const THUMBNAIL_JPEG_QUALITY = 0.85;
const IMAGE_UPLOAD_TIMEOUT_MS = 300_000;
const IMAGE_UPLOAD_MAX_ATTEMPTS = 2;
const ORIGINAL_UPLOAD_PROGRESS_WEIGHT = 0.6;
const THUMBNAIL_UPLOAD_PROGRESS_WEIGHT = 0.25;
const INITIAL_PROGRESS = 5;
const POST_DIMENSIONS_PROGRESS = 10;
const POST_UPLOAD_PROGRESS = 70;
const PRE_THUMBNAIL_PROGRESS = 75;
const COMPLETE_PROGRESS = 100;
const PROGRESS_RESET_DELAY_MS = 300;

const createAbortError = () => new DOMException("Upload aborted", "AbortError");

export const useUploadImageAsset = () => {
  const queryClient = useQueryClient();
  const [error, setError] = useState<Error | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const {
    isReferenceImageUploading,
    beginReferenceImageUpload,
    endReferenceImageUpload
  } = useIsReferenceImageUploading();
  const { mutateAsync: uploadImage, error: uploadImageError } =
    useCreateImageAsset();
  const { mutateAsync: uploadAssetToS3, error: uploadAssetToS3Error } =
    useUploadAssetToS3();

  const {
    mutateAsync: uploadSmallAssetToS3,
    error: uploadSmallAssetToS3Error
  } = useUploadAssetToS3();

  const uploadImageAsset = async ({
    file,
    projectId,
    signal,
    onProgress,
    onError
  }: {
    file: File;
    projectId?: string;
    signal?: AbortSignal;
    onProgress?: (progress: number) => void;
    onError?: (error: unknown) => void;
  }) => {
    const reportProgress = (progress: number) => {
      setUploadProgress(progress);
      onProgress?.(progress);
    };

    beginReferenceImageUpload();
    reportProgress(0);

    let createdImageAssetId: string | undefined;

    try {
      const dimensions = await getImageDimensions(file);
      const extension = getImageExtension(file);
      reportProgress(INITIAL_PROGRESS);

      const imageAssetUploadData = await uploadImage({
        originalFileName: file.name,
        dimensions,
        extension,
        projectId,
        signal
      });

      if (!imageAssetUploadData) {
        const missingUploadDataError = new Error(
          "Failed to upload image to asset"
        );
        setError(missingUploadDataError);
        onError?.(missingUploadDataError);
        return;
      }

      createdImageAssetId = imageAssetUploadData.asset.id;

      reportProgress(POST_DIMENSIONS_PROGRESS);

      await uploadAssetToS3({
        s3_url: imageAssetUploadData.s3_url,
        file,
        signal,
        timeoutMs: IMAGE_UPLOAD_TIMEOUT_MS,
        maxAttempts: IMAGE_UPLOAD_MAX_ATTEMPTS,
        onUploadProgress: (progress: number) => {
          reportProgress(
            POST_DIMENSIONS_PROGRESS +
              Math.round(progress * ORIGINAL_UPLOAD_PROGRESS_WEIGHT)
          );
        }
      });

      reportProgress(POST_UPLOAD_PROGRESS);

      const assetId = imageAssetUploadData.asset.id;

      cacheSet("image", assetId, file).catch((e) =>
        console.warn("Failed to cache image:", e)
      );

      if (signal?.aborted) {
        throw createAbortError();
      }

      reportProgress(PRE_THUMBNAIL_PROGRESS);

      const thumbnailJpeg = await resizeImageFromFile(file, {
        maxWidth: THUMBNAIL_MAX_SIDE_PX,
        maxHeight: THUMBNAIL_MAX_SIDE_PX,
        imageFormat: "image/jpeg",
        imageQuality: THUMBNAIL_JPEG_QUALITY,
        showTransparencyAsCheckerboard: true
      });

      if (signal?.aborted) {
        throw createAbortError();
      }

      await uploadSmallAssetToS3({
        s3_url: imageAssetUploadData.thumbnail_s3_url,
        file: thumbnailJpeg,
        signal,
        timeoutMs: IMAGE_UPLOAD_TIMEOUT_MS,
        maxAttempts: IMAGE_UPLOAD_MAX_ATTEMPTS,
        onUploadProgress: (progress: number) => {
          reportProgress(
            PRE_THUMBNAIL_PROGRESS +
              Math.round(progress * THUMBNAIL_UPLOAD_PROGRESS_WEIGHT)
          );
        }
      });

      queryClient.setQueryData<ImageAssetResponse>(
        queryKeys.imageAsset.byId(assetId),
        {
          s3_url: imageAssetUploadData.s3_url,
          urlToUse: URL.createObjectURL(file),
          asset: {
            id: assetId,
            name: file.name,
            data: {
              size: [dimensions.width, dimensions.height],
              width: dimensions.width,
              height: dimensions.height,
              duration: 0,
              thumbnail_filepath: ""
            },
            rate: 0,
            user_id: "",
            filepath: "",
            type: extension,
            created_at: new Date().toISOString()
          }
        }
      );

      reportProgress(COMPLETE_PROGRESS);
      setTimeout(() => setUploadProgress(0), PROGRESS_RESET_DELAY_MS);

      return assetId;
    } catch (caughtError) {
      {
        console.error(caughtError);
        setError(caughtError as Error);
      }
      reportProgress(0);

      if (createdImageAssetId) {
        void deleteImageAsset({ assetId: createdImageAssetId }).catch(
          (deleteError) => {
            console.warn(
              "Failed to delete orphaned asset after a failed upload:",
              deleteError
            );
          }
        );
      }
      onError?.(caughtError);
    } finally {
      endReferenceImageUpload();
    }
  };

  return {
    mutateAsync: uploadImageAsset,
    isPending: isReferenceImageUploading,
    uploadProgress,
    error:
      uploadImageError ||
      uploadAssetToS3Error ||
      uploadSmallAssetToS3Error ||
      error
  };
};
