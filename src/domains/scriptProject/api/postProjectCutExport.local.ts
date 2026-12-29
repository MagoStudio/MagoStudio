import {
  CutExportDispatch,
  CutExportDispatchSchema
} from "@schemas/scriptProject";
import { isAxiosError } from "axios";

import { backendApiClient } from "@/lib/backend-api-client";
import { getLocalDesktopApi } from "@/platform/localDesktop";

import { isLocalScriptProject } from "../projectOrigin";
import { findPinnedReadySoundtrackVersion } from "../utils/findPinnedReadySoundtrackVersion";

import { getProjectSoundtrack } from "./getProjectSoundtrack";

export type ExportProjectCutRequest = {
  projectId: string;
  isDryRun: boolean;
  soundtrack?: { gainDb: number };
};

const CONFLICT_STATUS = 409;

export const postProjectCutExport = async (
  request: ExportProjectCutRequest
): Promise<CutExportDispatch> => {
  if (await isLocalScriptProject(request.projectId)) {
    const soundtrack = request.soundtrack;
    const readyVersion = soundtrack
      ? findPinnedReadySoundtrackVersion(
          await getProjectSoundtrack(request.projectId)
        )
      : undefined;
    if (soundtrack && !readyVersion?.url)
      throw new Error("The pinned soundtrack is unavailable");
    return CutExportDispatchSchema.parse(
      await getLocalDesktopApi().scriptProjects.exportCut({
        projectId: request.projectId,
        isDryRun: request.isDryRun,
        ...(soundtrack && readyVersion?.url
          ? {
              soundtrack: {
                gainDb: soundtrack.gainDb,
                assetId: readyVersion.asset_id,
                url: readyVersion.url
              }
            }
          : {})
      })
    );
  }
  try {
    const response = await backendApiClient.post(
      `/projects/${request.projectId}/cut/export`,
      request.soundtrack
        ? {
            dry_run: request.isDryRun,
            soundtrack: true,
            gain_db: request.soundtrack.gainDb
          }
        : { dry_run: request.isDryRun },
      { shouldFailWhenOffline: request.isDryRun }
    );
    return CutExportDispatchSchema.parse(response.data);
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === CONFLICT_STATUS) {
      return CutExportDispatchSchema.parse(error.response.data);
    }
    throw error;
  }
};
