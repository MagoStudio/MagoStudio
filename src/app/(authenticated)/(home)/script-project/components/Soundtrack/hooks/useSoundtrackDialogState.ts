import {
  CLOSED_SOUNDTRACK_DIALOG,
  SoundtrackDialog,
  soundtrackDialogByProjectIdAtom
} from "@store/atoms";
import { useAtom } from "jotai";

export const useSoundtrackDialogState = (projectId: string) => {
  const [soundtrackDialogByProjectId, setSoundtrackDialogByProjectId] = useAtom(
    soundtrackDialogByProjectIdAtom
  );

  const updateSoundtrackDialog = (patch: Partial<SoundtrackDialog>) =>
    setSoundtrackDialogByProjectId((previous) => ({
      ...previous,
      [projectId]: {
        ...(previous[projectId] ?? CLOSED_SOUNDTRACK_DIALOG),
        ...patch
      }
    }));

  return {
    soundtrackDialog:
      soundtrackDialogByProjectId[projectId] ?? CLOSED_SOUNDTRACK_DIALOG,
    updateSoundtrackDialog
  };
};
