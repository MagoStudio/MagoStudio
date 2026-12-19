import { useToast } from "@store/useToast";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { postAdaptI2vPrompt } from "../api/postAdaptI2vPrompt";
import { postLocalAdaptI2vPrompt } from "../api/postLocalAdaptI2vPrompt";
import { AdaptI2vPromptRequestBody } from "../interface";
import { TextModelRoute } from "../useTextModelRoute";

/** `route` "local" runs it on the desktop bridge, which takes local asset ids. */
export const usePostAdaptI2vPrompt = (
  route: TextModelRoute,
  cloudAudioAssetIds: string[] = []
) => {
  const { t } = useTranslation();
  const { showToast } = useToast();

  const mutationFn = async (requestBody: AdaptI2vPromptRequestBody) => {
    // Audio uploads already have Cloud IDs. A local rewrite needs only the
    // slot count, since the adapter never captions audio on demand.
    const response =
      route === "local"
        ? await postLocalAdaptI2vPrompt(requestBody, cloudAudioAssetIds.length)
        : await postAdaptI2vPrompt(
            cloudAudioAssetIds.length
              ? {
                  ...requestBody,
                  reference_asset_ids: [
                    ...(requestBody.reference_asset_ids ?? []),
                    ...cloudAudioAssetIds
                  ]
                }
              : requestBody
          );

    const hasUnresolvedReferences =
      !response.adapted || (response.label_warnings?.length ?? 0) > 0;
    if (hasUnresolvedReferences) {
      showToast({
        message: t("notifications.adapt_prompt_partial.description")
      });
    }

    return response.adapted_prompt;
  };

  return useMutation({
    mutationFn
  });
};
