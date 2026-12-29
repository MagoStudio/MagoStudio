import { toDesktopCloudStorageUrl } from "@domains/asset/utils/toDesktopCloudStorageUrl";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { isCloudProject } from "@domains/shot/utils/isCloudProject";
import { Img2ImgRenderStatus } from "@models/img2img/types";
import type { Clip } from "@schemas/clip";
import { useQuery } from "@tanstack/react-query";

import { backendApiClient } from "@/lib/backend-api-client";
import { isCloudAccountActive } from "@/platform/cloudAccount";
import { queryKeys } from "@/queryKeys";

import { toLocalImg2ImgRenderStatus } from "./utils/toLocalImg2ImgRenderStatus";

const REFETCH_INTERVAL_MS = 5000;

interface Img2ImgRenderStatusResponse {
  data: {
    frame: number;
    generated_at: string;
    status: string;
    settings: Record<string, any>;
    source_asset: string;
    source: string;
  };
  output_url?: string;
  progress?: number;
  render_status: Img2ImgRenderStatus;
  thumbnail_url?: string;
}

export const getImg2ImgRenderStatus = async (
  clipId: string,
  projectId?: string,
  cachedClip?: Clip
): Promise<Img2ImgRenderStatusResponse> => {
  const desktop = typeof window !== "undefined" ? window.mago : undefined;
  if (desktop) {
    if (
      cachedClip?.id === clipId &&
      cachedClip.asset.data.cloudMirror === true &&
      cachedClip.asset.data.status === "ingested" &&
      cachedClip.data.status === "success" &&
      cachedClip.asset.filepath.startsWith("mago-media://asset/")
    ) {
      return {
        data: cachedClip.data as Img2ImgRenderStatusResponse["data"],
        output_url: cachedClip.asset.filepath,
        render_status: Img2ImgRenderStatus.SUCCESS
      };
    }
    const localQueueItem =
      (await desktop.imageRenders.listQueue()).find(
        (candidate) => candidate.clip_id === clipId
      ) ??
      (await desktop.cloud.renders.listQueue()).find(
        (candidate) => candidate.clip_id === clipId
      );
    if (localQueueItem) {
      const localRenderStatus = toLocalImg2ImgRenderStatus(localQueueItem);
      return {
        ...localRenderStatus,
        data: localRenderStatus.data as Img2ImgRenderStatusResponse["data"]
      };
    }
    if (
      desktop.account.mode !== "cloud" ||
      !(await isCloudProject(projectId))
    ) {
      throw new Error("Local image render not found");
    }
  }
  const { data } = await backendApiClient.get<Img2ImgRenderStatusResponse>(
    `/assets/img2img/status/${clipId}`
  );
  if (!desktop) return data;
  return {
    ...data,
    output_url: data.output_url && toDesktopCloudStorageUrl(data.output_url),
    thumbnail_url:
      data.thumbnail_url && toDesktopCloudStorageUrl(data.thumbnail_url)
  };
};

const completedStatuses = [
  Img2ImgRenderStatus.SUCCESS,
  Img2ImgRenderStatus.FAILED,
  Img2ImgRenderStatus.CANCELLED,
  Img2ImgRenderStatus.TIMEOUT
];

export const useGetImg2ImgRenderStatus = ({
  clipId,
  cachedClip,
  enabled = true
}: {
  clipId?: string;
  cachedClip?: Clip;
  enabled?: boolean;
}) => {
  const projectId = useSelectedProjectId();
  const isMissingOffline =
    !isCloudAccountActive() &&
    cachedClip?.asset.data.cloudMirror === true &&
    cachedClip.asset.data.status !== "ingested";
  const queryResult = useQuery({
    queryKey: queryKeys.img2imgStatus.byClipId(clipId),
    queryFn: () => getImg2ImgRenderStatus(clipId!, projectId, cachedClip),
    enabled: enabled && !!clipId && !isMissingOffline,
    refetchInterval: (query) => {
      if (
        query.state.data?.render_status &&
        completedStatuses.includes(
          query.state.data.render_status as Img2ImgRenderStatus
        )
      ) {
        return false;
      }
      return REFETCH_INTERVAL_MS;
    },
    refetchIntervalInBackground: false,
    staleTime: Infinity,
    gcTime: Infinity
  });

  return queryResult;
};
