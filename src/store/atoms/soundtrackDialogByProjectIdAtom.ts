import { atom } from "jotai";

export interface SoundtrackDialog {
  isSoundtrackDialogOpen: boolean;
  draftSoundtrackPrompt: string;
}

export const CLOSED_SOUNDTRACK_DIALOG: SoundtrackDialog = {
  isSoundtrackDialogOpen: false,
  draftSoundtrackPrompt: ""
};

export const soundtrackDialogByProjectIdAtom = atom<
  Record<string, SoundtrackDialog>
>({});
