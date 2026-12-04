import { useToast } from "@store/useToast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

import { PendingCloudImageRenderError } from "../api/localCloudImageProjectRenders";
import { postImageProjectRender } from "../api/postImageProjectRender";
import { ImageProjectRenderPayload } from "../utils/buildImageProjectRenderPayload";

export const useSubmitImageProjectRender = (projectId: string | undefined) => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { t } = useTranslation();

  const { mutateAsync, mutate } = useMutation({
    mutationFn: ({
      payload,
      startAnother
    }: {
      payload: ImageProjectRenderPayload;
      startAnother?: boolean;
    }) => postImageProjectRender(projectId, payload, startAnother),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.project.byId(projectId)
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.balance.all });
    },
    onError: (error, { payload }) => {
      if (error instanceof PendingCloudImageRenderError) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.project.byId(projectId)
        });
        showToast({
          message: t("image_project.cloud_render_pending.description"),
          showTimer: false,
          autoDismiss: false,
          onCancel: () => mutate({ payload, startAnother: true }),
          onCancelText: t("image_project.cloud_render_pending.start_another"),
          onSubmitText: t("actions.dismiss.label"),
          cancelActionAppearance: "neutral",
          submitActionAppearance: "neutral"
        });
        return;
      }
      showToast({ message: t("image_project.generate_failed.label") });
    }
  });
  return {
    mutateAsync: (payload: ImageProjectRenderPayload) =>
      mutateAsync({ payload })
  };
};
