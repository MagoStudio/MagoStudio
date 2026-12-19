import {
  postImageAsset,
  ImageAssetCreationData,
  type UploadImageParams
} from "@domains/asset/api/postImageAsset";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

export const useCreateImageAsset = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<
    ImageAssetCreationData,
    Error,
    UploadImageParams
  >({
    mutationFn: (params) => {
      return postImageAsset(params);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.assetLibraryItems.all
      });
    }
  });

  return mutation;
};
