import { trackingUtils } from "@hooks/tracking/trackingUtils";
import { Layer, LayerType } from "@schemas/layer";
import { useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/queryKeys";

import { usePostTrack } from "./data/usePostTrack";

const RENDER_TRACK_PARENT_ORDER = 1;

export const useAddRenderTrackToShot = (projectId: string | undefined) => {
  const queryClient = useQueryClient();
  const { mutateAsync: postTrackMutation } = usePostTrack({
    selectedProjectId: projectId
  });

  const addRenderTrackToShot = async ({
    shotId,
    trackName,
    data
  }: {
    shotId: string;
    trackName: string;
    data?: Layer["data"];
  }) => {
    const newRenderTrack = await postTrackMutation({
      shotId,
      trackName,
      trackType: LayerType.RENDER,
      data: { ...data, renderEngine: "magov2" },
      parentTrackOrder: RENDER_TRACK_PARENT_ORDER
    });

    trackingUtils.trackActions.create(
      newRenderTrack.id,
      newRenderTrack.timeline_id,
      newRenderTrack.user_id
    );

    await queryClient.invalidateQueries({
      queryKey: queryKeys.project.byId(projectId)
    });

    return newRenderTrack;
  };

  return { addRenderTrackToShot };
};
