import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { postTimeline } from "@domains/shot/postTimeline";
import { useIsSettingsEditorOpenAtom } from "@store/atoms";
import { useToast } from "@store/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { useAtomValue, useSetAtom, useStore } from "jotai";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

import { queryKeys } from "@/queryKeys";

import { isCreatingGenerateVideoShotAtom } from "../isCreatingGenerateVideoShotAtom";
import { buildGenerateVideoProjectHref } from "../utils/buildGenerateVideoProjectHref";
import { buildUnusedDefaultShotName } from "../utils/buildUnusedDefaultShotName";

export const useCreateGenerateVideoShot = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const jotaiStore = useStore();
  const { showErrorToast } = useToast();
  const setIsSettingsEditorOpen = useSetAtom(useIsSettingsEditorOpenAtom());
  const selectedProjectId = useSelectedProjectId();
  const { data: shotNamesOfSelectedProject } = useProject(
    selectedProjectId,
    (project) => (project.timelines ?? []).map((shot) => shot.name ?? "")
  );
  const isCreatingGenerateVideoShot = useAtomValue(
    isCreatingGenerateVideoShotAtom
  );
  const isSelectedProjectLoaded = !!shotNamesOfSelectedProject;

  const createGenerateVideoShot = async () => {
    if (!selectedProjectId || !shotNamesOfSelectedProject) return;
    if (jotaiStore.get(isCreatingGenerateVideoShotAtom)) return;

    jotaiStore.set(isCreatingGenerateVideoShotAtom, true);
    try {
      const newShot = await postTimeline(
        selectedProjectId,
        buildUnusedDefaultShotName({
          existingShotNames: shotNamesOfSelectedProject,
          buildDefaultShotName: (shotNumber) =>
            t("generate_video_page.new_shot.default_name", {
              number: shotNumber
            })
        })
      );
      await Promise.all([
        queryClient.refetchQueries({
          queryKey: queryKeys.project.byId(selectedProjectId)
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.timelineList.byProjectId(selectedProjectId)
        })
      ]);
      setIsSettingsEditorOpen(true);
      router.push(
        buildGenerateVideoProjectHref({
          projectId: selectedProjectId,
          shotId: newShot.id
        })
      );
    } catch (err) {
      console.error("Creating a Generate video Shot failed:", err);
      showErrorToast({ message: t("generate_video_page.new_shot.failed") });
    } finally {
      jotaiStore.set(isCreatingGenerateVideoShotAtom, false);
    }
  };

  return {
    createGenerateVideoShot,
    isCreateGenerateVideoShotDisabled:
      isCreatingGenerateVideoShot || !isSelectedProjectLoaded
  };
};
